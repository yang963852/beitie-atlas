import { describe, expect, it } from 'vitest';
import { compareDates, dateSortValue, formatDate, isValidYear } from '../src/domain/dates';
import type { HistoricalDate } from '../src/domain/types';

function date(overrides: Partial<HistoricalDate>): HistoricalDate {
  return {
    kind: 'single',
    startYear: null,
    startMonth: null,
    endYear: null,
    endMonth: null,
    eraLabel: null,
    original: null,
    certainty: 'documented',
    note: null,
    ...overrides,
  };
}

describe('historical date formatting', () => {
  it('prints a single year without inventing a day', () => {
    expect(formatDate(date({ startYear: 779, endYear: 779 }))).toBe('779');
  });

  it('prints a month and year when the source gives them', () => {
    expect(formatDate(date({ startYear: 1922, startMonth: 10, endYear: 1922, endMonth: 10 }))).toBe(
      'October 1922',
    );
  });

  it('prints a month range inside one year', () => {
    expect(
      formatDate(date({ kind: 'range', startYear: 1928, startMonth: 3, endYear: 1928, endMonth: 4 })),
    ).toBe('March–April 1928');
  });

  it('prints BCE years without a year zero', () => {
    expect(formatDate(date({ startYear: -44, endYear: -44 }))).toBe('44 BCE');
    expect(isValidYear(0)).toBe(false);
    expect(isValidYear(-44)).toBe(true);
  });

  it('keeps an era label visible instead of guessing a year', () => {
    expect(formatDate(date({ kind: 'era', eraLabel: '民国' }))).toBe(
      '民国 (era label; year not recorded)',
    );
  });

  it('states a lower bound instead of inferring the present', () => {
    expect(formatDate(date({ kind: 'range', startYear: 1949, endYear: null }))).toBe(
      'no earlier than 1949',
    );
    expect(
      formatDate(date({ kind: 'range', startYear: 1928, startMonth: 3, endYear: null })),
    ).toBe('no earlier than March 1928');
  });

  it('states an upper bound when only the end is recorded', () => {
    expect(formatDate(date({ kind: 'range', startYear: null, endYear: 800 }))).toBe(
      'no later than 800',
    );
    expect(
      formatDate(date({ kind: 'range', startYear: null, endYear: 1928, endMonth: 4 })),
    ).toBe('no later than April 1928');
  });

  it('does not turn an approximate single year into an open interval', () => {
    expect(formatDate(date({ kind: 'approximate', startYear: 1250, endYear: null }))).toBe('c. 1250');
    expect(formatDate(date({ kind: 'approximate', startYear: 1250, endYear: 1260 }))).toBe(
      'c. 1250–1260',
    );
    expect(
      formatDate(date({ kind: 'range', startYear: 1250, endYear: null, certainty: 'approximate' })),
    ).toBe('c. 1250 or later');
    expect(
      formatDate(date({ kind: 'range', startYear: null, endYear: 1928, endMonth: 4, certainty: 'approximate' })),
    ).toBe('c. April 1928 or earlier');
  });

  it('returns Unknown rather than a placeholder year', () => {
    expect(formatDate(date({ kind: 'unknown' }))).toBe('Unknown');
    expect(formatDate(date({ kind: 'range', startYear: null, endYear: null }))).toBe('Unknown');
  });

  it('marks approximate dates', () => {
    expect(formatDate(date({ kind: 'approximate', startYear: 1922, endYear: 1922 }))).toBe('c. 1922');
  });

  it('does not invent a month to order undated-within-year events', () => {
    const october = date({ startYear: 1922, startMonth: 10, endYear: 1922, endMonth: 10 });
    const fewDaysLater = date({ kind: 'approximate', startYear: 1922, endYear: 1922 });
    expect(compareDates(october, fewDaysLater)).toBe(0);
    expect(compareDates(fewDaysLater, october)).toBe(0);
    expect(compareDates(date({ startYear: 1928, endYear: 1928 }), october)).toBeGreaterThan(0);
  });

  it('orders by a recorded start without treating an upper bound as one', () => {
    const lower = date({ kind: 'range', startYear: 1949, endYear: null });
    const upper = date({ kind: 'range', startYear: null, endYear: 1948 });
    // The upper bound stays visible in the label, but it cannot place the
    // record in a chronology: it sorts with the undated records.
    expect(compareDates(upper, lower)).toBeGreaterThan(0);
    expect(compareDates(lower, upper)).toBeLessThan(0);
    expect(dateSortValue(lower)).toBe(1949);
    expect(dateSortValue(upper)).toBe(Number.POSITIVE_INFINITY);
    expect(formatDate(upper)).toBe('no later than 1948');
    expect(dateSortValue(date({ kind: 'unknown' }))).toBe(Number.POSITIVE_INFINITY);
  });
});

describe('Chinese date formatting', () => {
  it('keeps the year attached to the month', () => {
    expect(formatDate(date({ startYear: 779, endYear: 779 }), 'zh')).toBe('779年');
    expect(
      formatDate(date({ startYear: 1922, startMonth: 10, endYear: 1922, endMonth: 10 }), 'zh'),
    ).toBe('1922年10月');
  });

  it('prints a month range inside one year once', () => {
    expect(
      formatDate(
        date({ kind: 'range', startYear: 1928, startMonth: 3, endYear: 1928, endMonth: 4 }),
        'zh',
      ),
    ).toBe('1928年3—4月');
  });

  it('keeps the era label instead of guessing a year', () => {
    expect(formatDate(date({ kind: 'era', eraLabel: '民国' }), 'zh')).toBe(
      '民国（仅记年号，年份未记）',
    );
    expect(formatDate(date({ kind: 'unknown' }), 'zh')).toBe('年代不详');
  });

  it('marks an approximate date and states an open side', () => {
    expect(formatDate(date({ kind: 'approximate', startYear: 1922, endYear: 1922 }), 'zh')).toBe(
      '约1922年',
    );
    expect(formatDate(date({ kind: 'range', startYear: 1949, endYear: null }), 'zh')).toBe(
      '不早于1949年',
    );
    expect(
      formatDate(date({ kind: 'range', startYear: null, endYear: 1928, endMonth: 4 }), 'zh'),
    ).toBe('不晚于1928年4月');
    expect(formatDate(date({ kind: 'approximate', startYear: 1250, endYear: null }), 'zh')).toBe(
      '约1250年',
    );
    expect(
      formatDate(date({ kind: 'range', startYear: 1250, endYear: null, certainty: 'approximate' }), 'zh'),
    ).toBe('约1250年以后');
    expect(
      formatDate(date({ kind: 'range', startYear: null, endYear: 1928, endMonth: 4, certainty: 'approximate' }), 'zh'),
    ).toBe('约1928年4月以前');
  });

  it('prints BCE years without a year zero', () => {
    expect(formatDate(date({ startYear: -44, endYear: -44 }), 'zh')).toBe('前44年');
  });
});
