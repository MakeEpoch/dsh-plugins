import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { columnCounts } from './client/counts.js'
import { changeExecution, executionFor, executionReady } from './client/execution.js'
import { boardTopic, newestBoard, request } from './client/api.js'

test('project counts are the whole unarchived review and to-do columns', () => {
  assert.deepEqual(columnCounts([
    { column: 'review' },
    { column: 'todo' },
    { column: 'todo', archivedAt: 1 },
    { column: 'doing' },
    { column: 'done' },
    { column: 'review', title: 'still counted when a search would hide it' },
  ]), { review: 2, todo: 1 })
  assert.deepEqual(columnCounts(undefined), { review: 0, todo: 0 })
})

test('draws only the intended project and ignores older snapshots', () => {
  const current = { projectId: 'a', revision: 3, cards: [] }
  const newer = { projectId: 'a', revision: 4, cards: [{ id: 't' }] }
  assert.equal(newestBoard(current, newer, 'a'), newer)
  assert.equal(newestBoard(current, { ...newer, revision: 1 }, 'a'), current)
  assert.equal(newestBoard(current, { ...newer, projectId: 'b' }, 'a'), current)
  assert.equal(newestBoard(current, { ...newer, projectId: 'b' }, 'b').projectId, 'b')
  assert.equal(boardTopic('7a323c94-98f8-4196-8195-23a7c6db99e7'), 'mek.board.p-7a323c94-98f8-4196-8195-23a7c6db99e7')
})

test('the board RPC honors the DSH base path and keeps stale errors actionable', async () => {
  const fetch = globalThis.fetch
  globalThis.document = { baseURI: 'https://dsh.example/profile/' }
  globalThis.fetch = async (url, options) => {
    assert.equal(url.href, 'https://dsh.example/profile/api/mek/board')
    assert.equal(options.method, 'POST')
    const body = JSON.parse(options.body)
    assert.equal(body.payload.projectId, 'my-project')
    if (body.endpoint === 'read') return new Response(JSON.stringify({ ok: true, value: { projectId: 'my-project' } }))
    return new Response(JSON.stringify({ ok: false, error: { code: 'stale', message: 'Reload before acting.' } }), { status: 409 })
  }
  try {
    assert.deepEqual(await request('read', { projectId: 'my-project' }), { projectId: 'my-project' })
    await assert.rejects(request('start', { projectId: 'my-project' }), { code: 'stale', message: 'Reload before acting.' })
  } finally {
    globalThis.fetch = fetch
    delete globalThis.document
  }
})

test('the shipped entry integrates with the Session Header More menu and native right sidebar', () => {
  const path = new URL('./client.js', import.meta.url)
  let plugin
  runInNewContext(readFileSync(path, 'utf8'), {
    window: { __ModuleLoader__: { load({ factory }) { plugin = factory(() => ({})) } } },
  })
  assert.equal(typeof plugin?.apply, 'function')
  const called = []
  let menu, tab
  const ctx = {
    inject() {},
    provide(key, value) { assert.equal(key, 'mekBoardUi'); assert.equal(typeof value.Drawer, 'function') },
    effect(setup) { setup() },
    slots: { inject(_name, render) { render() }, register(config) { tab = config } },
    sidebarRightTabs: { register(config) { assert.equal(config.kind, 'mek-project-board') } },
    contextMenus: { register(value) { menu = value } },
    sidebarRight: { mounted: { getSnapshot: () => 'session-a' }, openTab(kind) { called.push(kind) } },
    locale: { getSnapshot: () => ({ active: 'zh-CN' }) },
  }
  plugin.apply(ctx)
  assert.equal(tab.name, 'sidebar.right.pane.tab')
  assert.equal(tab.inject('session-a').sessionId, 'session-a')
  assert.equal(menu.target, 'sessionHeader')
  assert.equal(menu.resolve({ sessionId: 'session-a' })[0].label, '项目看板')
  menu.resolve({ sessionId: 'session-b' })[0].run()
  menu.resolve({ sessionId: 'session-a' })[0].run()
  assert.deepEqual(called, ['mek-project-board'])
})


test('new cards inherit execution while old manual and Bot cards keep their existing behavior', () => {
  const session = { mode: 'session' }
  assert.deepEqual(executionFor(undefined, session), { configured: { mode: 'inherit' }, effective: session })
  assert.deepEqual(executionFor({}, session), { configured: { mode: 'manual' }, effective: { mode: 'manual' } })
  const bot = { mode: 'bot', target: 'lead', worker: 'coder' }
  assert.deepEqual(executionFor({ bot }, session), { configured: bot, effective: bot })
  assert.deepEqual(executionFor({ execution: { mode: 'inherit' } }, undefined).effective, { mode: 'manual' })
})

test('a previously started card displays its frozen mode while waiting cards show the current project default', () => {
  const card = { execution: { mode: 'inherit' } }
  assert.deepEqual(executionFor(card, { mode: 'session' }).effective, { mode: 'session' })
  const manual = { mode: 'manual' }
  const effectiveExecution = { mode: 'bot', target: 'lead' }
  assert.deepEqual(executionFor({ ...card, effectiveExecution }, manual).effective, effectiveExecution)
})

test('switching execution modes or Bot targets clears incompatible assignments', () => {
  const previous = { mode: 'bot', target: 'lead', worker: 'coder' }
  const targets = [{ id: 'lead', workers: [{ id: 'coder' }] }, { id: 'second' }]
  assert.deepEqual(changeExecution(previous, 'mode', 'session'), { mode: 'session' })
  assert.deepEqual(changeExecution(previous, 'target', 'second'), { mode: 'bot', target: 'second' })
  assert.deepEqual(changeExecution(previous, 'worker', ''), { mode: 'bot', target: 'lead' })
  assert.equal(executionReady(previous, targets), true)
  assert.equal(executionReady({ ...previous, target: 'second' }, targets), false)
  assert.equal(executionReady({ mode: 'session' }, []), true)
  assert.equal(executionReady({ mode: 'session' }, [], false), false)
})

test('the project picker keeps the newest counts when the initial read races a live frame', async () => {
  const { projectCounts } = await import('./client/counts.js')
  const list = { generation: 'a', snapshotOrder: 3, projects: [{ id: 'b', title: 'Demo', todo: 4, review: 1 }] }
  const live = { generation: 'a', snapshotOrder: 5, counts: [{ id: 'b', todo: 2, review: 3 }] }
  assert.deepEqual(projectCounts(list, live), [{ id: 'b', title: 'Demo', todo: 2, review: 3 }])
  assert.equal(projectCounts(list, { ...live, snapshotOrder: 1 }), list.projects)
  assert.deepEqual(projectCounts(list, { counts: [] }), [{ id: 'b', title: 'Demo', todo: null, review: null }])
  assert.equal(projectCounts(list, { ...live, generation: 'new', snapshotOrder: 1 })[0].todo, 2)
})
