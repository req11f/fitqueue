const MS_PER_MINUTE = 60_000;

export class ClassSession {
  constructor({ id = null, title, trainer, startsAt, durationMin, capacity }) {
    this.id = id;
    this.title = title;
    this.trainer = trainer;
    this.startsAt = new Date(startsAt);
    this.durationMin = durationMin;
    this.capacity = capacity;
  }

  get endsAt() {
    return new Date(this.startsAt.getTime() + this.durationMin * MS_PER_MINUTE);
  }

  minutesUntilStart(now) {
    return (this.startsAt.getTime() - now.getTime()) / MS_PER_MINUTE;
  }

  overlaps(other) {
    return this.startsAt < other.endsAt && other.startsAt < this.endsAt;
  }
}
