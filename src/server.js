import { mkdirSync } from 'node:fs';
import { createApp } from './app.js';
import { BookingService } from './booking.js';
import { MemberService } from './members.js';
import { ScheduleService } from './schedule.js';
import { SqliteStore } from './store.js';

const port = Number(process.env.PORT) || 3000;

mkdirSync('data', { recursive: true });
const store = new SqliteStore('data/fitqueue.db');
const app = createApp({
  schedule: new ScheduleService(store),
  members: new MemberService(store),
  bookings: new BookingService(store),
});

app.listen(port, () => {
  console.log(`FitQueue слухає http://localhost:${port}`);
});
