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
    const id = this.#insert(
      'INSERT INTO sessions (title, trainer, starts_at, duration_min, capacity) '
        + 'VALUES (?, ?, ?, ?, ?)',
      session.title,
      session.trainer,
      session.startsAt.toISOString(),
      session.durationMin,
      session.capacity,
    );
    return this.getSession(id);
  }

  getSession(id) {
    return this.#findOne(toSession, 'SELECT * FROM sessions WHERE id = ?', id);
  }

  listSessionsBetween(from, to) {
    return this.#db
      .prepare('SELECT * FROM sessions WHERE starts_at >= ? AND starts_at < ? ORDER BY starts_at')
      .all(from.toISOString(), to.toISOString())
      .map(toSession);
  }

  addMember(member) {
    const id = this.#insert(
      'INSERT INTO members (name, phone) VALUES (?, ?)',
      member.name,
      member.phone,
    );
    return this.getMember(id);
  }

  getMember(id) {
    return this.#findOne(toMember, 'SELECT * FROM members WHERE id = ?', id);
  }

  findMemberByPhone(phone) {
    return this.#findOne(toMember, 'SELECT * FROM members WHERE phone = ?', phone);
  }

  addBooking(booking) {
    const id = this.#insert(
      'INSERT INTO bookings (session_id, member_id, status, created_at) VALUES (?, ?, ?, ?)',
      booking.sessionId,
      booking.memberId,
      booking.status,
      booking.createdAt.toISOString(),
    );
    return this.getBooking(id);
  }

  getBooking(id) {
    return this.#findOne(toBooking, 'SELECT * FROM bookings WHERE id = ?', id);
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
    return this.#findOne(
      toBooking,
      "SELECT * FROM bookings WHERE session_id = ? AND status = 'waiting' ORDER BY id",
      sessionId,
    );
  }

  close() {
    this.#db.close();
  }

  #findOne(map, sql, ...params) {
    const row = this.#db.prepare(sql).get(...params);
    return row ? map(row) : null;
  }

  #insert(sql, ...params) {
    return Number(this.#db.prepare(sql).run(...params).lastInsertRowid);
  }
}
