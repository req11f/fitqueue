import { DatabaseSync } from 'node:sqlite';
import { Booking, ClassSession, Member } from './domain.js';

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    trainer TEXT NOT NULL,
    starts_at TEXT NOT NULL,
    duration_min INTEGER NOT NULL,
    capacity INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT NOT NULL UNIQUE
  );
  CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL REFERENCES sessions (id),
    member_id INTEGER NOT NULL REFERENCES members (id),
    status TEXT NOT NULL,
    created_at TEXT NOT NULL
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

function toMember(row) {
  return new Member({ id: row.id, name: row.name, phone: row.phone });
}

function toBooking(row) {
  return new Booking({
    id: row.id,
    sessionId: row.session_id,
    memberId: row.member_id,
    status: row.status,
    createdAt: row.created_at,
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

  addMember(member) {
    const result = this.#db
      .prepare('INSERT INTO members (name, phone) VALUES (?, ?)')
      .run(member.name, member.phone);
    return this.getMember(Number(result.lastInsertRowid));
  }

  getMember(id) {
    const row = this.#db.prepare('SELECT * FROM members WHERE id = ?').get(id);
    return row ? toMember(row) : null;
  }

  findMemberByPhone(phone) {
    const row = this.#db.prepare('SELECT * FROM members WHERE phone = ?').get(phone);
    return row ? toMember(row) : null;
  }

  addBooking(booking) {
    const result = this.#db
      .prepare(
        'INSERT INTO bookings (session_id, member_id, status, created_at) VALUES (?, ?, ?, ?)',
      )
      .run(booking.sessionId, booking.memberId, booking.status, booking.createdAt.toISOString());
    return this.getBooking(Number(result.lastInsertRowid));
  }

  getBooking(id) {
    const row = this.#db.prepare('SELECT * FROM bookings WHERE id = ?').get(id);
    return row ? toBooking(row) : null;
  }

  setBookingStatus(id, status) {
    this.#db.prepare('UPDATE bookings SET status = ? WHERE id = ?').run(status, id);
  }

  activeBookingsOfMember(memberId) {
    return this.#db
      .prepare("SELECT * FROM bookings WHERE member_id = ? AND status != 'cancelled' ORDER BY id")
      .all(memberId)
      .map((row) => ({ booking: toBooking(row), session: this.getSession(row.session_id) }));
  }

  countByStatus(sessionId, status) {
    return this.#db
      .prepare('SELECT COUNT(*) AS total FROM bookings WHERE session_id = ? AND status = ?')
      .get(sessionId, status).total;
  }

  firstWaiting(sessionId) {
    const row = this.#db
      .prepare("SELECT * FROM bookings WHERE session_id = ? AND status = 'waiting' ORDER BY id")
      .get(sessionId);
    return row ? toBooking(row) : null;
  }

  close() {
    this.#db.close();
  }
}
