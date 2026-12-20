import { BookingStatus, ClassSession } from './domain.js';
import { LIMITS } from './rules.js';
import { parseSessionInput, requireDate } from './validate.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export class ScheduleService {
  #store;
  #clock;

  constructor(store, clock = () => new Date()) {
    this.#store = store;
    this.#clock = clock;
  }

  createSession(input) {
    const fields = parseSessionInput(input, this.#clock());
    return this.#store.addSession(new ClassSession(fields));
  }

  listWeek(dateText) {
    const from = dateText ? requireDate(dateText, 'Невірна дата') : this.#clock();
    const to = new Date(from.getTime() + LIMITS.scheduleDays * MS_PER_DAY);
    return this.#store
      .listSessionsBetween(from, to)
      .map((session) => this.#withOccupancy(session));
  }

  #withOccupancy(session) {
    const booked = this.#store.countByStatus(session.id, BookingStatus.BOOKED);
    const waiting = this.#store.countByStatus(session.id, BookingStatus.WAITING);
    return { ...session, free: session.capacity - booked, waiting };
  }
}
