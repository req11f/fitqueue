import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createContext } from './helpers.js';

describe('SqliteStore', () => {
  it('should_return_null_when_record_does_not_exist', () => {
    const { store } = createContext();

    assert.equal(store.getSession(99), null);
    assert.equal(store.getMember(99), null);
    assert.equal(store.getBooking(99), null);
    assert.equal(store.firstWaiting(99), null);
  });

  it('should_reject_second_member_with_same_phone', () => {
    const { store, addMember } = createContext();
    const first = addMember();

    assert.throws(() => store.addMember({ name: 'Інший', phone: first.phone }), /UNIQUE/);
  });
});
