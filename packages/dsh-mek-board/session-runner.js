import { createHash } from 'node:crypto'

const PROMPT_TIMEOUT = 30_000
const isId = value => typeof value === 'string' && value.length > 0
const rejected = message => Object.assign(new Error(message), { code: 'session/board-rejected' })

function digest(...parts) {
  return createHash('sha256').update(JSON.stringify(parts)).digest('hex')
}

function sessionIdFor(projectId, cardId, operationId) {
  const id = digest('board-session', projectId, cardId, operationId).slice(0, 32)
  return `session-${id.slice(0, 8)}-${id.slice(8, 12)}-${id.slice(12, 16)}-${id.slice(16, 20)}-${id.slice(20)}`
}

function startPrompt(card) {
  const sections = [`Project board task: ${card.title}`]
  if (card.instruction && card.instruction !== card.title) sections.push(card.instruction)
  if (card.criteria?.length) sections.push(`Acceptance criteria:\n${card.criteria.map(item => `- ${item}`).join('\n')}`)
  if (card.attachments?.length) sections.push(`Reference files or links:\n${card.attachments.map(item => `- ${item}`).join('\n')}`)
  return sections.join('\n\n')
}

/** Admit ordinary DSH prompts into a dedicated Session owned by a board card. */
export function createSessionRunner(ctx) {
  const registry = ctx.workspaceRegistry
  const controller = ctx.sessionController

  function workspaceFor({ projectId, card, operationId }) {
    if (![projectId, card?.id, operationId].every(isId)) throw rejected('Choose a project card before starting its Session.')
    const workspace = registry.get(projectId)
    if (!workspace) throw rejected('The selected DSH workspace is unavailable.')
    return workspace
  }

  function checkSession(workspace, sessionId, { attached = true, pending = false } = {}) {
    const invalid = message => pending ? new Error(message) : rejected(message)
    if (registry.archivedSessionIds?.includes(sessionId)) throw invalid('Restore the execution Session before continuing this card.')
    const owners = registry.list().filter(candidate => candidate.sessionIds.includes(sessionId))
    if (owners.some(candidate => candidate.id !== workspace.id) || (attached && !owners.length)) {
      throw invalid('The execution Session is outside this project.')
    }
  }

  async function openFresh(workspace, sessionId) {
    checkSession(workspace, sessionId, { attached: false })
    if (workspace.sessionIds.includes(sessionId)) return
    // A previous attempt may have created the reserved Session but failed to attach
    // it. Passing that ID back into create() could mint a second Session instead.
    const found = await controller.resolveAgent(sessionId)
    if (found.agent) {
      checkSession(workspace, sessionId, { attached: false })
      await workspace.attachSession(sessionId)
      return
    }
    if (found.error?.code !== 'session/not-found') throw found.error ?? new Error('The reserved Session could not be checked.')
    checkSession(workspace, sessionId, { attached: false })
    const created = await controller.create({ workspaceId: workspace.id, sessionId })
    if (created.sessionId !== sessionId) throw new Error('DSH did not create the reserved execution Session.')
  }

  async function send(workspace, sessionId, requestId, text) {
    checkSession(workspace, sessionId, { pending: true })
    const resolved = await controller.resolveAgent(sessionId)
    if (!resolved.agent) throw resolved.error ?? new Error('The execution Session could not be opened.')
    checkSession(workspace, sessionId, { pending: true })
    // The Session controller records this requestId in the queued message or
    // its claimed event. A retry after an uncertain reply keeps the same ID.
    const receipt = await controller.prompt({
      sessionId, requestId, mode: 'queue', content: [{ type: 'text', text }],
    }, AbortSignal.timeout(PROMPT_TIMEOUT))
    if (receipt?.accepted !== true) throw new Error('DSH did not confirm acceptance of the project task.')
    if (!await ctx.sessions.flush(resolved.agent.session)) throw new Error('DSH did not confirm persistence of the project task.')
  }

  return {
    async start(source) {
      const workspace = workspaceFor(source)
      const { projectId, card, operationId, rememberSession } = source
      if (!card.title?.trim() || typeof rememberSession !== 'function') throw rejected('A task title and a saved Session link are required.')
      const sessionId = sessionIdFor(projectId, card.id, operationId)
      if (card.executionSessionId && card.executionSessionId !== sessionId) throw rejected('This start request does not own the saved execution Session.')
      const isNew = !card.executionSessionId
      if (isNew) {
        await openFresh(workspace, sessionId)
        checkSession(workspace, sessionId)
        await rememberSession(sessionId)
        if (typeof controller.rename === 'function') {
          await controller.rename({ sessionId, title: card.title }).catch(() => {})
        }
      }
      await send(workspace, sessionId, digest(projectId, card.id, operationId, 'start'), startPrompt(card))
      return { sessionId }
    },

    async return(source) {
      const workspace = workspaceFor(source)
      const { projectId, card, operationId, feedback } = source
      const sessionId = card.executionSessionId
      if (!isId(sessionId) || typeof feedback !== 'string' || !feedback.trim()) {
        throw rejected('Provide feedback for the linked execution Session.')
      }
      const message = `Project board revision requested for ${card.title}:\n\n${feedback}\n\nContinue using the original task and its acceptance criteria.`
      await send(workspace, sessionId, digest(projectId, card.id, operationId, 'return'), message)
      return { sessionId }
    },
  }
}
