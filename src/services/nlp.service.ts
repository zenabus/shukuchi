import type { EventType } from '@/constants/eventTypes';
import type { RecurrenceFrequency } from '@/types/domain';

export interface ParsedNaturalInput {
  title: string;
  eventType: EventType;
  frequency: RecurrenceFrequency;
  dayOfMonth?: number;
}

/**
 * Lightweight offline Natural Language Input parser for quick-add.
 * Example: "Pay internet bill every 15th" -> { title: "Pay internet bill", eventType: "payment", frequency: "monthly", dayOfMonth: 15 }
 */
export function parseNaturalInput(raw: string): ParsedNaturalInput {
  const text = raw.trim();
  const lower = text.toLowerCase();

  let eventType: EventType = 'personal';
  if (/\b(pay|bill|rent|subscription|invoice|loan)\b/.test(lower)) {
    eventType = 'payment';
  } else if (/\b(med|medicine|pill|dose|vitamin|tablet)\b/.test(lower)) {
    eventType = 'medicine';
  } else if (/\b(meet|meeting|call|sync|appointment)\b/.test(lower)) {
    eventType = 'meeting';
  } else if (/\b(birthday|bday|anniversary)\b/.test(lower)) {
    eventType = 'birthday';
  } else if (/\b(remind|todo|task)\b/.test(lower)) {
    eventType = 'reminder';
  }

  let frequency: RecurrenceFrequency = 'once';
  let dayOfMonth: number | undefined;

  const nthMatch = lower.match(/\bevery\s+(\d{1,2})(?:st|nd|rd|th)?\b/);
  if (nthMatch && nthMatch[1]) {
    frequency = 'monthly';
    dayOfMonth = Math.min(31, Math.max(1, parseInt(nthMatch[1], 10)));
  } else if (/\bevery\s+day|daily\b/.test(lower)) {
    frequency = 'daily';
  } else if (/\bevery\s+week|weekly\b/.test(lower)) {
    frequency = 'weekly';
  } else if (/\bevery\s+month|monthly\b/.test(lower)) {
    frequency = 'monthly';
  } else if (/\bevery\s+year|yearly|annually\b/.test(lower)) {
    frequency = 'yearly';
  }

  return {
    title: text || 'Untitled Event',
    eventType,
    frequency,
    dayOfMonth,
  };
}
