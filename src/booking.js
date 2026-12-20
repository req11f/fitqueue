import { Booking } from './domain.js';
import { ConflictError, NotFoundError } from './errors.js';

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
        if ((session.startsAt.getTime() - now.getTime()) / 60000 >= 30) {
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
          if (future < 3) {
            for (const item of active) {
              if (item.session.startsAt < session.endsAt && session.startsAt < item.session.endsAt) {
                throw new ConflictError('У цей час ви вже записані на інше заняття');
              }
            }
            let status;
            if (this.#store.countByStatus(session.id, 'booked') < session.capacity) {
              status = 'booked';
            } else if (this.#store.countByStatus(session.id, 'waiting') < 5) {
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
            throw new ConflictError('Досягнуто ліміт активних записів (3)');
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
}
