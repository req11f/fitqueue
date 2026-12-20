import { ValidationError } from './errors.js';
import { LIMITS } from './rules.js';

const PHONE_PATTERN = /^\+380\d{9}$/;

export function cleanText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export function requireDate(value, message) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new ValidationError(message);
  }
  return date;
}

export function requireInteger(value, min, max, message) {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new ValidationError(message);
  }
  return value;
}

export function normalizePhone(value) {
  const phone = cleanText(value).replace(/[\s()-]/g, '');
  if (!PHONE_PATTERN.test(phone)) {
    throw new ValidationError('Телефон має бути у форматі +380XXXXXXXXX');
  }
  return phone;
}

export function parseSessionInput(input, now) {
  const title = cleanText(input.title);
  const trainer = cleanText(input.trainer);
  if (!title || !trainer) {
    throw new ValidationError('Вкажіть назву заняття та тренера');
  }
  if (title.length > LIMITS.titleMax) {
    throw new ValidationError('Назва заняття задовга');
  }
  const startsAt = requireDate(input.startsAt, 'Невірна дата початку');
  if (startsAt <= now) {
    throw new ValidationError('Заняття не можна створити в минулому');
  }
  const { capacityMin, capacityMax, durationMin: shortest, durationMax } = LIMITS;
  const capacity = requireInteger(
    input.capacity,
    capacityMin,
    capacityMax,
    `Місткість має бути цілим числом від ${capacityMin} до ${capacityMax}`,
  );
  const durationMin = requireInteger(
    input.durationMin,
    shortest,
    durationMax,
    `Тривалість має бути цілим числом від ${shortest} до ${durationMax} хвилин`,
  );
  return { title, trainer, startsAt, capacity, durationMin };
}
