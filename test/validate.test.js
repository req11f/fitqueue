import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ValidationError } from '../src/errors.js';
import { normalizePhone, parseSessionInput } from '../src/validate.js';
import { NOW, sessionInput } from './helpers.js';

describe('normalizePhone', () => {
  it('should_strip_separators_when_phone_has_spaces_and_brackets', () => {
    // Arrange
    const raw = '+38 (067) 111-22-33';
    // Act
    const phone = normalizePhone(raw);
    // Assert
    assert.equal(phone, '+380671112233');
  });

  it('should_throw_when_phone_has_no_country_code', () => {
    assert.throws(() => normalizePhone('0671112233'), ValidationError);
  });

  it('should_throw_when_phone_is_not_a_string', () => {
    assert.throws(() => normalizePhone(undefined), ValidationError);
  });
});

describe('parseSessionInput', () => {
  it('should_trim_text_fields_when_input_is_valid', () => {
    const fields = parseSessionInput(sessionInput({ title: '  Пілатес  ' }), NOW);

    assert.equal(fields.title, 'Пілатес');
  });

  it('should_accept_boundaries_when_capacity_is_1_and_duration_is_180', () => {
    const fields = parseSessionInput(sessionInput({ capacity: 1, durationMin: 180 }), NOW);

    assert.deepEqual([fields.capacity, fields.durationMin], [1, 180]);
  });

  const invalid = [
    ['title_is_empty', { title: '   ' }],
    ['title_is_longer_than_60', { title: 'а'.repeat(61) }],
    ['date_is_broken', { startsAt: 'завтра' }],
    ['date_is_in_the_past', { startsAt: '2027-01-10T10:00:00Z' }],
    ['capacity_is_zero', { capacity: 0 }],
    ['capacity_is_41', { capacity: 41 }],
    ['capacity_is_fractional', { capacity: 2.5 }],
    ['capacity_is_a_string', { capacity: '12' }],
    ['duration_is_29', { durationMin: 29 }],
  ];
  for (const [name, overrides] of invalid) {
    it(`should_throw_when_${name}`, () => {
      assert.throws(() => parseSessionInput(sessionInput(overrides), NOW), ValidationError);
    });
  }
});
