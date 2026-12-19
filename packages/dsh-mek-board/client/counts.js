// Unarchived cards in the review and to-do columns. Search, "Needs me", and the
// other columns do not change this pair; callers must pass the whole project.
export function columnCounts(cards) {
  let review = 0
  let todo = 0
  if (!Array.isArray(cards)) return { review, todo }
  for (const card of cards) {
    if (!card || card.archivedAt) continue
    if (card.column === 'review') review += 1
    else if (card.column === 'todo') todo += 1
  }
  return { review, todo }
}

// Opening the picker refreshes project names by RPC while the counts stream
// delivers its baseline. Use the newer reading even when the RPC finishes last.
export function projectCounts(list, live) {
  if (!Array.isArray(live?.counts) || (live.generation === list.generation && live.snapshotOrder < list.snapshotOrder)) return list.projects
  const index = new Map(live.counts.map(item => [item.id, item]))
  return list.projects.map(project => {
    const value = index.get(project.id)
    return { ...project, review: value?.review ?? null, todo: value?.todo ?? null }
  })
}
