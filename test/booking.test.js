import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { ConflictError, NotFoundError } from '../src/errors.js';
import { createContext, hoursFromNow } from './helpers.js';

let context;
beforeEach(() => {
  context = createContext();
});

const book = (session, member) => context.bookings.book(session.id, member.id);

describe('BookingService.book', () => {
  it('should_book_spot_when_session_has_free_places', () => {
    // Arrange
    const session = context.addSession();
    const member = context.addMember();
    // Act
    const result = book(session, member);
    // Assert
    assert.deepEqual(result, { id: 1, status: 'booked', position: null });
  });

  it('should_put_in_waiting_list_when_session_is_full', () => {
    const session = context.addSession({ capacity: 1 });
    book(session, context.addMember());

    const result = book(session, context.addMember());

    assert.equal(result.status, 'waiting');
    assert.equal(result.position, 1);
  });

  it('should_throw_when_waiting_list_has_five_people', () => {
    const session = context.addSession({ capacity: 1 });
    for (let index = 0; index < 6; index += 1) {
      book(session, context.addMember());
    }
    const extra = context.addMember();

    assert.throws(() => book(session, extra), /черга очікування заповнена/);
  });

  it('should_throw_when_member_books_same_session_twice', () => {
    const session = context.addSession();
    const member = context.addMember();
    book(session, member);

    assert.throws(() => book(session, member), /вже записані на це заняття/);
  });

  it('should_throw_when_member_already_has_three_upcoming_bookings', () => {
    const member = context.addMember();
    for (const hours of [10, 20, 30]) {
      book(context.addSession({ startsAt: hoursFromNow(hours) }), member);
    }
    const fourth = context.addSession({ startsAt: hoursFromNow(40) });

    assert.throws(() => book(fourth, member), /ліміт активних записів/);
  });

  it('should_not_count_finished_sessions_when_checking_the_limit', () => {
    const member = context.addMember();
    for (const hours of [10, 20, 30]) {
      book(context.addSession({ startsAt: hoursFromNow(hours) }), member);
    }
    const fourth = context.addSession({ startsAt: hoursFromNow(40) });
    context.time.now = new Date(hoursFromNow(12));

    assert.equal(book(fourth, member).status, 'booked');
  });

  it('should_throw_when_sessions_overlap_in_time', () => {
    const member = context.addMember();
    book(context.addSession({ startsAt: hoursFromNow(10) }), member);
    const parallel = context.addSession({ startsAt: hoursFromNow(10.5) });

    assert.throws(() => book(parallel, member), /інше заняття/);
  });

  it('should_allow_booking_exactly_30_minutes_before_start', () => {
    const session = context.addSession({ startsAt: hoursFromNow(1) });
    context.time.now = new Date(hoursFromNow(0.5));

    assert.equal(book(session, context.addMember()).status, 'booked');
  });

  it('should_throw_when_less_than_30_minutes_left', () => {
    const session = context.addSession({ startsAt: hoursFromNow(1) });
    const member = context.addMember();
    context.time.now = new Date(hoursFromNow(0.6));

    assert.throws(() => book(session, member), ConflictError);
  });

  it('should_throw_not_found_when_session_or_member_is_unknown', () => {
    const session = context.addSession();

    assert.throws(() => context.bookings.book(50, context.addMember().id), NotFoundError);
    assert.throws(() => context.bookings.book(session.id, 50), NotFoundError);
    assert.throws(() => context.bookings.book(session.id, undefined), NotFoundError);
  });
});

describe('BookingService.cancel', () => {
  it('should_promote_first_waiting_member_when_booked_spot_is_freed', () => {
    const session = context.addSession({ capacity: 1 });
    const owner = book(session, context.addMember());
    const second = book(session, context.addMember());
    const third = book(session, context.addMember());

    const result = context.bookings.cancel(owner.id);

    assert.equal(result.promoted, second.id);
    assert.equal(context.store.getBooking(second.id).status, 'booked');
    assert.equal(context.store.getBooking(third.id).status, 'waiting');
  });

  it('should_return_no_promotion_when_waiting_list_is_empty', () => {
    const owner = book(context.addSession(), context.addMember());

    assert.equal(context.bookings.cancel(owner.id).promoted, null);
  });

  it('should_allow_cancel_exactly_two_hours_before_start', () => {
    const owner = book(context.addSession({ startsAt: hoursFromNow(5) }), context.addMember());
    context.time.now = new Date(hoursFromNow(3));

    assert.equal(context.bookings.cancel(owner.id).status, 'cancelled');
  });

  it('should_throw_when_booked_spot_is_cancelled_too_late', () => {
    const owner = book(context.addSession({ startsAt: hoursFromNow(5) }), context.addMember());
    context.time.now = new Date(hoursFromNow(3.5));

    assert.throws(() => context.bookings.cancel(owner.id), /за 2 години/);
  });

  it('should_let_waiting_member_leave_the_queue_shortly_before_start', () => {
    const session = context.addSession({ startsAt: hoursFromNow(5), capacity: 1 });
    book(session, context.addMember());
    const waiting = book(session, context.addMember());
    context.time.now = new Date(hoursFromNow(4.5));

    assert.equal(context.bookings.cancel(waiting.id).promoted, null);
  });

  it('should_throw_when_waiting_booking_is_cancelled_after_start', () => {
    const session = context.addSession({ startsAt: hoursFromNow(5), capacity: 1 });
    book(session, context.addMember());
    const waiting = book(session, context.addMember());
    context.time.now = new Date(hoursFromNow(5));

    assert.throws(() => context.bookings.cancel(waiting.id), /вже почалося/);
  });

  it('should_throw_when_booking_is_already_cancelled_or_unknown', () => {
    const owner = book(context.addSession(), context.addMember());
    context.bookings.cancel(owner.id);

    assert.throws(() => context.bookings.cancel(owner.id), ConflictError);
    assert.throws(() => context.bookings.cancel(77), NotFoundError);
  });
});

describe('BookingService.cancel in the waiting list', () => {
  it('should_keep_others_waiting_when_someone_leaves_the_queue', () => {
    // Arrange
    const session = context.addSession({ capacity: 1 });
    book(session, context.addMember());
    const second = book(session, context.addMember());
    const third = book(session, context.addMember());
    // Act
    const result = context.bookings.cancel(second.id);
    // Assert
    assert.equal(result.promoted, null);
    assert.equal(context.store.getBooking(third.id).status, 'waiting');
  });
});
