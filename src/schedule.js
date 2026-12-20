import { ClassSession } from './domain.js';
import { ValidationError } from './errors.js';

export class ScheduleService {
  #store;
  #clock;

  constructor(store, clock = () => new Date()) {
    this.#store = store;
    this.#clock = clock;
  }

  createSession(input) {
    const title = typeof input.title === 'string' ? input.title.trim() : '';
    const trainer = typeof input.trainer === 'string' ? input.trainer.trim() : '';
    if (!title || !trainer) {
      throw new ValidationError('Вкажіть назву заняття та тренера');
    }
    if (title.length > 60) {
      throw new ValidationError('Назва заняття задовга');
    }
    const startsAt = new Date(input.startsAt);
    if (Number.isNaN(startsAt.getTime())) {
      throw new ValidationError('Невірна дата початку');
    }
    if (startsAt <= this.#clock()) {
      throw new ValidationError('Заняття не можна створити в минулому');
    }
    const { capacity, durationMin } = input;
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 40) {
      throw new ValidationError('Місткість має бути цілим числом від 1 до 40');
    }
    if (!Number.isInteger(durationMin) || durationMin < 30 || durationMin > 180) {
      throw new ValidationError('Тривалість має бути цілим числом від 30 до 180 хвилин');
    }
    return this.#store.addSession(
      new ClassSession({
        title,
        trainer,
        startsAt,
        durationMin,
        capacity,
      }),
    );
  }

  listWeek(dateText) {
    const from = dateText ? new Date(dateText) : this.#clock();
    if (Number.isNaN(from.getTime())) {
      throw new ValidationError('Невірна дата');
    }
    const to = new Date(from.getTime() + 7 * 24 * 60 * 60 * 1000);
    return this.#store.listSessionsBetween(from, to).map((session) => ({
      ...session,
      free: session.capacity - this.#store.countByStatus(session.id, 'booked'),
      waiting: this.#store.countByStatus(session.id, 'waiting'),
    }));
  }
}
