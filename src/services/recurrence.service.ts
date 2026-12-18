import {
  addDays,
  addMonths,
  addYears,
  endOfDay,
  endOfMonth,
  getDay,
  getDaysInMonth,
  isAfter,
  isBefore,
  parseISO,
  setDate,
} from 'date-fns';
import type { RecurrenceFrequency } from '@/types/domain';
import { parseLocalDateString, toLocalDateString } from '@/utils/date';

export interface RecurrenceRuleInput {
  frequency: RecurrenceFrequency;
  interval?: number;
  daysOfWeek?: number[]; // 0 (Sun) - 6 (Sat)
  dayOfMonth?: number; // 1 - 31
  ordinalWeek?: number; // e.g., -1 for last weekday of month
  endDate?: string | null; // YYYY-MM-DD or ISO
  maxOccurrences?: number | null;
}

/**
 * Generates occurrence dates (YYYY-MM-DD) for a recurrence rule within [rangeStart, rangeEnd].
 * Handles month-end clamping (e.g. 31st -> 30th/28th/29th), Feb 29 leap-year clamping,
 * and ordinal weekday rules (e.g. last Friday of the month).
 */
export function generateOccurrenceDates(
  startAtIso: string,
  rule: RecurrenceRuleInput,
  rangeStart: Date,
  rangeEnd: Date
): string[] {
  const start = parseISO(startAtIso);
  if (Number.isNaN(start.getTime())) return [];

  if (rule.frequency === 'once') {
    return [toLocalDateString(start)];
  }

  const interval = Math.max(1, rule.interval ?? 1);
  const maxCount = rule.maxOccurrences ?? 365;
  const inclusiveRangeEnd = endOfDay(rangeEnd);
  const hardEnd = rule.endDate
    ? rule.endDate.length === 10
      ? endOfDay(parseLocalDateString(rule.endDate))
      : parseISO(rule.endDate)
    : inclusiveRangeEnd;
  const effectiveEnd =
    !Number.isNaN(hardEnd.getTime()) && isBefore(hardEnd, inclusiveRangeEnd)
      ? hardEnd
      : inclusiveRangeEnd;

  const results: string[] = [];
  let cursor = new Date(start.getTime());
  let count = 0;

  while (!isAfter(cursor, effectiveEnd) && count < maxCount) {
    if (!isBefore(cursor, rangeStart)) {
      if (rule.frequency === 'weekly' && rule.daysOfWeek && rule.daysOfWeek.length > 0) {
        if (rule.daysOfWeek.includes(getDay(cursor))) {
          results.push(toLocalDateString(cursor));
          count++;
        }
      } else {
        results.push(toLocalDateString(cursor));
        count++;
      }
    }

    switch (rule.frequency) {
      case 'daily':
        cursor = addDays(cursor, 1);
        break;
      case 'every_x_days':
        cursor = addDays(cursor, interval);
        break;
      case 'weekly':
        cursor = addDays(cursor, rule.daysOfWeek && rule.daysOfWeek.length > 0 ? 1 : 7 * interval);
        break;
      case 'monthly':
      case 'every_x_months': {
        const step = rule.frequency === 'every_x_months' ? interval : 1;
        const nextMonth = addMonths(cursor, step);
        if (rule.ordinalWeek === -1 && rule.daysOfWeek && rule.daysOfWeek.length > 0) {
          cursor = getLastWeekdayOfMonth(nextMonth, rule.daysOfWeek[0] ?? getDay(start));
        } else {
          const targetDay = rule.dayOfMonth ?? start.getDate();
          const daysInTarget = getDaysInMonth(nextMonth);
          cursor = setDate(nextMonth, Math.min(targetDay, daysInTarget));
        }
        break;
      }
      case 'yearly': {
        const nextYear = addYears(cursor, interval);
        const targetDay = start.getDate();
        const daysInTarget = getDaysInMonth(nextYear);
        cursor = setDate(nextYear, Math.min(targetDay, daysInTarget));
        break;
      }
      case 'custom':
      default:
        cursor = addDays(cursor, interval);
        break;
    }
  }

  return results;
}

function getLastWeekdayOfMonth(monthDate: Date, targetWeekday: number): Date {
  let d = endOfMonth(monthDate);
  while (getDay(d) !== targetWeekday) {
    d = addDays(d, -1);
  }
  return d;
}
