import assert from 'node:assert/strict'
import { test } from 'node:test'
import { makeNextCard, nextRepeatAt, parseRepeat } from './repeat.js'

const daily = { kind: 'daily', time: '00:05', autoStart: false }
const weekly = { kind: 'weekly', time: '09:00', weekday: 5, autoStart: false }
const after = { kind: 'after', days: 2, autoStart: true }
const local = date => Date.parse(date + '+08:00')

test('validates the repeat rule before persisting a card', () => {
  for (const rule of [null, daily, weekly, after]) assert.deepEqual(parseRepeat(rule), rule)
  for (const rule of [
    undefined, 'daily', {}, { ...daily, autoStart: 'false' }, { ...daily, kind: 'cron' },
    { ...daily, time: '25:01' }, { ...daily, time: '9:01' }, { ...weekly, weekday: -1 },
    { ...weekly, weekday: 7 }, { ...weekly, weekday: '1' }, { ...after, days: 0 },
    { ...after, days: 366 }, { ...after, days: 1.5 },
  ]) assert.throws(() => parseRepeat(rule), { code: 'invalid' })
})

test('fixed repeats use Beijing dates and require a slot strictly after acceptance', () => {
  assert.equal(nextRepeatAt(daily, local('2028-02-28T23:59:59')), local('2028-02-29T00:05:00'))
  assert.equal(nextRepeatAt(daily, local('2028-02-29T00:04:59.999')), local('2028-02-29T00:05:00'))
  assert.equal(nextRepeatAt(daily, local('2028-02-29T00:05:00')), local('2028-03-01T00:05:00'))
  assert.equal(nextRepeatAt(weekly, local('2026-12-10T23:00:00')), local('2026-12-11T09:00:00'))
  assert.equal(nextRepeatAt(weekly, local('2026-12-11T09:00:00')), local('2026-12-18T09:00:00'))
  assert.equal(nextRepeatAt(weekly, local('2026-12-12T05:00:00')), local('2026-12-18T09:00:00'))
})

test('after-acceptance intervals keep the actual acceptance time', () => {
  const accepted = local('2026-12-31T23:58:08.031')
  assert.equal(nextRepeatAt(after, accepted), local('2027-01-02T23:58:08.031'))
  assert.equal(nextRepeatAt(null, accepted), null)
})

test('a new occurrence keeps template fields and its series, with independent execution state', () => {
  const previous = {
    id: 'card1', title: 'Weekly report', instruction: 'Review progress', column: 'done', revision: 12,
    criteria: ['Checked'], attachments: ['scope.md'], dependencies: ['prepare'], sessionId: 'origin',
    execution: { mode: 'inherit' }, startedExecution: { mode: 'bot', target: 'old' },
    bot: { target: 'old', id: 'old-run' }, requestId: 'original-request', executionSessionId: 'old-session',
    report: { summary: 'Old result' }, history: [{ event: 'accepted' }], operation: { action: 'accept' },
    archivedAt: 10, nextRepeatAt: 15, repeat: daily,
  }
  const next = makeNextCard(previous, 20)
  assert.deepEqual(next, {
    id: next.id, seriesId: 'card1', previousCardId: 'card1', sessionId: 'origin',
    column: 'todo', revision: 1, createdAt: 20, updatedAt: 20, title: 'Weekly report',
    instruction: 'Review progress', criteria: ['Checked'], attachments: ['scope.md'], dependencies: ['prepare'],
    execution: { mode: 'inherit' }, repeat: daily, history: [{ event: 'created', at: 20 }],
  })
  assert.notEqual(next.id, previous.id)
  for (const key of ['criteria', 'attachments', 'dependencies', 'execution', 'repeat']) {
    assert.notEqual(next[key], previous[key])
  }
  const third = makeNextCard({ ...next, execution: { mode: 'bot', target: 'new', worker: 'worker' }, repeat: after }, 30)
  assert.deepEqual(third.bot, { target: 'new', worker: 'worker' })
  assert.equal(third.autoStartPending, true)
  assert.equal(third.seriesId, previous.id)
  assert.equal(third.previousCardId, next.id)
})
