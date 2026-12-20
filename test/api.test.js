import assert from 'node:assert/strict';
import { after, before, describe, it, mock } from 'node:test';
import { createApp } from '../src/app.js';
import { createContext, sessionInput } from './helpers.js';

describe('HTTP API', () => {
  const context = createContext();
  const app = createApp(context);
  let base;

  before(async () => {
    await new Promise((resolve) => app.listen(0, resolve));
    base = `http://localhost:${app.address().port}`;
  });

  after(() => app.close());

  const call = async (method, path, body) => {
    const response = await fetch(base + path, {
      method,
      body: typeof body === 'string' ? body : body && JSON.stringify(body),
    });
    return { status: response.status, body: await response.json() };
  };

  it('should_go_through_booking_and_cancel_scenario', async () => {
    const session = await call('POST', '/api/sessions', sessionInput({ capacity: 1 }));
    const first = await call('POST', '/api/members', { name: 'Олег', phone: '+380671110001' });
    const second = await call('POST', '/api/members', { name: 'Марта', phone: '+380671110002' });
    const path = `/api/sessions/${session.body.id}/bookings`;

    const booked = await call('POST', path, { memberId: first.body.id });
    const waiting = await call('POST', path, { memberId: second.body.id });
    const cancelled = await call('DELETE', `/api/bookings/${booked.body.id}`);
    const list = await call('GET', '/api/sessions?date=2027-01-11');

    assert.deepEqual([booked.status, waiting.body.status], [201, 'waiting']);
    assert.equal(cancelled.body.promoted, waiting.body.id);
    assert.equal(list.body[0].free, 0);
  });

  it('should_answer_409_when_phone_is_already_registered', async () => {
    const member = { name: 'Ніна', phone: '+380671110003' };
    await call('POST', '/api/members', member);

    const repeat = await call('POST', '/api/members', member);

    assert.equal(repeat.status, 409);
    assert.equal(repeat.body.error, 'conflict');
  });

  const rejected = [
    ['body_is_not_json', '{oops'],
    ['body_is_null', 'null'],
    ['body_is_too_large', `"${'x'.repeat(11_000)}"`],
    ['name_is_too_short', { name: 'Я', phone: '+380671110004' }],
  ];
  for (const [name, body] of rejected) {
    it(`should_answer_400_when_${name}`, async () => {
      const response = await call('POST', '/api/members', body);

      assert.equal(response.status, 400);
      assert.equal(response.body.error, 'validation');
    });
  }

  it('should_answer_404_when_address_is_unknown', async () => {
    const response = await call('GET', '/api/nothing');

    assert.equal(response.status, 404);
  });

  it('should_hide_details_when_unexpected_error_happens', async () => {
    const log = mock.method(console, 'error', () => {});
    const broken = mock.method(context.schedule, 'listWeek', () => {
      throw new Error('секретні подробиці');
    });

    const response = await call('GET', '/api/sessions');

    broken.mock.restore();
    log.mock.restore();
    assert.equal(response.status, 500);
    assert.doesNotMatch(response.body.message, /секретні/);
  });
});
