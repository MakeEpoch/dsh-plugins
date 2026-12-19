// In-memory only. Each plugin instance owns its drafts, no browser storage or
// event traffic. A changed result is never pre-filled with an earlier verdict.
export function createDrafts() {
  const values = new Map()
  return (projectId, mode, card, sessionId) => {
    const key = JSON.stringify([projectId, mode, card?.id, sessionId])
    const version = JSON.stringify([card?.revision, card?.botVersion])
    return {
      read() {
        const saved = values.get(key)
        return saved?.version === version ? saved.fields : undefined
      },
      changed() {
        return values.has(key) && values.get(key).version !== version
      },
      save(fields) {
        values.delete(key)
        values.set(key, { version, fields })
        if (values.size > 48) values.delete(values.keys().next().value)
      },
      clear() {
        if (values.get(key)?.version === version) values.delete(key)
      },
    }
  }
}
