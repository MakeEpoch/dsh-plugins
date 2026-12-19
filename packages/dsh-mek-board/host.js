import { randomUUID } from 'node:crypto'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { columnCounts } from './client/counts.js'
import { BoardError, openBoardStore } from './store.js'
import { parseRepeat, nextRepeatAt, makeNextCard } from './repeat.js'
import { createSessionRunner } from './session-runner.js'

export const inject = ['connection', 'workspaceRegistry']
const ROUTE = '/api/mek/board'
const TOPIC = 'mek.board'
const PROJECT_TOPIC = `${TOPIC}.p-`
const COUNTS = Symbol('project counts')
const ID = /^[A-Za-z0-9_-]{1,120}$/
const COLUMNS = new Set(['todo', 'doing', 'review', 'done'])
const MAX_CARDS = 1000
const MAX_HISTORY = 50
const UPDATE_DELAY_MS = 20
const DEFINITIVE_EXECUTION_ERRORS = new Map([
  ['bot/board-stale', 'stale'], ['bot/board-rejected', 'refused'], ['session/board-rejected', 'refused'],
])
const MANUAL = Object.freeze({ mode: 'manual' })
const INHERIT = Object.freeze({ mode: 'inherit' })
const isObject = value => value && typeof value === 'object' && !Array.isArray(value)
const fail = (code, message) => { throw new BoardError(code, message) }
const invalid = message => fail('invalid', message)
// DSH 0.2.3-alpha.4 authenticates exact Fetch routes as owner and then
// calls route.fetch(request) without forwarding the Peer. MEK Events uses
// that same owner-only route. Preserve an explicit Peer on other carriers.
const exactRouteOwner = Object.freeze({ principal: Object.freeze({ kind: 'owner' }) })
const isOwner = peer => peer?.principal?.kind === 'owner'

function text(value, max, label, optional = false) {
  if (optional && (value === undefined || value === '')) return ''
  if (typeof value !== 'string' || value.length > max || !value.trim()) invalid(`Provide ${label} of 1–${max} characters.`)
  return value.trim()
}

function texts(value, max, length, label) {
  if (value === undefined) return []
  if (!Array.isArray(value) || value.length > max) invalid(`Provide at most ${max} ${label}.`)
  return [...new Set(value.map(item => text(item, length, label)))]
}

function findCard(board, id) {
  const card = board.cards.find(item => item.id === id)
  if (!card) fail('not-found', 'This card does not belong to the selected project.')
  return card
}

function record(card, event, detail) {
  card.revision++
  const at = Date.now()
  card.updatedAt = at
  card.history = [...card.history, { event, at, ...(detail ? { detail } : {}) }].slice(-MAX_HISTORY)
}

function validateGraph(board, changed, dependencies) {
  const pending = [...dependencies]
  const visited = new Set()
  while (pending.length) {
    const id = pending.pop()
    if (id === changed.id) invalid('A card cannot depend on itself.')
    if (visited.has(id)) continue
    visited.add(id)
    const card = findCard(board, id)
    if (card.archivedAt && card.column !== 'done') invalid('An archived unfinished card cannot be a prerequisite.')
    pending.push(...card.dependencies)
  }
}

function prerequisites(board, card) {
  return card.dependencies.map(id => findCard(board, id)).filter(item => item.column !== 'done')
    .map(({ id, title }) => ({ id, title }))
}

const boardDefault = board => board.defaultExecution ?? MANUAL
const botExecution = bot => ({ mode: 'bot', target: bot.target, ...(bot.worker ? { worker: bot.worker } : {}) })
const cardExecution = card => card.execution ?? (card.bot ? botExecution(card.bot) : MANUAL)
function effectiveExecution(board, card) {
  if (card.startedExecution) return card.startedExecution
  const configured = cardExecution(card)
  return configured.mode === 'inherit' ? boardDefault(board) : configured
}

function parseExecution(value, inherit = false) {
  if (!isObject(value) || !['manual', 'session', 'bot', ...(inherit ? ['inherit'] : [])].includes(value.mode)) {
    invalid('Choose a valid execution mode.')
  }
  if (value.mode !== 'bot') {
    if (value.target !== undefined || value.worker !== undefined) invalid('Bot targets require Bot execution.')
    return { mode: value.mode }
  }
  if (typeof value.target !== 'string' || !value.target || (value.worker !== undefined && (typeof value.worker !== 'string' || !value.worker))) {
    invalid('Select a valid Bot target and optional worker.')
  }
  return botExecution(value)
}

function sameExecution(left, right) {
  return left.mode === right.mode && left.target === right.target && left.worker === right.worker
}

function publicCard(board, card) {
  const { requestId: _requestId, startedExecution: _startedExecution, operation, ...visible } = card
  return { ...visible, execution: cardExecution(card), effectiveExecution: effectiveExecution(board, card),
    ...(operation ? { pendingAction: operation.action } : {}), blockedBy: prerequisites(board, card) }
}

function validateReport(body) {
  return { summary: text(body.summary, 8000, 'an outcome summary'), evidence: text(body.evidence, 8000, 'verification evidence'),
    artifacts: texts(body.artifacts, 30, 1000, 'artifact references') }
}

// An owner approves the versioned Bot delivery, not a new form submission.
// Preserve the exact saved fields across retries, even for long logs or paths.
function savedBotReport(report) {
  const { summary, evidence, artifacts = [] } = report ?? {}
  if (typeof summary !== 'string' || !summary.trim() || typeof evidence !== 'string' || !evidence.trim()
    || !Array.isArray(artifacts) || artifacts.some(item => typeof item !== 'string')) invalid('Read a complete Bot report before approval.')
  return { summary, evidence, artifacts }
}

export function createBoardApi({ registry, getProvider, sessionRunner, getSessionRunner = () => sessionRunner, storage, warn = () => {} }) {
  const listeners = new Map()
  const serial = new Map()
  const generation = randomUUID()
  let closed = false, sequence = 0
  let schedulerEnabled = false, ticking = false, timer
  let checkBotAt = 0

  function project(id) {
    if (typeof id !== 'string' || !ID.test(id)) invalid('Choose a DSH workspace.')
    const workspace = registry.get(id)
    if (!workspace) fail('not-found', 'The selected DSH workspace is unavailable.')
    return { projectId: id, sessionIds: [...new Set(workspace.sessionIds ?? [])] }
  }

  function provider() {
    const value = getProvider?.()
    return value?.version === 1 ? value : undefined
  }

  async function targetsFor(source, bot = provider()) {
    if (!bot) return []
    const values = await bot.listTargets(source)
    return values.map(({ id, title, workers }) => ({
      id, title, ...(Array.isArray(workers) ? { workers: workers.map(item => ({ id: item.id, title: item.title })) } : {}),
    }))
  }

  async function validateTarget(execution, source) {
    if (execution.mode !== 'bot') return execution
    const bot = provider()
    if (!bot) fail('unavailable', 'The Bot integration is unavailable.')
    const candidates = await targetsFor(source, bot)
    const target = candidates.find(item => item.id === execution.target)
    if (!target || (execution.worker && !target.workers?.some(item => item.id === execution.worker))) {
      fail('forbidden', 'Choose a Bot target in this DSH workspace.')
    }
    return execution
  }

  async function projectList(sessionId) {
    if (sessionId !== undefined && typeof sessionId !== 'string') invalid('Invalid source session.')
    const snapshotOrder = ++sequence
    const projects = registry.list()
    const owners = sessionId ? projects.filter(item => item.sessionIds?.includes(sessionId)) : []
    const counts = storage().counts()
    const bot = provider()
    if (bot?.listPlacements) {
      const sources = []
      for (const item of projects) {
        const current = counts.get(item.id)
        if (current?.review === null || current?.todo === null) continue
        sources.push(project(item.id))
      }
      let placed
      if (sources.length) {
        try {
          placed = await bot.listPlacements(sources)
        } catch (error) {
          warn(error)
        }
      }
      const returned = new Map()
      if (Array.isArray(placed)) {
        for (const item of placed) {
          if (item && typeof item.projectId === 'string' && Array.isArray(item.cards) && !returned.has(item.projectId)) {
            returned.set(item.projectId, item.cards)
          }
        }
      }
      for (const source of sources) {
        const current = counts.get(source.projectId) ?? { review: 0, todo: 0 }
        const cards = returned.get(source.projectId)
        if (!Array.isArray(placed) || !cards) {
          counts.set(source.projectId, { review: null, todo: null })
          continue
        }
        const extra = columnCounts(cards.filter(card => card?.id && !current.covered?.has(card.id)))
        counts.set(source.projectId, { review: current.review + extra.review, todo: current.todo + extra.todo })
      }
    }
    return { generation, snapshotOrder, projects: projects.map(({ id, title }) => {
      const count = counts.get(id) ?? { review: 0, todo: 0 }
      return { id, title, review: count.review, todo: count.todo }
    }), ...(owners.length === 1 ? { projectId: owners[0].id } : {}) }
  }

  // Cancellation is terminal, but never satisfies a prerequisite. Archive
  // the original card in place and stop its schedule without recording acceptance.
  function archiveCancelled(card, state) {
    card.column = 'doing'
    card.phase = 'cancelled'
    card.archivedAt = state.archivedAt || Date.now()
    stopRepeat(card)
    record(card, 'cancelled')
  }

  async function snapshot(source, reconcile = true) {
    const snapshotOrder = ++sequence
    const board = storage().read(source.projectId)
    const bot = provider()
    let cancelled = false
    const botTargets = await targetsFor(source, bot).catch(error => { warn(error); return [] })
    function visibleCard(item) {
      const card = publicCard(board, item)
      if (card.sessionId && !source.sessionIds.includes(card.sessionId)) {
        delete card.sessionId
        card.sourceUnavailable = true
      }
      if (card.executionSessionId && !source.sessionIds.includes(card.executionSessionId)) {
        delete card.executionSessionId
        card.executionUnavailable = true
      }
      return card
    }
    const cards = await Promise.all(board.cards.map(async item => {
      const card = visibleCard(item)
      if (!bot || !card.bot?.id || card.archivedAt || item.operation) return card
      const state = await bot.read({ ...source, id: card.bot.id, card }).catch(error => { warn(error); return undefined })
      if (!state || !COLUMNS.has(state.column)) return card
      if (state.phase === 'cancelled') {
        archiveCancelled(item, state)
        cancelled = true
        return visibleCard(item)
      }
      return { ...card, column: state.column, report: state.report ?? card.report,
        ...(state.column === 'done' && Number.isFinite(state.acceptedAt) ? { acceptedAt: state.acceptedAt } : {}),
        phase: state.phase, needsAttention: state.needsAttention, checks: state.checks ?? card.report?.checks,
        waitForUser: state.waitForUser, decision: state.decision, botVersion: state.version,
        ...(source.sessionIds.includes(state.groupTimeline?.sessionId) ? { groupTimeline: state.groupTimeline } : {}),
        ...(source.sessionIds.includes(state.sessionId) ? { executionSessionId: state.sessionId } : {}) }
    }))
    if (cancelled && reconcile && !closed && bot === provider()) {
      project(board.projectId)
      persist(board)
    }
    if (bot?.listCards) {
      const known = new Set(board.cards.map(card => card.bot?.id).filter(Boolean))
      const imported = await bot.listCards(source).catch(error => { warn(error); return [] })
      for (const item of imported) {
        if (!item || !item.id || !COLUMNS.has(item.column) || known.has(item.id)) continue
        const card = { ...item, id: `bot:${item.id}`, external: true }
        if (!source.sessionIds.includes(card.sessionId)) delete card.sessionId
        if (!source.sessionIds.includes(card.groupTimeline?.sessionId)) delete card.groupTimeline
        cards.push(card)
      }
    }
    return { ...board, defaultExecution: boardDefault(board), cards, sessionIds: source.sessionIds,
      botAvailable: Boolean(bot), sessionAvailable: Boolean(getSessionRunner()), botTargets, generation, snapshotOrder }
  }

  function broadcast(id) {
    listeners.get(id)?.publish()
    listeners.get(COUNTS)?.publish()
  }

  function run(id, operation) {
    const previous = serial.get(id) ?? Promise.resolve()
    const result = previous.then(() => {
      if (closed) fail('unavailable', 'The board plugin is stopping.')
      return operation()
    })
    const settled = result.catch(() => {})
    serial.set(id, settled)
    void settled.then(() => { if (serial.get(id) === settled) serial.delete(id) })
    return result
  }

  function persist(board) {
    storage().save(board)
    broadcast(board.projectId)
    if (schedulerEnabled && !ticking) scheduleWake()
  }

  async function fields(board, card, body, source) {
    const next = { ...card }
    if (body.title !== undefined || !card.title) next.title = text(body.title, 240, 'a title')
    if (body.instruction !== undefined) next.instruction = text(body.instruction, 8000, 'instructions', true)
    if (body.criteria !== undefined) next.criteria = texts(body.criteria, 20, 500, 'completion checks')
    if (body.attachments !== undefined) next.attachments = texts(body.attachments, 20, 1000, 'input references')
    if (body.dependencies !== undefined) {
      next.dependencies = texts(body.dependencies, 100, 120, 'predecessor IDs')
      validateGraph(board, card, next.dependencies)
    }
    if (body.sessionId !== undefined) {
      if (body.sessionId === null) delete next.sessionId
      else if (!source.sessionIds.includes(body.sessionId)) fail('forbidden', 'The source session is outside this DSH workspace.')
      else next.sessionId = body.sessionId
    }
    if (body.execution !== undefined && body.bot !== undefined) invalid('Choose one execution specification.')
    if (body.execution !== undefined || body.bot !== undefined) {
      const requested = body.execution ?? (body.bot === null ? MANUAL : { ...body.bot, mode: 'bot' })
      next.execution = await validateTarget(parseExecution(requested, true), source)
      if (next.execution.mode === 'bot') {
        const { target, worker } = next.execution
        next.bot = { target, ...(worker ? { worker } : {}) }
      } else {
        delete next.bot
      }
    }
    if (body.repeat !== undefined) {
      const rule = parseRepeat(body.repeat)
      if (rule) next.repeat = rule
      else stopRepeat(next)
      if (!rule?.autoStart) delete next.autoStartPending
    }
    if (next.repeat?.autoStart && effectiveExecution(board, next).mode === 'manual') {
      invalid('Choose a Bot or DSH Session to start future occurrences automatically.')
    }
    return next
  }

  async function externalOperation(board, card, source, action, args, invoke) {
    if (card.operation && card.operation.action !== action) fail('pending', 'Finish the pending operation before changing this card.')
    if (!card.operation) {
      card.operation = { id: randomUUID(), action, args }
      record(card, 'requested', action)
      persist(board)
    }
    const { id: operationId, args: savedArgs } = card.operation
    const call = { ...project(source.projectId), card: publicCard(board, card), operationId }
    try {
      await invoke(call, savedArgs)
    } catch (error) {
      const code = DEFINITIVE_EXECUTION_ERRORS.get(error?.code)
      if (code && !(action === 'start' && card.executionSessionId)) {
        delete card.operation
        if (action === 'start' && !card.executionSessionId && !card.bot?.id) delete card.startedExecution
        record(card, 'refused', action)
        persist(board)
        fail(code, error.message)
      }
      warn(error)
      fail('pending', 'Execution is pending. Retry this action to recover the same request.')
    }
    delete card.operation
  }

  async function botOperation(board, card, source, action, args) {
    const bot = provider()
    if (!bot) fail('unavailable', 'The Bot integration is unavailable.')
    const { target, worker } = effectiveExecution(board, card)
    const binding = { target, ...(worker ? { worker } : {}), ...(card.bot?.id ? { id: card.bot.id } : {}) }
    await externalOperation(board, card, source, action, args, async (call, savedArgs) => {
      call.card.bot = binding
      if (action === 'start') {
        const receipt = await bot.dispatch(call)
        if (typeof receipt?.id !== 'string' || !receipt.id) throw new Error('Bot dispatch did not return an ID')
        card.bot = { ...binding, id: receipt.id }
      } else {
        await bot.review({ ...call, id: binding.id, ...savedArgs, action })
      }
    })
  }

  async function sessionOperation(board, card, source, action, args) {
    const runner = getSessionRunner()
    if (!runner) fail('unavailable', 'DSH Session execution is unavailable.')
    await externalOperation(board, card, source, action, args, async (call, savedArgs) => {
      const rememberSession = id => {
        if (typeof id !== 'string' || !id) throw new Error('DSH did not identify an execution Session')
        if (card.executionSessionId === id) return
        if (card.executionSessionId) throw new Error('The execution Session changed during recovery')
        card.executionSessionId = id
        persist(board)
      }
      const receipt = action === 'start'
        ? await runner.start({ ...call, rememberSession })
        : await runner.return({ ...call, ...savedArgs })
      rememberSession(receipt?.sessionId)
    })
  }

  async function startCard(board, card, source, expectedExecution) {
    if (card.column !== 'todo') fail('refused', 'Only a card in To do can start.')
    if (prerequisites(board, card).length) fail('blocked', 'Accept the prerequisite cards before starting.')
    const execution = effectiveExecution(board, card)
    if (!card.operation && expectedExecution !== undefined && !sameExecution(parseExecution(expectedExecution), execution)) {
      fail('stale', 'The card’s execution method changed. Check the selection and start it again.')
    }
    if (!card.operation) await validateTarget(execution, source)
    card.startedExecution = execution
    if (execution.mode === 'bot') await botOperation(board, card, source, 'start')
    if (execution.mode === 'session') await sessionOperation(board, card, source, 'start')
    card.column = 'doing'
    record(card, 'started')
    delete card.autoStartPending
    delete card.autoStartError
  }

  function acceptCard(card, report, acceptedAt, humanApproval = false) {
    card.column = 'done'
    card.report = report
    record(card, 'accepted', humanApproval ? { ...report, humanApproval: true } : report)
    if (card.repeat) card.nextRepeatAt = nextRepeatAt(card.repeat, acceptedAt)
  }

  function stopRepeat(card) {
    delete card.repeat
    delete card.nextRepeatAt
    delete card.repeatError
    delete card.autoStartPending
    delete card.autoStartError
  }

  async function update(endpoint, body, source) {
    const board = storage().read(source.projectId)
    if (endpoint === 'create') {
      const requestId = text(body.requestId, 120, 'a request ID')
      if (board.cards.some(card => card.requestId === requestId)) return snapshot(source)
      if (board.cards.length >= MAX_CARDS) fail('limit', 'This project board reached its card limit.')
      const now = Date.now()
      const card = await fields(board, {
        id: randomUUID(), requestId, column: 'todo', revision: 0, title: '', instruction: '',
        criteria: [], dependencies: [], attachments: [], history: [], execution: INHERIT, createdAt: now, updatedAt: now,
      }, body, source)
      record(card, 'created')
      board.cards.push(card)
    } else if (endpoint === 'settings') {
      if (body.revision !== board.revision) fail('stale', 'This board changed. Reload it and retry.')
      board.defaultExecution = await validateTarget(parseExecution(body.defaultExecution), source)
    } else if (endpoint === 'reorder') {
      if (body.revision !== board.revision) fail('stale', 'This board changed. Reload it and retry.')
      const eligible = board.cards.filter(card => card.column === 'todo' && !card.archivedAt && !card.operation)
      const items = new Map(eligible.map(card => [card.id, card]))
      if (!Array.isArray(body.ids) || body.ids.length !== items.size || new Set(body.ids).size !== items.size || body.ids.some(id => !items.has(id))) invalid('Reorder the currently available backlog.')
      const order = body.ids.map(id => items.get(id))
      let index = 0
      board.cards = board.cards.map(card => items.has(card.id) ? order[index++] : card)
    } else {
      const card = findCard(board, body.id)
      if (card.revision !== body.revision) fail('stale', 'This card changed. Reload it and retry.')
      if (card.archivedAt) fail('refused', 'This card is archived.')
      if (card.operation && card.operation.action !== endpoint) fail('pending', 'Finish the pending execution first.')
      if (endpoint === 'edit') {
        if (card.column !== 'todo' || card.bot?.id || card.executionSessionId) fail('refused', 'Only cards without execution can be edited.')
        const updated = await fields(board, card, body, source)
        record(updated, 'edited')
        board.cards[board.cards.indexOf(card)] = updated
      } else if (endpoint === 'start') {
        await startCard(board, card, source, body.expectedExecution)
      } else if (endpoint === 'submit') {
        if (effectiveExecution(board, card).mode === 'bot' || card.column !== 'doing') fail('refused', 'Submit the result of work in progress outside Bot execution.')
        card.report = validateReport(body)
        card.column = 'review'
        record(card, 'submitted', card.report)
      } else if (endpoint === 'return' || endpoint === 'accept' || endpoint === 'answer') {
        if (card.bot && !card.bot.id) fail('refused', 'Dispatch this card before reviewing its result.')
        const pending = card.operation?.args
        const reviewed = card.bot && !pending ? (await snapshot(source, false)).cards.find(item => item.id === card.id) : card
        if (!pending && endpoint !== 'answer' && reviewed.column !== 'review') fail('refused', 'Review a returned result first.')
        if (!pending && endpoint === 'answer' && (!card.bot || !reviewed.decision)) fail('refused', 'There is no current request for your answer.')
        if (!pending && reviewed.botVersion !== undefined && body.botVersion !== reviewed.botVersion) fail('stale', 'The Bot result changed. Reload the card before reviewing it.')
        const version = pending?.version ?? reviewed.botVersion
        if (endpoint === 'return') {
          const feedback = pending?.feedback ?? text(body.feedback, 8000, 'your revision request')
          if (card.bot) await botOperation(board, card, source, 'return', { feedback, version })
          if (effectiveExecution(board, card).mode === 'session') await sessionOperation(board, card, source, 'return', { feedback })
          delete card.report
          card.column = 'doing'
          record(card, 'returned', feedback)
        } else if (endpoint === 'accept') {
          // A direct owner decision accepts the current report as submitted. Never
          // let request fields replace it or manufacture per-criterion evidence.
          // A retry must preserve the original decision, even after a lost reply.
          const humanApproval = (pending ?? body).humanApproval === true
          const fields = pending ?? (humanApproval ? reviewed.report : { ...reviewed.report, ...body })
          const report = humanApproval && card.bot ? savedBotReport(fields) : validateReport(fields ?? {})
          if (!humanApproval && (card.criteria.length > 1 || fields.checks !== undefined)) {
            if (!Array.isArray(fields.checks) || fields.checks.length !== card.criteria.length) invalid('Verify each criterion separately.')
            report.checks = card.criteria.map((criterion, i) => {
              const check = fields.checks[i]
              if (check?.criterion !== criterion || check.passed !== true) invalid('Review the current criteria in order.')
              return { criterion, passed: true, evidence: text(check.evidence, 8000, 'criterion evidence') }
            })
          }
          if (card.bot) await botOperation(board, card, source, 'accept', { ...report, version, ...(humanApproval && { humanApproval: true }) })
          acceptCard(card, report, Date.now(), humanApproval)
        } else {
          const decisionId = pending?.decisionId ?? reviewed.decision.id
          const answer = pending?.answer ?? text(body.answer, 8000, 'your answer')
          if (!pending && body.decisionId !== decisionId) fail('stale', 'This question changed. Reload it and retry.')
          await botOperation(board, card, source, 'answer', { decisionId, answer, version })
          record(card, 'answered', answer)
        }
      } else if (endpoint === 'stop-repeat') {
        if (!card.repeat) fail('refused', 'This card has no active repeat rule.')
        stopRepeat(card)
        record(card, 'repeat-stopped')
      } else if (endpoint === 'archive') {
        if (card.column !== 'done' && card.column !== 'todo') fail('refused', 'Archive a pending or accepted card.')
        if (card.column !== 'done' && board.cards.some(item => !item.archivedAt && item.dependencies.includes(card.id))) fail('blocked', 'Remove this prerequisite from its dependent cards before archiving.')
        stopRepeat(card)
        card.archivedAt = Date.now()
        record(card, 'archived')
      } else fail('not-found', 'Unknown board operation.')
    }
    // Project registration may disappear while an asynchronous provider request runs.
    // Keep any already recorded intent recoverable instead of writing under a new project.
    const current = project(board.projectId)
    persist(board)
    return snapshot(current)
  }

  // Materialize at most one outstanding occurrence per series. The successor and
  // its predecessor link share a single revision-checked SQLite write.
  async function processProjectRepeats(source, now, checkBot) {
    const board = storage().read(source.projectId)
    let changed = false
    const bot = checkBot && provider()
    for (const card of [...board.cards]) {
      if (!card.repeat || card.archivedAt) continue
      if (bot && card.bot?.id && card.column !== 'done' && !card.operation) {
        const state = await bot.read({ ...source, id: card.bot.id, card: publicCard(board, card) }).catch(error => { warn(error) })
        if (state?.phase === 'cancelled') {
          archiveCancelled(card, state)
          changed = true
          continue
        }
        if (state?.column === 'done' && Number.isFinite(state.acceptedAt)) {
          acceptCard(card, state.report, state.acceptedAt)
          changed = true
        }
      }
      if (card.column !== 'done' || card.nextRepeatAt == null || card.nextRepeatAt > now) continue
      if (board.cards.length >= MAX_CARDS) {
        delete card.nextRepeatAt
        card.repeatError = 'This project reached its card limit.'
        record(card, 'repeat-paused')
      } else {
        const next = makeNextCard({ ...card, execution: cardExecution(card) }, now)
        if (next.sessionId && !source.sessionIds.includes(next.sessionId)) delete next.sessionId
        card.nextCardId = next.id
        stopRepeat(card)
        record(card, 'repeated')
        board.cards.push(next)
      }
      changed = true
    }
    if (changed) {
      project(board.projectId)
      persist(board)
    }
    for (const card of board.cards) {
      if (!card.repeat?.autoStart || !card.autoStartPending || card.column !== 'todo' || card.archivedAt) continue
      try {
        const current = project(source.projectId)
        if (effectiveExecution(board, card).mode === 'manual') fail('refused', 'Select an executor and start this card manually.')
        await startCard(board, card, current)
        persist(board)
      } catch (error) {
        // A lost receipt already has a durable operation ID. Expose its normal
        // retry action. Never dispatch a new operation after an uncertain reply.
        if (error.code === 'stale' || error.code === 'not-found') throw error
        delete card.autoStartPending
        card.autoStartError = error.message || 'Automatic start failed.'
        record(card, 'auto-start-failed')
        persist(board)
      }
    }
  }

  async function processRepeats(now = Date.now(), checkBot = true) {
    const store = storage()
    const ids = new Set(store.dueProjects(now))
    if (checkBot && provider()) for (const id of store.watchedProjects()) ids.add(id)
    for (const id of ids) {
      if (closed) break
      if (registry.get(id)) await run(id, () => processProjectRepeats(project(id), now, checkBot)).catch(warn)
    }
  }

  function scheduleWake(minDelay = 0) {
    clearTimeout(timer)
    if (closed || !schedulerEnabled) return
    const now = Date.now()
    const due = storage().nextDue()
    // Check the small due-time index periodically for changes from other hosts
    // and externally accepted Bot work, without reading idle project boards.
    const delay = Math.max(minDelay, Math.min(60000, (due ?? now + 60000) - now, Math.max(0, checkBotAt - now)))
    timer = setTimeout(tick, delay)
    timer.unref?.()
  }

  async function tick() {
    ticking = true
    const now = Date.now()
    try {
      const checkBot = now >= checkBotAt
      if (checkBot) checkBotAt = now + 60000
      await processRepeats(now, checkBot)
    } catch (error) { warn(error) }
    finally {
      ticking = false
      // An unregistered project can retain an overdue rule until restored.
      if (!closed) {
        const remaining = storage().nextDue()
        scheduleWake(remaining != null && remaining <= now ? 30000 : 0)
      }
    }
  }

  function startScheduler() {
    schedulerEnabled = true
    scheduleWake()
  }

  async function call(endpoint, body, peer) {
    if (!isOwner(peer)) fail('forbidden', 'Only the DSH owner may access this board.')
    if (closed) fail('unavailable', 'The board plugin is stopping.')
    if (body !== undefined && !isObject(body)) invalid('Invalid board request.')
    body ??= {}
    if (endpoint === 'projects') return projectList(body.sessionId)
    const source = project(body.projectId)
    if (endpoint === 'read') return run(source.projectId, () => snapshot(project(source.projectId)))
    return run(source.projectId, () => update(endpoint, body, project(source.projectId)))
  }

  async function fetch(request, peer = exactRouteOwner) {
    let response
    try {
      const body = await request.json().catch(() => undefined)
      if (!isObject(body) || typeof body.endpoint !== 'string') invalid('Invalid board request.')
      const value = await call(body.endpoint, body.payload, peer)
      response = { ok: true, value }
    } catch (error) {
      if (!(error instanceof BoardError)) warn(error)
      response = { ok: false, error: { code: error instanceof BoardError ? error.code : 'internal',
        message: error instanceof BoardError ? error.message : 'The board could not complete this request.' } }
    }
    return Response.json(response)
  }

  function releaseGroup(group) {
    clearTimeout(group.timer)
    group.unsubscribe?.()
    group.sinks.clear()
  }

  function attachProvider(group) {
    group.unsubscribe?.()
    group.unsubscribe = undefined
    try { group.unsubscribe = provider()?.subscribe?.(group.id === COUNTS ? { counts: true } : project(group.id), group.publish) }
    catch (error) { if (!(error instanceof BoardError)) warn(error) }
  }

  function providerChanged() {
    for (const group of listeners.values()) {
      attachProvider(group)
      group.publish()
    }
  }

  function createFeed(id) {
    const group = { id, sinks: new Set(), dirty: false, publishing: false, timer: undefined, unavailable: false }
    group.publish = () => {
      if (closed || !group.sinks.size) return
      group.dirty = true
      if (group.publishing || group.timer !== undefined) return
      group.timer = setTimeout(() => { void flush() }, UPDATE_DELAY_MS)
    }
    async function flush() {
      group.timer = undefined
      if (closed || !group.sinks.size) return
      group.dirty = false
      group.publishing = true
      const bot = provider()
      try {
        if (id === COUNTS) {
          const { projects, generation, snapshotOrder } = await projectList()
          if (closed || !group.sinks.size || bot !== provider()) return
          const counts = projects.map(({ id, review, todo }) => ({ id, review, todo }))
          const fields = JSON.stringify(counts)
          if (group.fields === fields) return
          group.fields = fields
          group.latest = { counts, generation, snapshotOrder }
          group.unavailable = false
          for (const { out, signal } of group.sinks) if (!signal.aborted) out.snapshot('counts', group.latest)
          return
        }
        const board = await run(id, () => snapshot(project(id)))
        if (closed || !group.sinks.size || bot !== provider()) return
        const { generation, snapshotOrder, ...data } = board
        const fields = Object.fromEntries(Object.entries(data).map(([key, value]) => [key, JSON.stringify(value)]))
        const previous = group.fields
        group.fields = fields
        group.latest = board
        group.unavailable = false
        const changed = Object.keys(fields).filter(key => fields[key] !== previous?.[key])
        if (!changed.length) return
        const patch = { projectId: id, revision: board.revision, generation, snapshotOrder }
        for (const key of changed) patch[key] = board[key]
        for (const { out, signal } of group.sinks) {
          if (signal.aborted) continue
          if (!previous) out.snapshot('board', board)
          else out.patch('board', 'board-patch', patch)
        }
      } catch (error) {
        delete group.latest
        delete group.fields
        if (!group.unavailable && !closed) {
          group.unavailable = true
          for (const { out, signal } of group.sinks) if (!signal.aborted) out.emit('unavailable', {})
        }
        if (!(error instanceof BoardError)) warn(error)
      } finally {
        group.publishing = false
        if (group.dirty) group.publish()
      }
    }
    return group
  }

  function open(out, { topic, peer, signal }) {
    if (!isOwner(peer) || signal.aborted || closed) return
    const id = topic === `${TOPIC}.counts` ? COUNTS : topic.startsWith(PROJECT_TOPIC) && topic.slice(PROJECT_TOPIC.length)
    if (!id) return
    if (id !== COUNTS) project(id)
    let shared = listeners.get(id)
    const sink = { out, signal }
    if (!shared) {
      shared = createFeed(id)
      listeners.set(id, shared)
      shared.sinks.add(sink)
      attachProvider(shared)
    } else {
      shared.sinks.add(sink)
    }
    if (shared.latest) out.snapshot(id === COUNTS ? 'counts' : 'board', shared.latest)
    else if (!shared.publishing) shared.publish()
    return () => {
      shared.sinks.delete(sink)
      if (!shared.sinks.size && listeners.get(id) === shared) {
        listeners.delete(id)
        releaseGroup(shared)
      }
    }
  }

  async function close() {
    closed = true
    clearTimeout(timer)
    for (const group of listeners.values()) releaseGroup(group)
    listeners.clear()
    await Promise.allSettled(serial.values())
  }
  return { call, fetch, open, providerChanged, startScheduler, processRepeats, close }
}

export function apply(ctx, config = {}) {
  let store, activeProvider, activeSessionRunner
  const root = config.stateDir ?? join(process.env.DSH_HOME ?? join(homedir(), '.dsh'), 'mek-board')
  const api = createBoardApi({
    registry: ctx.workspaceRegistry,
    getProvider: () => activeProvider,
    getSessionRunner: () => activeSessionRunner,
    storage: () => store ??= openBoardStore(root),
    warn: error => ctx.logger?.warn('mek-board: %s', error?.message),
  })
  ctx.effect(() => ctx.connection.fetch.register({ path: ROUTE, methods: ['POST'], requestBody: 'buffered', fetch: api.fetch }), 'MEK project board')
  ctx.inject(['mekEvents'], scope => {
    const events = scope.get('mekEvents')
    if (events.version === 1) scope.effect(() => events.registerFamily(TOPIC, (out, request) => {
      const { peer = exactRouteOwner } = request
      return api.open(out, { ...request, peer })
    }), 'MEK board updates')
  })
  ctx.inject(['mekBoardBot'], scope => {
    const bot = scope.get('mekBoardBot')
    scope.effect(() => {
      activeProvider = bot
      api.providerChanged()
      return () => {
        if (activeProvider === bot) {
          activeProvider = undefined
          api.providerChanged()
        }
      }
    }, 'MEK board Bot integration')
  })
  ctx.inject(['sessionController', 'sessions'], scope => {
    const runner = createSessionRunner(scope)
    scope.effect(() => {
      activeSessionRunner = runner
      api.providerChanged()
      return () => {
        if (activeSessionRunner === runner) {
          activeSessionRunner = undefined
          api.providerChanged()
        }
      }
    }, 'MEK board Session execution')
  })
  ctx.effect(() => {
    api.startScheduler()
    return async () => { await api.close(); store?.close() }
  }, 'MEK board persistence and repeat scheduling')
}
