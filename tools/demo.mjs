// Демонстраційний сценарій: піднімає сервіс у памʼяті та проходить запис, чергу й скасування.
import { createApp } from '../src/app.js';
import { BookingService } from '../src/booking.js';
import { MemberService } from '../src/members.js';
import { ScheduleService } from '../src/schedule.js';
import { SqliteStore } from '../src/store.js';

const store = new SqliteStore();
const clock = () => new Date('2027-01-11T08:00:00Z');
const app = createApp({
  schedule: new ScheduleService(store, clock),
  members: new MemberService(store),
  bookings: new BookingService(store, clock),
});

await new Promise((resolve) => app.listen(0, resolve));
const base = `http://localhost:${app.address().port}`;

async function call(method, path, body) {
  const response = await fetch(base + path, { method, body: body && JSON.stringify(body) });
  const text = await response.text();
  process.stdout.write(`${method} ${path} -> ${response.status}\n  ${text}\n`);
}

await call('POST', '/api/sessions', {
  title: 'Функціональне тренування',
  trainer: 'Ірина Бойко',
  startsAt: '2027-01-11T16:00:00Z',
  durationMin: 60,
  capacity: 1,
});
await call('POST', '/api/members', { name: 'Олег', phone: '+380671112233' });
await call('POST', '/api/members', { name: 'Марта', phone: '+380931234567' });
await call('POST', '/api/sessions/1/bookings', { memberId: 1 });
await call('POST', '/api/sessions/1/bookings', { memberId: 2 });
await call('POST', '/api/sessions/1/bookings', { memberId: 2 });
await call('DELETE', '/api/bookings/1');
await call('GET', '/api/sessions?date=2027-01-11');

app.close();
store.close();
