import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { ValidationError } from '../src/errors.js';
import { createContext, hoursFromNow } from './helpers.js';

describe('ScheduleService', () => {
  let context;
  beforeEach(() => {
    context = createContext();
  });

  it('should_save_session_when_input_is_valid', () => {
    const created = context.addSession({ title: 'Стретчинг' });

    assert.equal(created.id, 1);
    assert.equal(context.store.getSession(1).title, 'Стретчинг');
  });

  it('should_throw_when_start_is_in_the_past', () => {
    assert.throws(() => context.addSession({ startsAt: hoursFromNow(-1) }), ValidationError);
  });

  it('should_list_only_next_seven_days_sorted_by_start', () => {
    context.addSession({ title: 'пізніше', startsAt: hoursFromNow(48) });
    context.addSession({ title: 'раніше', startsAt: hoursFromNow(5) });
    context.addSession({ title: 'за тиждень', startsAt: hoursFromNow(24 * 8) });

    const titles = context.schedule.listWeek().map((item) => item.title);

    assert.deepEqual(titles, ['раніше', 'пізніше']);
  });

  it('should_show_free_and_waiting_counts_when_session_has_bookings', () => {
    const session = context.addSession({ capacity: 1 });
    context.bookings.book(session.id, context.addMember().id);
    context.bookings.book(session.id, context.addMember().id);

    const [listed] = context.schedule.listWeek('2027-01-11');

    assert.deepEqual([listed.free, listed.waiting], [0, 1]);
  });

  it('should_throw_when_requested_date_is_broken', () => {
    assert.throws(() => context.schedule.listWeek('не дата'), ValidationError);
  });
});
