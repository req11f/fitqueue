import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ClassSession } from '../src/domain.js';

const session = (startsAt, durationMin = 60) =>
  new ClassSession({ title: 'Кросфіт', trainer: 'Тарас', startsAt, durationMin, capacity: 8 });

describe('ClassSession.overlaps', () => {
  it('should_return_true_when_intervals_intersect', () => {
    const first = session('2027-01-11T10:00:00Z');
    const second = session('2027-01-11T10:30:00Z');

    assert.equal(first.overlaps(second), true);
  });

  it('should_return_false_when_one_starts_exactly_as_other_ends', () => {
    const first = session('2027-01-11T10:00:00Z');
    const second = session('2027-01-11T11:00:00Z');

    assert.equal(first.overlaps(second), false);
    assert.equal(second.overlaps(first), false);
  });
});
