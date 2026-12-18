const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const padDatePart = (value) => String(value).padStart(2, '0');

const formatLocalParts = (year, month, day) => (
  `${String(year).padStart(4, '0')}-${padDatePart(month)}-${padDatePart(day)}`
);

const isLeapYear = (year) => (
  year % 400 === 0 || (year % 4 === 0 && year % 100 !== 0)
);

const daysInMonth = (year, month) => {
  const monthLengths = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

  return monthLengths[month - 1] ?? 0;
};

export function isValidLocalDate(value) {
  if (typeof value !== 'string') {
    return false;
  }

  const match = DATE_PATTERN.exec(value);
  if (match === null) {
    return false;
  }

  const [, yearPart, monthPart, dayPart] = match;
  const year = Number(yearPart);
  const month = Number(monthPart);
  const day = Number(dayPart);

  if (year < 1 || year > 9999 || month < 1 || month > 12) {
    return false;
  }

  return day >= 1 && day <= daysInMonth(year, month);
}

export function parseLocalDate(value) {
  if (!isValidLocalDate(value)) {
    return {
      ok: false,
      error: {
        code: 'invalid-date',
        message: 'Expected a real local calendar date in YYYY-MM-DD format.',
      },
    };
  }

  const [, yearPart, monthPart, dayPart] = DATE_PATTERN.exec(value);

  return {
    ok: true,
    parts: {
      year: Number(yearPart),
      month: Number(monthPart),
      day: Number(dayPart),
    },
  };
}

export function getTodayLocalDate(now = new Date()) {
  return formatLocalParts(
    now.getFullYear(),
    now.getMonth() + 1,
    now.getDate(),
  );
}

export function addLocalDays(localDate, dayOffset) {
  const parsedDate = parseLocalDate(localDate);
  if (!parsedDate.ok) {
    return parsedDate;
  }

  if (!Number.isInteger(dayOffset)) {
    return {
      ok: false,
      error: {
        code: 'invalid-offset',
        message: 'Expected a whole-number local calendar day offset.',
      },
    };
  }

  const { year, month, day } = parsedDate.parts;
  const localNoon = new Date(0);
  localNoon.setFullYear(year, month - 1, day);
  localNoon.setHours(12, 0, 0, 0);
  localNoon.setDate(localNoon.getDate() + dayOffset);

  const nextDate = formatLocalParts(
    localNoon.getFullYear(),
    localNoon.getMonth() + 1,
    localNoon.getDate(),
  );

  if (!isValidLocalDate(nextDate)) {
    return {
      ok: false,
      error: {
        code: 'date-out-of-range',
        message: 'The resulting local calendar date is outside year 0001-9999.',
      },
    };
  }

  return {
    ok: true,
    date: nextDate,
  };
}
