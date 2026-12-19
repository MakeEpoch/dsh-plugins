import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { test } from 'node:test'
import { createBoardApi } from './host.js'
import { openBoardStore } from './store.js'
import { mergeBoardEvent } from './client/api.js'

const owner = { principal: { kind: 'owner' } }
const other = { principal: { kind: 'share' } }

function fixture(t, provider, sessionRunner) {
  const directory = mkdtempSync(join(tmpdir(), 'dsh-mek-board-test-'))
  const store = openBoardStore(directory)
  const workspaces = [
    { id: 'project-a', title: 'Work A', sessionIds: ['session-a'] },
    { id: 'project-b', title: 'Work B', sessionIds: ['session-b'] },
  ]
  const registry = { list: () => workspaces, get: id => workspaces.find(item => item.id === id) }
  const api = createBoardApi({ registry, storage: () => store, getProvider: () => provider, sessionRunner })
  function setProvider(next) {
    provider = next
    api.providerChanged()
  }
  t.after(async () => {
    await api.close()
    store.close()
    rmSync(directory, { recursive: true, force: true })
  })
  const call = (endpoint, payload, peer = owner) => api.call(endpoint, payload, peer)
  const create = (title, fields = {}, projectId = 'project-a') => call('create', { projectId, requestId: title, title, ...fields })
  const action = (endpoint, card, fields = {}, projectId = 'project-a') => call(endpoint, { projectId, id: card.id, revision: card.revision, ...fields })
  return { api, call, create, action, directory, workspaces, setProvider, store }
}

test('project identity and Session association come from DSH and all requests are owner scoped', async t => {
  const f = fixture(t)
  const projects = await f.call('projects', { sessionId: 'session-a' })
  assert.equal(projects.projectId, 'project-a')
  assert.equal((await f.call('projects', { sessionId: 'ungrouped' })).projectId, undefined)
  assert.deepEqual(projects.projects.map(item => item.id), ['project-a', 'project-b'])
  await assert.rejects(f.call('read', { projectId: 'project-a' }, other), { code: 'forbidden' })
  await assert.rejects(f.call('read', { projectId: 'unknown' }), { code: 'not-found' })
  await assert.rejects(f.create('Wrong session', { sessionId: 'session-b' }), { code: 'forbidden' })
  const card = (await f.create('Plan', { sessionId: 'session-a' })).cards[0]
  assert.equal(card.sessionId, 'session-a')
  await assert.rejects(f.action('start', card, {}, 'project-b'), { code: 'not-found' })
  await assert.rejects(f.create('Wrong project dependency', { dependencies: [card.id] }, 'project-b'), { code: 'not-found' })
  assert.equal((await f.create('Plan', {}, 'project-b')).cards.length, 1)
  f.workspaces[0].sessionIds = []
  const moved = (await f.call('read', { projectId: 'project-a' })).cards[0]
  assert.equal(moved.id, card.id)
  assert.equal(moved.sessionId, undefined, 'no link across projects after source moves')
  assert.equal(moved.sourceUnavailable, true)
  f.workspaces.shift()
  await assert.rejects(f.action('start', card), { code: 'not-found' })
})

test('each project reports unarchived review and todo totals from one board read', async t => {
  const f = fixture(t)
  let board = await f.create('Review me')
  board = await f.action('start', board.cards[0])
  board = await f.action('submit', board.cards[0], { summary: 'Built', evidence: 'Inspected' })
  board = await f.create('Still todo')
  board = await f.create('Archived todo')
  board = await f.action('archive', board.cards.find(card => card.title === 'Archived todo'))
  board = await f.create('In progress')
  await f.action('start', board.cards.find(card => card.title === 'In progress'))
  const listed = await f.call('projects')
  const project = listed.projects.find(item => item.id === 'project-a')
  const empty = listed.projects.find(item => item.id === 'project-b')
  assert.equal(project.review, 1)
  assert.equal(project.todo, 1)
  assert.equal(empty.review, 0)
  assert.equal(empty.todo, 0)
})

test('imported cards count only on their explicit project and do not repeat a linked board card', async t => {
  const imported = {
    'project-a': [{ id: 'todo-1', column: 'review', title: 'Already linked' }],
    'project-b': [{ id: 'external-1', column: 'todo', title: 'PostFaro' }],
  }
  const f = fixture(t, {
    version: 1,
    listCards: async source => imported[source.projectId] ?? [],
    listPlacements: async sources => sources.map(source => ({ projectId: source.projectId, cards: imported[source.projectId] ?? [] })),
    read: async () => undefined,
  })
  const saved = f.store.read('project-a')
  saved.cards.push({ id: 'native', title: 'Linked', column: 'todo', dependencies: [], bot: { id: 'todo-1', target: 'group' } })
  f.store.save(saved)
  const listed = await f.call('projects')
  const project = listed.projects.find(item => item.id === 'project-a')
  const other = listed.projects.find(item => item.id === 'project-b')
  assert.equal(project.todo, 1)
  assert.equal(project.review, 0)
  assert.equal(other.todo, 1)
  assert.equal(other.review, 0)
  const opened = await f.call('read', { projectId: 'project-b' })
  assert.deepEqual(opened.cards.map(card => card.id), ['bot:external-1'])
  assert.equal((await f.call('read', { projectId: 'project-a' })).cards.some(card => card.id === 'bot:external-1'), false)
})

test('the project menu counts two and five projects from one placement scan', async t => {
  const calls = []
  let cardLists = 0
  const f = fixture(t, {
    version: 1,
    async listCards() { cardLists++; return [{ id: 'should-not-run', column: 'todo' }] },
    async listPlacements(sources) {
      calls.push(sources.map(source => source.projectId))
      await delay(50)
      return sources.map(source => ({
        projectId: source.projectId,
        cards: source.projectId === 'project-a' ? [{ id: 'only-a', column: 'review' }] : [],
      }))
    },
  })
  const read = f.store.read.bind(f.store)
  let reads = 0
  f.store.read = id => { reads++; return read(id) }
  const started = Date.now()
  const two = await f.call('projects')
  const twoElapsed = Date.now() - started
  assert.deepEqual(calls, [['project-a', 'project-b']])
  assert.equal(cardLists, 0)
  assert.equal(reads, 0)
  assert.ok(twoElapsed < 180, `two projects waited ${twoElapsed}ms`)
  assert.equal(two.projects.find(item => item.id === 'project-a').review, 1)
  assert.equal(two.projects.find(item => item.id === 'project-b').todo, 0)
  assert.deepEqual(Object.keys(two.projects[0]).sort(), ['id', 'review', 'title', 'todo'])
  for (const id of ['project-c', 'project-d', 'project-e']) f.workspaces.push({ id, title: id, sessionIds: [`session-${id}`] })
  const again = Date.now()
  const five = await f.call('projects')
  const fiveElapsed = Date.now() - again
  assert.deepEqual(calls[1], ['project-a', 'project-b', 'project-c', 'project-d', 'project-e'])
  assert.equal(calls.length, 2)
  assert.equal(cardLists, 0)
  assert.equal(reads, 0)
  assert.equal(five.projects.length, 5)
  assert.ok(fiveElapsed < 180, `five projects waited ${fiveElapsed}ms`)
})

test('a failed or incomplete placement scan is unknown instead of an exact zero', async t => {
  const failing = fixture(t, { version: 1, listPlacements: async () => { throw new Error('bot down') } })
  await failing.create('Still todo')
  const failed = await failing.call('projects')
  assert.equal(failed.projects.find(item => item.id === 'project-a').todo, null)
  assert.equal(failed.projects.find(item => item.id === 'project-b').review, null)
  const partial = fixture(t, {
    version: 1,
    listPlacements: async sources => sources
      .filter(source => source.projectId === 'project-a')
      .map(source => ({ projectId: source.projectId, cards: [{ id: 'ext', column: 'todo' }] })),
  })
  const listed = await partial.call('projects')
  assert.equal(listed.projects.find(item => item.id === 'project-a').todo, 1)
  assert.equal(listed.projects.find(item => item.id === 'project-b').todo, null)
  assert.equal(listed.projects.find(item => item.id === 'project-b').review, null)
})

test('native cards retain their review history and prerequisites survive reopening storage', async t => {
  const f = fixture(t)
  const first = (await f.create('Implement')).cards[0]
  const second = (await f.create('Verify', { dependencies: [first.id] })).cards[1]
  assert.equal((await f.create('Verify')).cards.length, 2, 'repeated request is idempotent')
  await assert.rejects(f.action('edit', first, { dependencies: [second.id] }), { code: 'invalid' })
  await assert.rejects(f.action('start', second), { code: 'blocked' })
  const doing = (await f.action('start', first)).cards[0]
  await assert.rejects(f.action('start', first), { code: 'stale' })
  await assert.rejects(f.action('accept', doing), { code: 'refused' })
  await assert.rejects(f.action('submit', doing, { summary: 'Shipped' }), { code: 'invalid' })
  const review = (await f.action('submit', doing, { summary: 'Built', evidence: 'Build succeeded', artifacts: ['dist/report.txt'] })).cards[0]
  const returned = (await f.action('return', review, { feedback: 'Add the smoke test.' })).cards[0]
  const reworked = (await f.action('submit', returned, { summary: 'Rechecked', evidence: 'Smoke test passed' })).cards[0]
  const complete = (await f.action('accept', reworked)).cards[0]
  assert.equal(complete.column, 'done')
  assert.deepEqual(complete.history.map(item => item.event), ['created', 'started', 'submitted', 'returned', 'submitted', 'accepted'])
  assert.equal(complete.history[2].detail.artifacts[0], 'dist/report.txt')
  const archived = (await f.action('archive', complete)).cards[0]
  assert.ok(archived.archivedAt)
  assert.equal((await f.action('start', second)).cards[1].column, 'doing')
  const otherStore = openBoardStore(f.directory)
  try {
    assert.equal(otherStore.read('project-a').cards[0].report.evidence, 'Smoke test passed')
  } finally {
    otherStore.close()
  }
})

test('Bot calls are scoped, deduplicated and use the same operation id on retry', async t => {
  const requests = []
  const reviews = []
  let column = 'review'
  const report = { summary: 'Implemented', evidence: 'Tests passed', artifacts: [] }
  const f = fixture(t, {
    version: 1,
    listTargets: ({ projectId }) => projectId === 'project-a' ? [{ id: 'chief', title: 'Chief', workers: [{ id: 'coder', title: 'Coder' }] }] : [],
    async dispatch(args) {
      requests.push(args)
      if (requests.length === 1) throw new Error('The first dispatch timed out')
      return { id: 'formal-task' }
    },
    async read() { return { column, report, acceptedAt: 1700000000000, sessionId: 'session-a', version: column === 'review' ? 3 : 4 } },
    async listCards() { return [{ id: 'formal-task', title: 'Formal source task', column }] },
    async review(args) {
      reviews.push(args)
      column = 'done'
      if (reviews.length === 1) throw new Error('The receipt was lost')
    },
  })
  await assert.rejects(f.create('Forbidden', { bot: { target: 'chief' } }, 'project-b'), { code: 'forbidden' })
  const pending = (await f.create('Delegated', { bot: { target: 'chief', worker: 'coder' } })).cards[0]
  await assert.rejects(f.action('start', pending), { code: 'pending' })
  const retry = (await f.call('read', { projectId: 'project-a' })).cards[0]
  assert.equal(retry.pendingAction, 'start')
  const reviewed = await f.action('start', retry)
  assert.equal(reviewed.cards.length, 1, 'linked existing task is not repeated')
  assert.equal(reviewed.cards[0].column, 'review')
  assert.equal(requests[0].operationId, requests[1].operationId)
  assert.deepEqual(requests[1].sessionIds, ['session-a'])
  await assert.rejects(f.action('accept', reviewed.cards[0], { botVersion: 2 }), { code: 'stale' })
  await assert.rejects(f.action('accept', reviewed.cards[0], { botVersion: reviewed.cards[0].botVersion }), { code: 'pending' })
  const verify = (await f.call('read', { projectId: 'project-a' })).cards[0]
  assert.equal(verify.pendingAction, 'accept')
  const done = (await f.action('accept', verify)).cards[0]
  assert.equal(done.column, 'done')
  assert.equal(reviewed.cards[0].acceptedAt, undefined)
  assert.equal(done.acceptedAt, 1700000000000)
  assert.equal(reviews[0].operationId, reviews[1].operationId)
  assert.equal(reviews[1].evidence, report.evidence)
  assert.equal(reviews[1].version, 3)
})

async function until(predicate) {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (predicate()) return
    await delay(5)
  }
  assert.fail('Timed out waiting for project board updates.')
}

test('owner SSE coalesces updates, emits only changed fields, and rebinds the provider with one observer per project', async t => {
  const f = fixture(t)
  const frames = []
  let current
  const receive = (event, value) => {
    frames.push([event, value])
    current = mergeBoardEvent(current, event, value, 'project-a')
  }
  const out = { snapshot: receive, patch: (_base, ...args) => receive(...args), emit() {} }
  const abort = new AbortController()
  const options = { topic: 'mek.board.p-project-a', signal: abort.signal }
  assert.equal(f.api.open(out, { ...options, peer: other }), undefined)
  const close = f.api.open(out, { ...options, peer: owner })
  await until(() => frames.length === 1)
  assert.equal(current.revision, 0)
  assert.equal(current.botAvailable, false)

  let observers = 0, notify
  f.setProvider({
    version: 1,
    listTargets: async () => [],
    subscribe(_source, listener) {
      notify = listener
      observers++
      return () => { observers-- }
    },
  })
  const releaseSecond = f.api.open({ snapshot() {}, patch() {}, emit() {} }, { ...options, peer: owner })
  assert.equal(observers, 1)
  await until(() => frames.length === 2)
  assert.equal(current.botAvailable, true)
  const [event, patch] = frames.at(-1)
  const { generation, snapshotOrder, ...fields } = patch
  assert.equal(typeof generation, 'string')
  assert.ok(snapshotOrder > 1)
  assert.deepEqual([event, fields], ['board-patch', { projectId: 'project-a', revision: 0, botAvailable: true }])

  await f.create('Other project', {}, 'project-b')
  for (let i = 0; i < 20; i++) notify()
  await delay(55)
  assert.equal(frames.length, 2, 'unchanged content did not generate idle frames')

  await f.create('This project')
  for (let i = 0; i < 20; i++) notify()
  await until(() => frames.length === 3)
  assert.equal(current.cards[0].title, 'This project')
  assert.equal(frames.at(-1)[0], 'board-patch')
  assert.deepEqual(Object.keys(frames.at(-1)[1]).sort(), ['cards', 'generation', 'projectId', 'revision', 'snapshotOrder'])

  f.setProvider(undefined)
  assert.equal(observers, 0)
  await until(() => frames.length === 4)
  assert.equal(current.botAvailable, false)
  releaseSecond()
  abort.abort()
  close()
  await f.create('After closing')
  await delay(55)
  assert.equal(frames.length, 4)
})

test('a definitive stale review drops the durable intent and allows a fresh review', async t => {
  let version = 1, attempts = 0
  const report = { summary: 'Implemented', evidence: 'Verified', artifacts: [] }
  const f = fixture(t, {
    version: 1,
    listTargets: async () => [{ id: 'chief', title: 'Chief' }],
    dispatch: async () => ({ id: 'work' }),
    read: async () => ({ column: attempts > 1 ? 'done' : 'review', version, report }),
    async review() {
      if (++attempts === 1) {
        version++
        throw Object.assign(new Error('The Bot result changed.'), { code: 'bot/board-stale' })
      }
    },
  })
  const card = (await f.create('Review again', { bot: { target: 'chief' } })).cards[0]
  const first = (await f.action('start', card)).cards[0]
  await assert.rejects(f.action('accept', first, { botVersion: first.botVersion }), { code: 'stale' })
  const next = (await f.call('read', { projectId: 'project-a' })).cards[0]
  assert.equal(next.pendingAction, undefined)
  assert.equal(next.column, 'review')
  assert.equal(next.botVersion, 2)
  const done = (await f.action('accept', next, { botVersion: next.botVersion })).cards[0]
  assert.equal(done.column, 'done')
})

test('concurrent updates from another host cannot overwrite a newer project revision', async t => {
  const f = fixture(t)
  const card = (await f.create('Race ordering')).cards[0]
  const writes = await Promise.allSettled([f.action('edit', card, { title: 'First' }), f.action('edit', card, { title: 'Second' })])
  assert.equal(writes.filter(result => result.status === 'fulfilled').length, 1)
  assert.equal(writes.find(result => result.status === 'rejected').reason.code, 'stale')
  const left = openBoardStore(f.directory)
  const right = openBoardStore(f.directory)
  try {
    const before = left.read('project-a')
    const concurrent = right.read('project-a')
    before.cards[0].title = 'Another host'
    left.save(before)
    assert.throws(() => right.save(concurrent), { code: 'stale' })
    assert.equal(right.read('project-a').cards[0].title, 'Another host')
  } finally {
    left.close()
    right.close()
  }
})

test('a delayed RPC cannot replace a newer SSE board at the same stored revision', () => {
  const older = { projectId: 'a', revision: 1, generation: 'one', snapshotOrder: 2, cards: [], botAvailable: false }
  const patch = { projectId: 'a', revision: 1, generation: 'one', snapshotOrder: 3, botAvailable: true }
  const latest = mergeBoardEvent(older, 'board-patch', patch, 'a')
  assert.ok(latest.botAvailable)
  assert.equal(mergeBoardEvent(latest, 'board', older, 'a'), latest)
})

test('owner-only DSH Fetch routes support hosts that omit Peer and reject an explicit viewer', { timeout: 4000 }, async t => {
  const { apply } = await import('./host.js')
  const { createHub } = await import('../dsh-mek-events/host.js')
  const directory = mkdtempSync(join(tmpdir(), 'mek-board-owner-'))
  const cleanups = []
  let route
  const hub = createHub()
  const ctx = {
    effect(start) { cleanups.push(start()) },
    connection: { fetch: { register(value) { route = value; return () => {} } } },
    workspaceRegistry: { list: () => [], get: () => ({ sessionIds: [] }) },
    inject(names, callback) { if (names.includes('mekEvents')) callback(this) },
    get() { return { ...hub, version: 1 } },
  }
  apply(ctx, { stateDir: directory })
  t.after(async () => {
    hub.close()
    for (const cleanup of cleanups.reverse()) await cleanup?.()
    rmSync(directory, { recursive: true, force: true })
  })
  const rpc = () => new Request('http://test/api/mek/board', {
    method: 'POST', body: JSON.stringify({ endpoint: 'read', payload: { projectId: 'project-a' } }),
  })
  assert.equal((await (await route.fetch(rpc(), other)).json()).error.code, 'forbidden')
  assert.equal((await (await route.fetch(rpc())).json()).value.projectId, 'project-a')
  const stream = await hub.fetch(new Request('http://test/api/mek/events?topic=mek.board.p-project-a', {
    headers: { 'x-mek-stream': 'a'.repeat(32) },
  }))
  const reader = stream.body.getReader()
  assert.match(new TextDecoder().decode((await reader.read()).value), /"kind":"ready"/)
  assert.match(new TextDecoder().decode((await reader.read()).value), /"event":"board"/)
  await reader.cancel()
  const counts = await hub.fetch(new Request('http://test/api/mek/events?topic=mek.board.counts', {
    headers: { 'x-mek-stream': 'b'.repeat(32) },
  }))
  const menu = counts.body.getReader()
  assert.match(new TextDecoder().decode((await menu.read()).value), /"kind":"ready"/)
  assert.match(new TextDecoder().decode((await menu.read()).value), /"event":"counts"/)
  await menu.cancel()
})

test('new cards inherit the project default and old cards keep the original execution mode', async t => {
  const provider = {
    version: 1,
    listTargets: async () => [{ id: 'chief', title: 'Chief' }],
    dispatch: async () => ({ id: 'work' }),
    read: async () => ({ column: 'doing', version: 1 }),
  }
  const f = fixture(t, provider)
  assert.deepEqual((await f.call('read', { projectId: 'project-a' })).defaultExecution, { mode: 'manual' })
  await f.create('From previous manual version')
  await f.create('From previous Bot version', { bot: { target: 'chief' } })
  const raw = f.store.read('project-a')
  for (const card of raw.cards) delete card.execution
  f.store.save(raw)

  await assert.rejects(f.call('settings', { projectId: 'project-a', revision: raw.revision, defaultExecution: { mode: 'inherit' } }), { code: 'invalid' })
  const defaults = await f.call('settings', { projectId: 'project-a', revision: raw.revision, defaultExecution: { mode: 'session' } })
  assert.deepEqual(defaults.cards.map(card => card.effectiveExecution.mode), ['manual', 'bot'])
  await assert.rejects(f.call('settings', { projectId: 'project-a', revision: raw.revision, defaultExecution: { mode: 'manual' } }), { code: 'stale' })
  const current = await f.create('Use current default')
  assert.deepEqual(current.cards[2].execution, { mode: 'inherit' })
  assert.deepEqual(current.cards[2].effectiveExecution, { mode: 'session' })
  const overridden = (await f.create('Use manual', { execution: { mode: 'manual' } })).cards[3]
  assert.deepEqual(overridden.effectiveExecution, { mode: 'manual' })
  assert.equal((await f.action('start', overridden)).cards[3].column, 'doing')
})

test('an inherited Bot card dispatches only after Start and freezes the selected target', async t => {
  const calls = []
  const f = fixture(t, {
    version: 1,
    listTargets: async ({ projectId }) => projectId === 'project-a' ? [{ id: 'chief', title: 'Chief' }] : [],
    async dispatch(call) { calls.push(call); return { id: 'formal-task' } },
    read: async () => ({ column: 'doing', version: 1 }),
  })
  const board = await f.create('Inherit execution')
  const card = board.cards[0]
  const set = await f.call('settings', { projectId: 'project-a', revision: board.revision, defaultExecution: { mode: 'bot', target: 'chief' } })
  assert.equal(calls.length, 0)
  await assert.rejects(f.action('start', card, { expectedExecution: card.effectiveExecution }), { code: 'stale' })
  const started = await f.action('start', set.cards[0], { expectedExecution: set.cards[0].effectiveExecution })
  assert.equal(calls.length, 1)
  assert.deepEqual(calls[0].card.bot, { target: 'chief' })
  assert.equal(started.cards[0].bot.id, 'formal-task')
  const changed = await f.call('settings', { projectId: 'project-a', revision: started.revision, defaultExecution: { mode: 'manual' } })
  assert.deepEqual(changed.cards[0].effectiveExecution, { mode: 'bot', target: 'chief' })
  await assert.rejects(f.call('settings', { projectId: 'project-b', revision: 0, defaultExecution: { mode: 'bot', target: 'chief' } }), { code: 'forbidden' })
})

test('native Session retries preserve the execution Session and feedback continues in that Session', async t => {
  const starts = [], returns = []
  const f = fixture(t, undefined, {
    async start(call) {
      starts.push(call)
      const id = call.card.executionSessionId ?? 'execution-session'
      if (!f.workspaces[0].sessionIds.includes(id)) f.workspaces[0].sessionIds.push(id)
      call.rememberSession(id)
      const saved = f.store.read('project-a').cards[0]
      assert.equal(saved.executionSessionId, id)
      assert.equal(saved.operation?.id, call.operationId, 'link is durable before the runner submits work')
      if (starts.length === 1) throw new Error('Transport interrupted after accepting the prompt.')
      return { sessionId: id }
    },
    async return(call) { returns.push(call); return { sessionId: call.card.executionSessionId } },
  })
  const settings = await f.call('settings', { projectId: 'project-a', revision: 0, defaultExecution: { mode: 'session' } })
  assert.equal(settings.sessionAvailable, true)
  const card = (await f.create('Run inside DSH', { sessionId: 'session-a' })).cards[0]
  assert.equal(starts.length, 0)
  await assert.rejects(f.action('start', card), { code: 'pending' })
  const pending = await f.call('read', { projectId: 'project-a' })
  assert.equal(pending.cards[0].executionSessionId, 'execution-session')
  const changed = await f.call('settings', { projectId: 'project-a', revision: pending.revision, defaultExecution: { mode: 'manual' } })
  assert.equal(changed.cards[0].effectiveExecution.mode, 'session')
  const doing = (await f.action('start', changed.cards[0])).cards[0]
  assert.equal(doing.column, 'doing')
  assert.equal(doing.executionSessionId, 'execution-session')
  assert.equal(starts[1].operationId, starts[0].operationId)
  assert.equal(starts[1].card.executionSessionId, 'execution-session')
  const review = (await f.action('submit', doing, { summary: 'Result', evidence: 'Inspected log.' })).cards[0]
  const returned = (await f.action('return', review, { feedback: 'Check the second path.' })).cards[0]
  assert.equal(returned.column, 'doing')
  assert.equal(returns[0].feedback, 'Check the second path.')
  assert.equal(returns[0].card.executionSessionId, 'execution-session')
})

test('editing a legacy pending Bot card removes its binding and source without changing its identity', async t => {
  const origins = []
  const f = fixture(t, { version: 1, listTargets: async () => [{ id: 'chief', title: 'Chief' }] }, {
    async start(call) {
      origins.push(call.card.sessionId)
      f.workspaces[0].sessionIds.push('dedicated-session')
      call.rememberSession('dedicated-session')
      return { sessionId: 'dedicated-session' }
    },
    async return(call) { return { sessionId: call.card.executionSessionId } },
  })
  for (const mode of ['session', 'inherit', 'manual']) await f.create(mode, { bot: { target: 'chief' }, sessionId: 'session-a' })
  const saved = f.store.read('project-a')
  for (const card of saved.cards) delete card.execution
  f.store.save(saved)
  for (const [index, mode] of ['session', 'inherit', 'manual'].entries()) {
    const card = saved.cards[index]
    const edited = (await f.action('edit', card, { execution: { mode }, sessionId: null })).cards[index]
    assert.equal(edited.id, card.id)
    assert.equal(edited.bot, undefined)
    assert.equal(edited.sessionId, undefined)
    const started = await f.action('start', edited)
    const doing = started.cards[index]
    if (mode === 'session') {
      assert.equal(doing.executionSessionId, 'dedicated-session')
      assert.ok(started.sessionIds.includes('dedicated-session'))
    }
    const returned = (await f.action('submit', doing, { summary: 'Ready', evidence: 'Verified.' })).cards[index]
    const rework = (await f.action('return', returned, { feedback: 'Check again.' })).cards[index]
    const review = (await f.action('submit', rework, { summary: 'Rechecked', evidence: 'Tests passed.' })).cards[index]
    const accepted = (await f.action('accept', review)).cards[index]
    assert.equal(accepted.column, 'done')
    assert.equal(accepted.bot, undefined)
  }
  assert.deepEqual(origins, [undefined])
})

test('multiple checks must be individually verified before a card is accepted', async t => {
  const f = fixture(t)
  const criteria = ['Linux', 'Windows']
  const task = (await f.create('Platforms', { criteria })).cards[0]
  const running = (await f.action('start', task)).cards[0]
  const review = (await f.action('submit', running, { summary: 'Built', evidence: 'Linux log' })).cards[0]
  await assert.rejects(f.action('accept', review), /each criterion/)
  const checks = criteria.map(criterion => ({ criterion, evidence: criterion + ' log', passed: true }))
  const done = (await f.action('accept', review, { checks })).cards[0]
  assert.deepEqual(done.report.checks, checks)
})

test('only explicit owner approval can accept multiple criteria without new checks and never rewrites the report', async t => {
  const f = fixture(t)
  const criteria = ['Linux', 'Windows']
  const task = (await f.create('Review releases', { criteria })).cards[0]
  const running = (await f.action('start', task)).cards[0]
  await assert.rejects(f.action('accept', running, { humanApproval: true }), { code: 'refused' })
  const report = { summary: 'Built', evidence: 'CI log', artifacts: ['out/release.zip'] }
  const review = (await f.action('submit', running, report)).cards[0]
  const payload = { id: review.id, revision: review.revision, projectId: 'project-a', humanApproval: true }
  await assert.rejects(f.call('accept', payload, other), { code: 'forbidden' })
  await assert.rejects(f.action('accept', review, { humanApproval: 'true' }), /each criterion/)
  await assert.rejects(f.action('accept', review, { humanApproval: false }), /each criterion/)
  await assert.rejects(f.action('return', review, { feedback: '  ' }), { code: 'invalid' })
  const done = (await f.call('accept', { ...payload, summary: 'Changed', evidence: 'Unverified', artifacts: [], checks: [{}] })).cards[0]
  assert.equal(done.column, 'done')
  assert.deepEqual(done.report, report)
  assert.deepEqual(done.history.at(-1).detail, { ...report, humanApproval: true })
  await assert.rejects(f.call('accept', payload), { code: 'stale' })
})

test('Bot revisions go to the assigned worker, and retry preserves the owner decision and current version', async t => {
  const reviews = []
  const report = { summary: 'Report', evidence: 'Real build log', artifacts: ['release.zip'] }
  const state = { column: 'review', report, version: 4 }
  const f = fixture(t, {
    version: 1,
    listTargets: async () => [{ id: 'team', title: 'Release', workers: [{ id: 'dev', title: 'Developer' }] }],
    dispatch: async () => ({ id: 'release-task' }),
    read: async () => state,
    async review(args) {
      reviews.push(args)
      state.column = args.action === 'return' ? 'doing' : 'done'
      if (reviews.length === 2) throw new Error('Response lost')
    },
  })
  const task = (await f.create('Deploy', { criteria: ['Linux', 'Windows'], bot: { target: 'team', worker: 'dev' } })).cards[0]
  const review = (await f.action('start', task)).cards[0]
  await assert.rejects(f.action('accept', review, { botVersion: 3, humanApproval: true }), { code: 'stale' })
  await assert.rejects(f.action('accept', review, { botVersion: 4 }), /each criterion/)
  await assert.rejects(f.action('return', review, { botVersion: 4, feedback: '' }), { code: 'invalid' })
  const doing = (await f.action('return', review, { botVersion: 4, feedback: '  Fix the Win build.  ' })).cards[0]
  assert.equal(doing.column, 'doing')
  assert.equal(reviews[0].id, 'release-task')
  assert.equal(reviews[0].action, 'return')
  assert.equal(reviews[0].feedback, 'Fix the Win build.')
  assert.deepEqual(reviews[0].card.bot, { target: 'team', worker: 'dev', id: 'release-task' })
  assert.equal(reviews[0].version, 4)
  state.column = 'review'
  state.version = 5
  const fixed = (await f.call('read', { projectId: 'project-a' })).cards[0]
  await assert.rejects(f.action('accept', fixed, { botVersion: 5, humanApproval: true, evidence: 'Replaced' }), { code: 'pending' })
  const pending = (await f.call('read', { projectId: 'project-a' })).cards[0]
  const done = (await f.action('accept', pending, { humanApproval: false })).cards[0]
  assert.equal(done.column, 'done')
  assert.deepEqual(done.report, report)
  assert.equal(reviews[1].operationId, reviews[2].operationId)
  for (const request of reviews.slice(1)) {
    assert.equal(request.humanApproval, true)
    assert.equal(request.checks, undefined)
    assert.equal(request.evidence, report.evidence)
    assert.equal(request.version, 5)
  }
})

test('one-click approval retains long Bot reports and artifact references across uncertain replies', async t => {
  const reviews = []
  const report = {
    summary: 'Result '.repeat(1200), evidence: '证'.repeat(8001),
    artifacts: Array.from({ length: 31 }, (_, index) => `out/${index}/${'a'.repeat(1000)}.log`),
  }
  const f = fixture(t, {
    version: 1,
    listTargets: async () => [{ id: 'worker', title: 'Worker' }],
    dispatch: async () => ({ id: 'task' }),
    read: async () => ({ column: 'review', report, version: 7 }),
    async review(args) {
      reviews.push(args)
      if (reviews.length === 1) throw new Error('Reply lost')
    },
  })
  const card = (await f.create('Export', { bot: { target: 'worker' } })).cards[0]
  const review = (await f.action('start', card)).cards[0]
  await assert.rejects(f.action('accept', review, { humanApproval: true, botVersion: 6 }), { code: 'stale' })
  await assert.rejects(f.action('accept', review, { botVersion: 7 }), { code: 'invalid' })
  assert.equal(reviews.length, 0)
  await assert.rejects(f.action('accept', review, { humanApproval: true, botVersion: 7, evidence: 'Ignore' }), { code: 'pending' })
  const pending = (await f.call('read', { projectId: 'project-a' })).cards[0]
  assert.equal(pending.pendingAction, 'accept')
  await f.action('accept', pending, { summary: 'Ignore', artifacts: [] })
  const saved = f.store.read('project-a').cards[0]
  assert.equal(saved.column, 'done')
  assert.deepEqual(saved.report, report)
  assert.deepEqual(saved.history.at(-1).detail, { ...report, humanApproval: true })
  assert.equal(reviews[0].operationId, reviews[1].operationId)
  for (const receipt of reviews) {
    assert.equal(receipt.version, 7)
    assert.equal(receipt.evidence, report.evidence)
    assert.deepEqual(receipt.artifacts, report.artifacts)
  }
})

test('a cancelled Bot dispatch is archived, not accepted, and cannot unblock its successors or repeat', async t => {
  let cancelled = false
  const f = fixture(t, {
    version: 1, listTargets: async () => [{ id: 'helper', title: 'Helper' }],
    dispatch: async () => ({ id: 'linked' }),
    read: async () => cancelled ? { column: 'done', phase: 'cancelled', archivedAt: 123 } : { column: 'doing' },
  })
  const first = (await f.create('Run checks', { bot: { target: 'helper' }, repeat: { kind: 'after', days: 1, autoStart: true } })).cards[0]
  await f.create('Continue', { dependencies: [first.id] })
  await f.action('start', first)
  cancelled = true
  const read = () => f.call('read', { projectId: 'project-a' })
  const [card, next] = (await read()).cards
  assert.equal(card.phase, 'cancelled')
  assert.equal(card.archivedAt, 123)
  assert.notEqual(card.column, 'done')
  assert.equal(card.acceptedAt, undefined)
  assert.equal(card.repeat, undefined)
  assert.equal(card.history.at(-1).event, 'cancelled')
  assert.deepEqual(next.blockedBy, [{ id: first.id, title: first.title }])
  assert.equal(f.store.read('project-a').cards[0].phase, 'cancelled')
  assert.equal((await read()).cards[0].revision, card.revision)
  await assert.rejects(f.action('start', next), { code: 'blocked' })
  await assert.rejects(f.create('New successor', { dependencies: [card.id] }), { code: 'invalid' })
  const edited = (await f.action('edit', next, { dependencies: [] })).cards[1]
  assert.equal((await f.action('start', edited)).cards[1].column, 'doing')
  f.setProvider(undefined)
  assert.equal((await read()).cards[0].archivedAt, 123)
})

test('the owner receives coalesced count-only updates for inactive projects, linked work and reconnects', async t => {
  let notify, observers = 0, scanning = 0, fullReads = 0, phase = 'doing'
  const f = fixture(t, {
    version: 1,
    listTargets: async () => [{ id: 'helper', title: 'Helper' }],
    dispatch: async () => ({ id: 'linked' }),
    read: async () => ({ column: phase }),
    listCards: async () => { fullReads++; return [] },
    subscribe(_source, publish) { observers++; notify = publish; return () => { observers-- } },
    listPlacements: async sources => {
      scanning++
      return sources.map(source => ({ projectId: source.projectId,
        cards: source.projectId === 'project-b' ? [{ id: 'linked', column: phase }] : [] }))
    },
  })
  const job = (await f.create('private title', { bot: { target: 'helper' } }, 'project-b')).cards[0]
  await f.action('start', job, {}, 'project-b')
  const frames = []
  const out = { snapshot(name, data) { assert.equal(name, 'counts'); frames.push(data) } }
  const options = { topic: 'mek.board.counts', signal: new AbortController().signal }
  assert.equal(f.api.open(out, { ...options, peer: other }), undefined)
  const open = () => f.api.open(out, { ...options, peer: owner })
  const reads = fullReads
  const close = open()
  await until(() => frames.length === 1)
  const counts = () => frames.at(-1).counts.find(entry => entry.id === 'project-b')
  assert.deepEqual(counts(), { id: 'project-b', todo: 0, review: 0 })
  assert.equal(fullReads, reads)
  assert.equal(observers, 1)
  phase = 'review'
  for (let i = 0; i < 15; i++) notify()
  await until(() => frames.length === 2)
  assert.equal(scanning, 2)
  assert.equal(fullReads, reads)
  assert.equal(counts().review, 1)
  assert.doesNotMatch(JSON.stringify(frames), /private title|linked|session-b|Work B/)
  await f.create('Another', {}, 'project-b')
  await until(() => counts().todo === 1)
  close()
  assert.equal(observers, 0)
  await f.create('While closed', {}, 'project-b')
  const reopen = open()
  await until(() => counts().todo === 2)
  reopen()
  assert.equal(observers, 0)
})
