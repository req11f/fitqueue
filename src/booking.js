import { Booking, BookingStatus } from './domain.js';
import { ConflictError, NotFoundError } from './errors.js';
import { LIMITS } from './rules.js';

const { BOOKED, WAITING, CANCELLED } = BookingStatus;

export class BookingService {
  #store;
  #clock;

  constructor(store, clock = () => new Date()) {
    this.#store = store;
    this.#clock = clock;
  }

  book(sessionId, memberId) {
    const session = this.#requireSession(sessionId);
    const member = this.#requireMember(memberId);
    const now = this.#clock();
    this.#assertBookingOpen(session, now);
    this.#assertMemberCanBook(member, session, now);
    const status = this.#chooseStatus(session);
    const booking = this.#store.addBooking(
      new Booking({ sessionId: session.id, memberId: member.id, status, createdAt: now }),
    );
    const position = status === WAITING ? this.#store.countByStatus(session.id, WAITING) : null;
    return { id: booking.id, status, position };
  }

  cancel(bookingId) {
    const booking = this.#requireActiveBooking(bookingId);
    const session = this.#store.getSession(booking.sessionId);
    this.#assertCancellable(booking, session, this.#clock());
    this.#store.setBookingStatus(booking.id, CANCELLED);
    const promoted = booking.status === BOOKED ? this.#promoteNext(session) : null;
    return { id: booking.id, status: CANCELLED, promoted };
  }

  #requireSession(id) {
    const session = this.#store.getSession(Number(id));
    if (!session) {
      throw new NotFoundError('Заняття не знайдено');
    }
    return session;
  }

  #requireMember(id) {
    const member = this.#store.getMember(Number(id));
    if (!member) {
      throw new NotFoundError('Клієнта не знайдено');
    }
    return member;
  }

  #requireActiveBooking(id) {
    const booking = this.#store.getBooking(Number(id));
    if (!booking) {
      throw new NotFoundError('Запис не знайдено');
    }
    if (!booking.isActive) {
      throw new ConflictError('Запис уже скасовано');
    }
    return booking;
  }

  #assertBookingOpen(session, now) {
    if (session.minutesUntilStart(now) < LIMITS.bookingClosesMin) {
      throw new ConflictError('Запис на це заняття вже закрито');
    }
  }

  #assertMemberCanBook(member, session, now) {
    const taken = this.#store.activeBookingsOfMember(member.id).map((item) => item.session);
    if (taken.some((other) => other.id === session.id)) {
      throw new ConflictError('Ви вже записані на це заняття');
    }
    if (taken.filter((other) => other.startsAt > now).length >= LIMITS.activeBookingsMax) {
      throw new ConflictError(`Досягнуто ліміт активних записів (${LIMITS.activeBookingsMax})`);
    }
    if (taken.some((other) => other.overlaps(session))) {
      throw new ConflictError('У цей час ви вже записані на інше заняття');
    }
  }

  #chooseStatus(session) {
    if (this.#store.countByStatus(session.id, BOOKED) < session.capacity) {
      return BOOKED;
    }
    if (this.#store.countByStatus(session.id, WAITING) < LIMITS.waitingListMax) {
      return WAITING;
    }
    throw new ConflictError('Місць немає, а черга очікування заповнена');
  }

  #assertCancellable(booking, session, now) {
    if (booking.status === WAITING) {
      if (session.startsAt <= now) {
        throw new ConflictError('Заняття вже почалося');
      }
      return;
    }
    if (session.minutesUntilStart(now) < LIMITS.cancelDeadlineMin) {
      throw new ConflictError('Скасувати запис можна не пізніше ніж за 2 години');
    }
  }

  #promoteNext(session) {
    const next = this.#store.firstWaiting(session.id);
    if (!next) {
      return null;
    }
    this.#store.setBookingStatus(next.id, BOOKED);
    return next.id;
  }
}
