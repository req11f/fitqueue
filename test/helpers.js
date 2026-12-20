import { BookingService } from '../src/booking.js';
import { MemberService } from '../src/members.js';
import { ScheduleService } from '../src/schedule.js';
import { SqliteStore } from '../src/store.js';

export const NOW = new Date('2027-01-11T08:00:00Z');

export function hoursFromNow(hours) {
  return new Date(NOW.getTime() + hours * 3_600_000).toISOString();
}

export function sessionInput(overrides = {}) {
  return {
    title: 'Йога',
    trainer: 'Ірина Бойко',
    startsAt: hoursFromNow(10),
    durationMin: 60,
    capacity: 10,
    ...overrides,
  };
}

// Окрема база в памʼяті та керований годинник для кожного тесту.
export function createContext() {
  const time = { now: NOW };
  const clock = () => time.now;
  const store = new SqliteStore();
  const schedule = new ScheduleService(store, clock);
  const members = new MemberService(store);
  const bookings = new BookingService(store, clock);
  let phones = 0;
  const addMember = (name = 'Клієнт') => {
    phones += 1;
    return members.register({ name, phone: `+38067000${String(phones).padStart(4, '0')}` });
  };
  const addSession = (overrides) => schedule.createSession(sessionInput(overrides));
  return { time, store, schedule, members, bookings, addMember, addSession };
}
