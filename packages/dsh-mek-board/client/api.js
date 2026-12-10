export async function request(endpoint, payload, signal) {
  const response = await fetch(new URL('api/mek/board', document.baseURI), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ endpoint, payload }),
    signal,
  })
  const result = await response.json().catch(() => null)
  if (response.ok && result?.ok === true) return result.value
  const error = new Error(result?.error?.message ?? `Project board request failed (HTTP ${response.status}).`)
  error.code = result?.error?.code
  throw error
}

export const boardTopic = id => `mek.board.p-${id}`

export function newestBoard(current, incoming, projectId) {
  if (incoming?.projectId !== projectId || !Array.isArray(incoming.cards)) return current
  if (current?.projectId !== projectId) return incoming
  if (incoming.revision < current.revision) return current
  if (incoming.revision === current.revision && incoming.generation === current.generation
    && incoming.snapshotOrder < current.snapshotOrder) return current
  return incoming
}

export function mergeBoardEvent(current, event, data, projectId) {
  if (event === 'board') return newestBoard(current, data, projectId)
  if (event !== 'board-patch' || current?.projectId !== projectId || data?.projectId !== projectId) return current
  return newestBoard(current, { ...current, ...data }, projectId)
}
