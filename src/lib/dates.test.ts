import { describe, expect, it } from 'vitest';
import {
  addDaysISO,
  formatDueDate,
  getDueStatus,
  parseLocalISODate,
  toLocalISODate,
} from './dates';

describe('dates utilities', () => {
  it('formats local dates without timezone drift', () => {
    const d = new Date(2026, 11, 22); // Dec 22, 2026
    expect(toLocalISODate(d)).toBe('2026-12-22');
    expect(addDaysISO(1, d)).toBe('2026-12-23');
    expect(addDaysISO(10, d)).toBe('2027-01-01');
  });

  it('rejects invalid calendar dates', () => {
    expect(parseLocalISODate('2026-02-30')).toBeNull();
    expect(parseLocalISODate('not-a-date')).toBeNull();
    expect(parseLocalISODate('2026-12-22')).not.toBeNull();
  });

  it('classifies due status relative to today', () => {
    const today = '2026-12-22';
    expect(getDueStatus(null, today)).toBeNull();
    expect(getDueStatus('2026-12-21', today)).toBe('overdue');
    expect(getDueStatus('2026-12-22', today)).toBe('today');
    expect(getDueStatus('2026-12-23', today)).toBe('tomorrow');
    expect(getDueStatus('2026-12-29', today)).toBe('upcoming');
  });

  it('formats friendly due date labels', () => {
    const today = '2026-12-22';
    expect(formatDueDate('2026-12-22', today)).toBe('Today');
    expect(formatDueDate('2026-12-23', today)).toBe('Tomorrow');
    expect(formatDueDate('2026-12-20', today)).toContain('Overdue');
  });
});
