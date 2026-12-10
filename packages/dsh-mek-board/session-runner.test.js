import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createSessionRunner } from './session-runner.js'

function fixture() {
  const events = [], byId = new Map(), settings = {}
  const first = {
    id: 'project', sessionIds: ['unrelated-source'],
    async attachSession(id) { events.push(['attach', id]); this.sessionIds.push(id) },
  }
  const second = { id: 'other', sessionIds: [] }
  const registry = {
    get: id => [first, second].find(workspace => workspace.id === id),
    list: () => [first, second],
    archivedSessionIds: [],
  }
  const ctx = {
    workspaceRegistry: registry,
    sessionController: {
      async create({ workspaceId, sessionId }) {
        events.push(['create', workspaceId, sessionId])
        byId.set(sessionId, { id: sessionId })
        if (settings.failAttach) throw new Error('workspace attach failed')
        registry.get(workspaceId).sessionIds.push(sessionId)
        return { sessionId }
      },
      async resolveAgent(id) {
        const session = byId.get(id)
        return session ? { agent: { session } } : { error: { code: 'session/not-found' } }
      },
      async rename({ sessionId, title }) {
        events.push(['rename', sessionId, title])
      },
      async prompt(body) {
        const seen = byId.get(body.sessionId).accepted ??= new Set()
        events.push(['prompt', body])
        assert.ok(first.sessionIds.includes(body.sessionId), 'No submission outside the selected project')
        assert.equal(card.executionSessionId, body.sessionId, 'Save the Session link before any prompt')
        seen.add(body.requestId)
        if (settings.loseReply) throw new Error('acceptance reply lost')
        return { accepted: true }
      },
    },
    sessions: {
      async flush(session) { events.push(['flush', session.id]); return !settings.failFlush },
    },
  }
  const card = {
    id: 'card', title: 'Verify the report', instruction: 'Read the draft and reconcile the totals.',
    criteria: ['Rows sum to the control total'], attachments: ['reports/draft.md', 'https://example.test/ref'],
  }
  const source = {
    projectId: first.id, sessionIds: ['unrelated-source'], card, operationId: 'operation',
    rememberSession: async sessionId => {
      events.push(['remember', sessionId])
      if (settings.failRemember) throw new Error('board write failed')
      card.executionSessionId = sessionId
    },
  }
  return { first, second, registry, ctx, runner: createSessionRunner(ctx), card, source, events, byId, settings }
}

test('start creates a new Session for the exact project and durably links it before submitting the complete task', async () => {
  const { runner, source, events } = fixture()
  const { sessionId } = await runner.start(source)
  assert.notEqual(sessionId, 'unrelated-source')
  assert.deepEqual(events.map(([verb]) => verb), ['create', 'remember', 'rename', 'prompt', 'flush'])
  assert.deepEqual(events[0], ['create', 'project', sessionId])
  assert.equal(events[3][1].mode, 'queue')
  const message = events[3][1].content[0].text
  for (const text of ['Verify the report', source.card.instruction, ...source.card.criteria, ...source.card.attachments]) assert.ok(message.includes(text))
})

test('an uncertain prompt or flush retries the same Session and DSH request ID', async () => {
  const { runner, source, card, events, byId, settings } = fixture()
  settings.loseReply = true
  await assert.rejects(runner.start(source), /reply lost/)
  settings.loseReply = false
  settings.failFlush = true
  await assert.rejects(runner.start(source), /persistence/)
  settings.failFlush = false
  assert.deepEqual(await runner.start(source), { sessionId: card.executionSessionId })
  assert.equal(events.filter(([verb]) => verb === 'create').length, 1)
  assert.equal(events.filter(([verb]) => verb === 'remember').length, 1)
  assert.equal(byId.get(card.executionSessionId).accepted.size, 1)
})

test('after interrupted creation or board checkpoint, restart recovers the reserved Session without a second create', async () => {
  for (const failure of ['failAttach', 'failRemember']) {
    const { ctx, runner, source, card, events, settings } = fixture()
    settings[failure] = true
    await assert.rejects(runner.start(source), /failed/)
    assert.equal(card.executionSessionId, undefined)
    assert.equal(events.some(([verb]) => verb === 'prompt'), false)
    const original = events.find(([verb]) => verb === 'create')[2]
    settings[failure] = false
    const fromRestart = createSessionRunner(ctx)
    assert.deepEqual(await fromRestart.start(source), { sessionId: original })
    assert.equal(events.filter(([verb]) => verb === 'create').length, 1)
  }
})

test('return uses the original execution Session and stable new receipt, never creates or crosses projects', async () => {
  const { runner, source, card, events, first, second, settings, byId } = fixture()
  const { sessionId } = await runner.start(source)
  const revision = { ...source, operationId: 'feedback1', feedback: 'Check the rejected rows again.' }
  settings.loseReply = true
  await assert.rejects(runner.return(revision), /reply lost/)
  settings.loseReply = false
  await runner.return(revision)
  assert.equal(byId.get(sessionId).accepted.size, 2, 'One start and one accepted revision')
  assert.match(events.findLast(([verb]) => verb === 'prompt')[1].content[0].text, /Check the rejected rows again/)
  assert.equal(events.filter(([verb]) => verb === 'create').length, 1)
  first.sessionIds = first.sessionIds.filter(id => id !== sessionId)
  second.sessionIds.push(sessionId)
  const actionsBefore = events.length
  await assert.rejects(runner.return({ ...revision, operationId: 'feedback2' }), /outside this project/)
  await assert.rejects(runner.start(source), /outside this project/)
  await assert.rejects(runner.start({ ...source, projectId: 'other', card }), /does not own/)
  assert.equal(events.length, actionsBefore)
})
