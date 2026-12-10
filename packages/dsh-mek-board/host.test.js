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

function fixture(t, provider) {
  const directory = mkdtempSync(join(tmpdir(), 'dsh-mek-board-test-'))
  const store = openBoardStore(directory)
  const workspaces = [
    { id: 'project-a', title: 'Work A', sessionIds: ['session-a'] },
    { id: 'project-b', title: 'Work B', sessionIds: ['session-b'] },
  ]
  const registry = { list: () => workspaces, get: id => workspaces.find(item => item.id === id) }
  const api = createBoardApi({ registry, storage: () => store, getProvider: () => provider })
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
  return { api, call, create, action, directory, workspaces, setProvider }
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
    async read() { return { column, report, sessionId: 'session-a', version: column === 'review' ? 3 : 4 } },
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
})
