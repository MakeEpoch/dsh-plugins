import { randomUUID } from 'node:crypto'
import { BoardError } from './store.js'

const dayMs = 24 * 60 * 60 * 1000
const beijingOffsetMs = 8 * 60 * 60 * 1000

export function parseRepeat(value) {
  if (value === null) return null
  if (!value || typeof value !== 'object' || Array.isArray(value) || typeof value.autoStart !== 'boolean') {
    throw new BoardError('invalid', 'Choose a repeat rule and whether new occurrences start automatically.')
  }
  const { kind, autoStart, days, time, weekday } = value
  if (kind === 'after') {
    if (!Number.isInteger(days) || days < 1 || days > 365) {
      throw new BoardError('invalid', 'Choose 1–365 days after acceptance.')
    }
    return { kind, days, autoStart }
  }
  if (kind !== 'daily' && kind !== 'weekly') throw new BoardError('invalid', 'Choose a supported repeat rule.')
  if (typeof time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) || time.length !== 5) {
    throw new BoardError('invalid', 'Choose a Beijing time in HH:mm format.')
  }
  if (kind === 'daily') return { kind, time, autoStart }
  if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) {
    throw new BoardError('invalid', 'Choose the weekday for this repeat rule.')
  }
  return { kind, time, weekday, autoStart }
}

export function nextRepeatAt(rule, acceptedAt) {
  if (!rule) return null
  if (rule.kind === 'after') return acceptedAt + rule.days * dayMs
  // Work in Beijing calendar days regardless of the server's time zone.
  const local = new Date(acceptedAt + beijingOffsetMs)
  const [hour, minute] = rule.time.split(':').map(Number)
  const weekday = local.getUTCDay()
  local.setUTCHours(hour, minute, 0, 0)
  let candidate = local.getTime() - beijingOffsetMs
  if (rule.kind === 'weekly') candidate += ((rule.weekday - weekday + 7) % 7) * dayMs
  if (candidate > acceptedAt) return candidate
  return candidate + (rule.kind === 'weekly' ? 7 : 1) * dayMs
}

export function makeNextCard(previous, now) {
  const execution = previous.execution ?? { mode: 'manual' }
  const card = {
    id: randomUUID(), seriesId: previous.seriesId ?? previous.id, previousCardId: previous.id,
    column: 'todo', revision: 1, createdAt: now, updatedAt: now,
    title: previous.title, instruction: previous.instruction,
    criteria: [...previous.criteria], attachments: [...previous.attachments], dependencies: [...previous.dependencies],
    execution: { mode: execution.mode }, repeat: { ...previous.repeat }, history: [{ event: 'created', at: now }],
  }
  if (previous.sessionId) card.sessionId = previous.sessionId
  if (execution.mode === 'bot') {
    card.bot = { target: execution.target, ...(execution.worker ? { worker: execution.worker } : {}) }
    Object.assign(card.execution, card.bot)
  }
  if (card.repeat.autoStart) card.autoStartPending = true
  return card
}
