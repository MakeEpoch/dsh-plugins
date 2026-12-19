import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { columnCounts } from './client/counts.js'

export class BoardError extends Error {
  constructor(code, message) {
    super(message)
    this.code = code
  }
}

export function openBoardStore(directory) {
  mkdirSync(directory, { recursive: true, mode: 0o700 })
  const db = new DatabaseSync(join(directory, 'boards.sqlite'))
  db.exec('PRAGMA busy_timeout = 5000')
  try {
    db.exec('BEGIN IMMEDIATE')
    const version = db.prepare('PRAGMA user_version').get().user_version
    if (version > 2) throw new BoardError('unavailable', 'Update this plugin before opening boards saved by a newer version.')
    if (version === 0) db.exec(`
      CREATE TABLE project_boards (project_id TEXT PRIMARY KEY, revision INTEGER NOT NULL, state TEXT NOT NULL);
    `)
    if (version < 2) db.exec(`
      ALTER TABLE project_boards ADD COLUMN next_due INTEGER;
      ALTER TABLE project_boards ADD COLUMN watch_bot INTEGER NOT NULL DEFAULT 0;
      CREATE INDEX board_due ON project_boards(next_due) WHERE next_due IS NOT NULL;
      CREATE INDEX board_watch_bot ON project_boards(watch_bot) WHERE watch_bot = 1;
      PRAGMA user_version = 2;
    `)
    db.exec('COMMIT')
  } catch (error) {
    if (db.isTransaction) db.exec('ROLLBACK')
    db.close()
    throw error
  }
  const nextDue = db.prepare('SELECT MIN(next_due) AS due FROM project_boards WHERE next_due IS NOT NULL')
  const due = db.prepare('SELECT project_id FROM project_boards WHERE next_due <= ?')
  const watched = db.prepare('SELECT project_id FROM project_boards WHERE watch_bot = 1')
  const get = db.prepare('SELECT state FROM project_boards WHERE project_id = ?')
  const allStates = db.prepare('SELECT project_id, state FROM project_boards')
  const put = db.prepare(`
    INSERT INTO project_boards(project_id, revision, state, next_due, watch_bot)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(project_id) DO UPDATE SET revision = excluded.revision, state = excluded.state,
      next_due = excluded.next_due, watch_bot = excluded.watch_bot
    WHERE project_boards.revision = ?
  `)
  return {
    nextDue: () => nextDue.get().due,
    dueProjects: now => due.all(now).map(row => row.project_id),
    watchedProjects: () => watched.all().map(row => row.project_id),
    read(projectId) {
      const saved = get.get(projectId)
      return saved ? JSON.parse(saved.state) : { projectId, revision: 0, cards: [] }
    },
    // One read for every saved board. Projects with no row are absent; a row that
    // cannot be parsed stays unknown instead of being reported as 0/0.
    counts() {
      const result = new Map()
      for (const row of allStates.all()) {
        try {
          const cards = JSON.parse(row.state)?.cards
          const covered = new Set()
          if (Array.isArray(cards)) {
            // A dispatched card stays in "doing" on disk while its Bot may
            // already be waiting for review. In that case use its live placement.
            for (const card of cards) if (card?.bot?.id && (card.column !== 'doing' || card.archivedAt || card.operation)) covered.add(card.bot.id)
          }
          result.set(row.project_id, { ...columnCounts(cards), covered })
        } catch {
          result.set(row.project_id, { review: null, todo: null })
        }
      }
      return result
    },
    save(board) {
      const before = board.revision
      const next = before + 1
      let earliest = null
      let watchBot = false
      for (const card of board.cards) {
        if (card.archivedAt || !card.repeat) continue
        const dueAt = card.autoStartPending ? card.createdAt : card.nextRepeatAt
        if (dueAt != null && (earliest === null || dueAt < earliest)) earliest = dueAt
        if (card.bot?.id && card.column !== 'done') watchBot = true
      }
      const changes = put.run(board.projectId, next, JSON.stringify({ ...board, revision: next }), earliest, Number(watchBot), before).changes
      if (changes !== 1) throw new BoardError('stale', 'This project board changed. Reload it and retry.')
      board.revision = next
    },
    close: () => db.close(),
  }
}
