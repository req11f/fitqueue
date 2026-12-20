import { DatabaseSync } from 'node:sqlite';
import { ClassSession } from './domain.js';

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    trainer TEXT NOT NULL,
    starts_at TEXT NOT NULL,
    duration_min INTEGER NOT NULL,
    capacity INTEGER NOT NULL
  );
`;

function toSession(row) {
  return new ClassSession({
    id: row.id,
    title: row.title,
    trainer: row.trainer,
    startsAt: row.starts_at,
    durationMin: row.duration_min,
    capacity: row.capacity,
  });
}

export class SqliteStore {
  #db;

  constructor(path = ':memory:') {
    this.#db = new DatabaseSync(path);
    this.#db.exec(SCHEMA);
  }

  addSession(session) {
    const result = this.#db
      .prepare(
        'INSERT INTO sessions (title, trainer, starts_at, duration_min, capacity) '
          + 'VALUES (?, ?, ?, ?, ?)',
      )
      .run(
        session.title,
        session.trainer,
        session.startsAt.toISOString(),
        session.durationMin,
        session.capacity,
      );
    return this.getSession(Number(result.lastInsertRowid));
  }

  getSession(id) {
    const row = this.#db.prepare('SELECT * FROM sessions WHERE id = ?').get(id);
    return row ? toSession(row) : null;
  }

  listSessionsBetween(from, to) {
    return this.#db
      .prepare('SELECT * FROM sessions WHERE starts_at >= ? AND starts_at < ? ORDER BY starts_at')
      .all(from.toISOString(), to.toISOString())
      .map(toSession);
  }

  close() {
    this.#db.close();
  }
}
