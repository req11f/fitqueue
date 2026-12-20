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
    if (!input.title || !input.trainer) {
      throw new ValidationError('Вкажіть назву заняття та тренера');
    }
    if (input.title.length > 60) {
      throw new ValidationError('Назва заняття задовга');
    }
    const startsAt = new Date(input.startsAt);
    if (Number.isNaN(startsAt.getTime())) {
      throw new ValidationError('Невірна дата початку');
    }
    const capacity = Number(input.capacity);
    if (!(capacity >= 1 && capacity <= 40)) {
      throw new ValidationError('Місткість має бути від 1 до 40');
    }
    const durationMin = Number(input.durationMin);
    if (!(durationMin >= 30 && durationMin <= 180)) {
      throw new ValidationError('Тривалість має бути від 30 до 180 хвилин');
    }
    return this.#store.addSession(
      new ClassSession({
        title: input.title,
        trainer: input.trainer,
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
    return this.#store.listSessionsBetween(from, to);
  }
}
