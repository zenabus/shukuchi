import {
  differenceInCalendarDays,
  format,
  isToday,
  isTomorrow,
  isYesterday,
  parseISO,
} from 'date-fns';

/**
 * Returns current UTC ISO-8601 timestamp.
 */
export function nowUtcIso(): string {
  return new Date().toISOString();
}

/**
 * Formats a Date as a local calendar date string (YYYY-MM-DD).
 */
export function toLocalDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Parses a local YYYY-MM-DD date string into a local-midnight Date object
 * without UTC timezone shift.
 */
export function parseLocalDateString(dateStr: string): Date {
  const [y, m, d] = dateStr.slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d);
}

/**
 * Returns the device's IANA timezone identifier, falling back to UTC.
 */
export function getDeviceTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

/**
 * Formats an event's time or all-day label cleanly (never exposes raw ISO strings).
 * Example: "8:00 AM", "2:30 PM – 3:15 PM", or "All Day".
 */
export function formatEventTime(
  startAt: string | Date,
  isAllDay = false,
  endAt?: string | Date | null
): string {
  if (isAllDay) return 'All Day';
  const start = typeof startAt === 'string' ? parseISO(startAt) : startAt;
  if (Number.isNaN(start.getTime())) return 'Scheduled';

  const startFormatted = format(start, 'h:mm a');
  if (!endAt) return startFormatted;

  const end = typeof endAt === 'string' ? parseISO(endAt) : endAt;
  if (Number.isNaN(end.getTime())) return startFormatted;
  return `${startFormatted} – ${format(end, 'h:mm a')}`;
}

/**
 * Formats a full date + time display for Event Detail views.
 * Example: "Thu, Dec 17, 2026 · 8:00 AM" or "Thu, Dec 17, 2026 · All Day".
 */
export function formatEventDateTime(
  startAt: string | Date,
  isAllDay = false,
  endAt?: string | Date | null
): string {
  const dateObj =
    typeof startAt === 'string'
      ? startAt.length === 10
        ? parseLocalDateString(startAt)
        : parseISO(startAt)
      : startAt;

  if (Number.isNaN(dateObj.getTime())) return 'Scheduled';
  const datePart = format(dateObj, 'EEE, MMM d, yyyy');
  const timePart = formatEventTime(dateObj, isAllDay, endAt);
  return `${datePart} · ${timePart}`;
}

/**
 * Formats a YYYY-MM-DD local date into a human-friendly heading.
 * Example: "Today · Dec 17", "Tomorrow · Dec 18", "Fri, Dec 19".
 */
export function formatDateHeader(localDate: string): string {
  const date = parseLocalDateString(localDate);
  if (isToday(date)) return `Today · ${format(date, 'MMM d')}`;
  if (isTomorrow(date)) return `Tomorrow · ${format(date, 'MMM d')}`;
  if (isYesterday(date)) return `Yesterday · ${format(date, 'MMM d')}`;
  return format(date, 'EEE, MMM d');
}

/**
 * Returns a short relative due/overdue label for a YYYY-MM-DD calendar date.
 * Example: "Today", "Tomorrow", "In 3 days", "2 days overdue".
 */
export function formatRelativeDate(localDate: string): string {
  const target = parseLocalDateString(localDate);
  const now = new Date();
  const todayLocal = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = differenceInCalendarDays(target, todayLocal);

  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return '1 day overdue';
  if (diff < -1) return `${Math.abs(diff)} days overdue`;
  return `In ${diff} days`;
}

/**
 * Returns a contextual time-of-day greeting for the Home Daily Briefing.
 */
export function getTimeOfDayGreeting(now: Date = new Date()): string {
  const hour = now.getHours();
  if (hour < 12) return 'Good morning.';
  if (hour < 18) return 'Good afternoon.';
  return 'Good evening.';
}

/**
 * Computes days until the next occurrence of a birthday (YYYY-MM-DD)
 * and the upcoming age if a valid birth year is present.
 */
export function getNextBirthdayInfo(birthdayDate: string): {
  daysUntil: number;
  label: string;
  turningAge: number | null;
  formattedDate: string;
} {
  const parsed = parseLocalDateString(birthdayDate);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const birthYear = parsed.getFullYear();
  const month = parsed.getMonth();
  const day = parsed.getDate();

  let next = new Date(today.getFullYear(), month, day);
  if (next < today) {
    next = new Date(today.getFullYear() + 1, month, day);
  }

  const daysUntil = differenceInCalendarDays(next, today);
  const turningAge =
    birthYear > 1900 && birthYear <= today.getFullYear()
      ? next.getFullYear() - birthYear
      : null;

  let label = `In ${daysUntil} days`;
  if (daysUntil === 0) label = 'Today!';
  else if (daysUntil === 1) label = 'Tomorrow';

  return {
    daysUntil,
    label,
    turningAge,
    formattedDate: format(parsed, 'MMM d'),
  };
}
