import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

export class BoardError extends Error {
  constructor(code, message) {
    super(message)
    this.code = code
  }
}

export function openBoardStore(directory) {
  mkdirSync(directory, { recursive: true, mode: 0o700 })
  const db = new DatabaseSync(join(directory, 'boards.sqlite'))
  const version = db.prepare('PRAGMA user_version').get().user_version
  if (version > 1) {
    db.close()
    throw new BoardError('unavailable', 'Update this plugin before opening boards saved by a newer version.')
  }
  db.exec(`
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS project_boards (
      project_id TEXT PRIMARY KEY,
      revision INTEGER NOT NULL,
      state TEXT NOT NULL
    );
    PRAGMA user_version = 1;
  `)
  const get = db.prepare('SELECT state FROM project_boards WHERE project_id = ?')
  const put = db.prepare(`
    INSERT INTO project_boards(project_id, revision, state)
    VALUES (?, ?, ?)
    ON CONFLICT(project_id) DO UPDATE SET revision = excluded.revision, state = excluded.state
    WHERE project_boards.revision = ?
  `)
  return {
    read(projectId) {
      const saved = get.get(projectId)
      return saved ? JSON.parse(saved.state) : { projectId, revision: 0, cards: [] }
    },
    save(board) {
      const before = board.revision
      const next = before + 1
      const changes = put.run(board.projectId, next, JSON.stringify({ ...board, revision: next }), before).changes
      if (changes !== 1) throw new BoardError('stale', 'This project board changed. Reload it and retry.')
      board.revision = next
    },
    close: () => db.close(),
  }
}
