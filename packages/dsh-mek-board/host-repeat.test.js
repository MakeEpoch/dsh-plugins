import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { setTimeout as delay } from 'node:timers/promises'
import { test } from 'node:test'
import { createBoardApi } from './host.js'
import { openBoardStore } from './store.js'

const owner = { principal: { kind: 'owner' } }
const projectId = 'weekly-reports'
const repeat = { kind: 'after', days: 1, autoStart: false }
const report = { summary: 'Checked this week', evidence: 'Sample log' }

function fixture(t, { seed, provider, runner } = {}) {
  const directory = mkdtempSync(join(tmpdir(), 'mek-repeating-project-'))
  const project = { id: projectId, sessionIds: ['origin'] }
  const registry = { list: () => [project], get: id => id === projectId ? project : undefined }
  seed?.(directory)
  let store, api
  const open = () => {
    store = openBoardStore(directory)
    api = createBoardApi({ registry, storage: () => store, getProvider: () => provider, sessionRunner: runner })
  }
  const close = async () => { await api.close(); store.close() }
  open()
  t.after(async () => { await close(); rmSync(directory, { recursive: true, force: true }) })
  const call = (name, payload) => api.call(name, { projectId, ...payload }, owner)
  const action = async (name, card, fields) => {
    const data = await call(name, { id: card.id, revision: card.revision, ...fields })
    return data.cards.find(item => item.id === card.id)
  }
  const create = async (title, fields = {}) => {
    const data = await call('create', { title, requestId: title, repeat, ...fields })
    return data.cards.find(item => item.title === title)
  }
  return {
    create, action, call, project, get store() { return store }, get api() { return api },
    read: () => store.read(projectId),
    restart: async () => { await close(); open() },
  }
}

async function accept(f, card) {
  const doing = await f.action('start', card)
  const review = await f.action('submit', doing, report)
  return f.action('accept', review)
}

test('a completed occurrence keeps its result and produces exactly one new pending card after restart', async t => {
  const f = fixture(t)
  const original = await f.create('Weekly report')
  assert.equal(original.column, 'todo')
  const earliestAcceptance = Date.now()
  const accepted = await accept(f, original)
  assert.equal(accepted.column, 'done')
  const due = accepted.nextRepeatAt
  assert.ok(due >= earliestAcceptance + 86400000 && due <= Date.now() + 86400000)
  await f.api.processRepeats(due - 1, true)
  assert.equal(f.read().cards.length, 1)
  await f.restart()
  await Promise.all([f.api.processRepeats(due, true), f.api.processRepeats(due, true)])
  await f.restart()
  await f.api.processRepeats(due + 5 * 86400000, true)
  const [first, second] = f.read().cards
  assert.equal(f.read().cards.length, 2)
  assert.equal(first.nextCardId, second.id)
  assert.equal(first.report.summary, report.summary)
  assert.equal(first.report.evidence, report.evidence)
  assert.equal(second.previousCardId, original.id)
  assert.equal(second.seriesId, original.id)
  assert.deepEqual(second.repeat, repeat)
  assert.equal(second.column, 'todo')
  assert.equal(second.report, undefined)
})

test('stopping a repeat or archiving its last occurrence cancels a scheduled creation', async t => {
  const f = fixture(t)
  const stop = await accept(f, await f.create('Stop'))
  const archive = await accept(f, await f.create('Archive'))
  await f.action('stop-repeat', stop)
  await f.action('archive', archive)
  await f.restart()
  await f.api.processRepeats(Math.max(stop.nextRepeatAt, archive.nextRepeatAt) + 1, true)
  assert.equal(f.read().cards.length, 2)
  assert.ok(f.read().cards.every(card => card.column === 'done'))
  assert.equal(f.store.nextDue(), null)
})

test('an inherited automatically started recurrence creates exactly one fresh project Session', async t => {
  const calls = []
  const runner = {
    async start({ projectId: actualProject, card, rememberSession }) {
      assert.equal(actualProject, projectId)
      calls.push(card.id)
      const sessionId = 'session-' + card.id
      f.project.sessionIds.push(sessionId)
      rememberSession(sessionId)
      return { sessionId }
    },
  }
  const f = fixture(t, { runner })
  await f.call('settings', { revision: 0, defaultExecution: { mode: 'session' } })
  const first = await f.create('Review inbox', { repeat: { ...repeat, autoStart: true } })
  assert.deepEqual(calls, [])
  const completed = await accept(f, first)
  assert.deepEqual(calls, [first.id])
  await f.api.processRepeats(completed.nextRepeatAt, true)
  await f.restart()
  await f.api.processRepeats(completed.nextRepeatAt + 1, true)
  const second = f.read().cards.find(card => card.previousCardId === first.id)
  assert.equal(second.column, 'doing')
  assert.equal(second.executionSessionId, 'session-' + second.id)
  assert.deepEqual(calls, [first.id, second.id])
})

test('a Bot acceptance outside the board schedules a new Bot run from the actual acceptance time', async t => {
  const requests = [], tasks = new Map()
  const f = fixture(t, { provider: {
    version: 1,
    async listTargets() { return [{ id: 'chief', title: 'Chief' }] },
    async dispatch({ card, projectId: actualProject, operationId }) {
      assert.equal(actualProject, projectId)
      requests.push({ cardId: card.id, operationId })
      const id = 'task-' + card.id
      tasks.set(id, { column: 'doing', version: 1 })
      return { id }
    },
    async read({ id }) { return tasks.get(id) },
  } })
  const first = await f.create('Bot report', {
    execution: { mode: 'bot', target: 'chief' }, repeat: { ...repeat, autoStart: true },
  })
  await f.action('start', first)
  const acceptedAt = Date.now()
  tasks.set('task-' + first.id, { column: 'done', version: 2, report, acceptedAt })
  await f.restart()
  await f.api.processRepeats(acceptedAt + 60000, true)
  const stored = f.read().cards[0]
  assert.equal(stored.column, 'done')
  assert.equal(stored.nextRepeatAt, acceptedAt + 86400000)
  assert.equal(stored.report.summary, report.summary)
  await f.api.processRepeats(stored.nextRepeatAt, true)
  await f.api.processRepeats(stored.nextRepeatAt + 1, true)
  const second = f.read().cards[1]
  assert.equal(second.column, 'doing')
  assert.equal(second.bot.id, 'task-' + second.id)
  assert.deepEqual(requests.map(item => item.cardId), [first.id, second.id])
  assert.notEqual(requests[0].operationId, requests[1].operationId)
})

test('an uncertain automatic Session start can be recovered with the same operation and Session', async t => {
  const calls = []
  const f = fixture(t, { runner: {
    async start({ card, rememberSession, operationId }) {
      const sessionId = 'run-' + card.id
      calls.push({ cardId: card.id, sessionId, operationId })
      if (!f.project.sessionIds.includes(sessionId)) f.project.sessionIds.push(sessionId)
      rememberSession(sessionId)
      if (calls.length === 2) throw new Error('Lost response after acceptance')
      return { sessionId }
    },
  } })
  const first = await f.create('Deduped session', { execution: { mode: 'session' }, repeat: { ...repeat, autoStart: true } })
  const completed = await accept(f, first)
  await f.api.processRepeats(completed.nextRepeatAt, true)
  const next = (await f.call('read')).cards.find(card => card.previousCardId === first.id)
  assert.equal(next.pendingAction, 'start')
  assert.equal(next.executionSessionId, 'run-' + next.id)
  await f.restart()
  await f.api.processRepeats(completed.nextRepeatAt + 1, true)
  assert.equal(calls.length, 2, 'the uncertain start waits for explicit retry')
  const resumed = await f.action('start', next)
  assert.deepEqual(calls[1], calls[2])
  assert.equal(resumed.column, 'doing')
  assert.equal(resumed.executionSessionId, next.executionSessionId)
})

test('changing the project default to manual leaves the next occurrence in To do', async t => {
  const f = fixture(t, { runner: {
    async start({ card, rememberSession }) {
      const sessionId = 'run-' + card.id
      f.project.sessionIds.push(sessionId)
      rememberSession(sessionId)
      return { sessionId }
    },
  } })
  await f.call('settings', { revision: 0, defaultExecution: { mode: 'session' } })
  const first = await f.create('Project defaults change', { repeat: { ...repeat, autoStart: true } })
  const done = await accept(f, first)
  await f.call('settings', { revision: f.read().revision, defaultExecution: { mode: 'manual' } })
  await f.api.processRepeats(done.nextRepeatAt, true)
  const next = f.read().cards.find(card => card.previousCardId === first.id)
  assert.equal(next.column, 'todo')
  assert.equal(next.executionSessionId, undefined)
  assert.equal(next.operation, undefined)
  assert.ok(next.autoStartError)
})

test('the host timer wakes a durably scheduled occurrence after restart without board traffic', async t => {
  const f = fixture(t)
  await accept(f, await f.create('Morning review'))
  const board = f.read()
  board.cards[0].nextRepeatAt = Date.now() + 100
  f.store.save(board)
  await f.restart()
  f.api.startScheduler()
  for (let attempts = 0; attempts < 60 && f.read().cards.length === 1; attempts++) await delay(50)
  assert.equal(f.read().cards.length, 2)
  assert.equal(f.read().cards[1].column, 'todo')
})

test('upgrading a version-one database retains existing cards without inventing repeat rules', async t => {
  const original = {
    id: 'old-id', title: 'Original task', instruction: 'Check output', column: 'done',
    revision: 3, history: [{ at: 100, event: 'accepted' }], report,
    criteria: [], dependencies: [], attachments: [], execution: { mode: 'manual' },
  }
  const state = { projectId, revision: 3, cards: [original], defaultExecution: { mode: 'session' } }
  const f = fixture(t, { seed(directory) {
    const db = new DatabaseSync(join(directory, 'boards.sqlite'))
    try {
      db.exec('CREATE TABLE project_boards (project_id TEXT PRIMARY KEY, revision INTEGER NOT NULL, state TEXT NOT NULL); PRAGMA user_version = 1;')
      db.prepare('INSERT INTO project_boards VALUES (?, ?, ?)').run(projectId, state.revision, JSON.stringify(state))
    } finally { db.close() }
  } })
  assert.deepEqual(f.read(), state)
  await f.api.processRepeats(Date.now(), true)
  assert.deepEqual(f.read(), state)
  await f.create('New recurring task')
  assert.equal(f.read().cards.length, 2)
  await f.restart()
  assert.deepEqual(f.read().cards[0], original)
})

test('turning off automatic execution on a queued occurrence cancels the pending start', async t => {
  const f = fixture(t, { runner: { start: () => assert.fail('Disabled occurrence was started') } })
  const rule = { ...repeat, autoStart: true }
  await f.create('Change scheduled occurrence', { repeat: rule, execution: { mode: 'session' } })
  const board = f.read()
  const [card] = board.cards
  card.autoStartPending = true
  f.store.save(board)
  await f.action('edit', card, { repeat: { ...rule, autoStart: false } })
  await f.api.processRepeats(Date.now())
  assert.equal(f.read().cards[0].column, 'todo')
  assert.equal(f.read().cards[0].autoStartPending, undefined)
  assert.equal(f.store.nextDue(), null)
})

test('a cancelled Bot occurrence is archived by the scheduler without a successor even if no board was opened', async t => {
  let cancelled = false
  const f = fixture(t, { provider: {
    version: 1,
    async listTargets() { return [{ id: 'chief', title: 'Chief' }] },
    async dispatch() { return { id: 'job' } },
    async read() { return cancelled ? { column: 'done', phase: 'cancelled' } : { column: 'doing' } },
  } })
  const card = await f.create('Cancelled repeat', { execution: { mode: 'bot', target: 'chief' }, repeat: { ...repeat, autoStart: true } })
  await f.action('start', card)
  await f.restart()
  cancelled = true
  await f.api.processRepeats(Date.now(), true)
  await f.restart()
  await f.api.processRepeats(Date.now() + 3 * 86400000, true)
  const cards = f.read().cards
  assert.equal(cards.length, 1)
  assert.ok(cards[0].archivedAt)
  assert.equal(cards[0].phase, 'cancelled')
  assert.equal(cards[0].repeat, undefined)
  assert.deepEqual(f.store.watchedProjects(), [])
})
