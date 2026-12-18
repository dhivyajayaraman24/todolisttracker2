import {
  addLocalDays,
  getTodayLocalDate,
  isValidLocalDate,
  parseLocalDate,
} from './localDay.js';

test('validates exact local calendar dates including leap years', () => {
  // run_id: 02bda42dcb974913bfd13a90ffbe96bb; task_id: TASK-002; AC-003.
  // Verifies YYYY-MM-DD validation uses real calendar bounds and leap-year rules.
  expect(isValidLocalDate('2024-02-29')).toBe(true);
  expect(isValidLocalDate('2026-02-29')).toBe(false);
  expect(isValidLocalDate('0000-12-31')).toBe(false);
  expect(isValidLocalDate('10000-01-01')).toBe(false);
  expect(isValidLocalDate('2026-13-01')).toBe(false);
  expect(isValidLocalDate('2026-12-00')).toBe(false);
  expect(isValidLocalDate('2026-2-03')).toBe(false);
  expect(isValidLocalDate(null)).toBe(false);
});

test('parses and offsets local calendar days through local getters', () => {
  // run_id: 02bda42dcb974913bfd13a90ffbe96bb; task_id: TASK-002; AC-003.
  // Verifies local date parsing, today derivation, and local-day offsets.
  expect(parseLocalDate('2026-12-18')).toEqual({
    ok: true,
    parts: {
      year: 2026,
      month: 12,
      day: 18,
    },
  });
  expect(parseLocalDate('bad-date')).toMatchObject({
    ok: false,
    error: { code: 'invalid-date' },
  });
  expect(getTodayLocalDate(new Date(2026, 11, 18, 23, 59))).toBe('2026-12-18');
  expect(addLocalDays('2026-03-01', -1)).toEqual({
    ok: true,
    date: '2026-02-28',
  });
  expect(addLocalDays('bad-date', 1)).toMatchObject({
    ok: false,
    error: { code: 'invalid-date' },
  });
  expect(addLocalDays('2026-12-18', 1.5)).toMatchObject({
    ok: false,
    error: { code: 'invalid-offset' },
  });
  expect(addLocalDays('9999-12-31', 1)).toMatchObject({
    ok: false,
    error: { code: 'date-out-of-range' },
  });
});
