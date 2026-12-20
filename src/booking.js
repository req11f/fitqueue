import { Booking } from './domain.js';
import { ConflictError, NotFoundError } from './errors.js';
import { LIMITS } from './rules.js';

export class BookingService {
  #store;
  #clock;

  constructor(store, clock = () => new Date()) {
    this.#store = store;
    this.#clock = clock;
  }

  book(sessionId, memberId) {
    const session = this.#store.getSession(Number(sessionId));
    if (session) {
      const member = this.#store.getMember(Number(memberId));
      if (member) {
        const now = this.#clock();
        if ((session.startsAt.getTime() - now.getTime()) / 60000 >= LIMITS.bookingClosesMin) {
          const active = this.#store.activeBookingsOfMember(member.id);
          let future = 0;
          for (const item of active) {
            if (item.session.id === session.id) {
              throw new ConflictError('Ви вже записані на це заняття');
            }
            if (item.session.startsAt > now) {
              future++;
            }
          }
          if (future < LIMITS.activeBookingsMax) {
            for (const item of active) {
              if (item.session.startsAt < session.endsAt && session.startsAt < item.session.endsAt) {
                throw new ConflictError('У цей час ви вже записані на інше заняття');
              }
            }
            let status;
            if (this.#store.countByStatus(session.id, 'booked') < session.capacity) {
              status = 'booked';
            } else if (this.#store.countByStatus(session.id, 'waiting') < LIMITS.waitingListMax) {
              status = 'waiting';
            } else {
              throw new ConflictError('Місць немає, а черга очікування заповнена');
            }
            const booking = this.#store.addBooking(
              new Booking({ sessionId: session.id, memberId: member.id, status, createdAt: now }),
            );
            let position = null;
            if (status === 'waiting') {
              position = this.#store.countByStatus(session.id, 'waiting');
            }
            return { id: booking.id, status, position };
          } else {
            throw new ConflictError(`Досягнуто ліміт активних записів (${LIMITS.activeBookingsMax})`);
          }
        } else {
          throw new ConflictError('Запис на це заняття вже закрито');
        }
      } else {
        throw new NotFoundError('Клієнта не знайдено');
      }
    } else {
      throw new NotFoundError('Заняття не знайдено');
    }
  }

  cancel(bookingId) {
    const booking = this.#store.getBooking(Number(bookingId));
    if (booking) {
      if (booking.status !== 'cancelled') {
        const session = this.#store.getSession(booking.sessionId);
        const now = this.#clock();
        let promoted = null;
        if (booking.status === 'booked') {
          if ((session.startsAt.getTime() - now.getTime()) / 60000 >= LIMITS.cancelDeadlineMin) {
            this.#store.setBookingStatus(booking.id, 'cancelled');
            const next = this.#store.firstWaiting(session.id);
            if (next) {
              this.#store.setBookingStatus(next.id, 'booked');
              promoted = next.id;
            }
          } else {
            throw new ConflictError('Скасувати запис можна не пізніше ніж за 2 години');
          }
        } else {
          if (session.startsAt > now) {
            this.#store.setBookingStatus(booking.id, 'cancelled');
          } else {
            throw new ConflictError('Заняття вже почалося');
          }
        }
        return { id: booking.id, status: 'cancelled', promoted };
      } else {
        throw new ConflictError('Запис уже скасовано');
      }
    } else {
      throw new NotFoundError('Запис не знайдено');
    }
  }
}
