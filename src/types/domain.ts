import type { EventType } from '@/constants/eventTypes';

export type SyncStatus = 'local_only' | 'pending' | 'synced' | 'conflict';
export type ThemePreference = 'dark' | 'light' | 'system';

export type OccurrenceStatus = 'pending' | 'completed' | 'skipped' | 'cancelled';
export type RecurrenceFrequency =
  | 'once'
  | 'daily'
  | 'every_x_days'
  | 'weekly'
  | 'monthly'
  | 'every_x_months'
  | 'yearly'
  | 'custom';

export type PriorityLevel = 'low' | 'medium' | 'high';
export type MedicationLogStatus = 'taken' | 'skipped' | 'missed';
export type PaymentStatus = 'pending' | 'paid' | 'overdue' | 'skipped';

export interface BaseEntity {
  id: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  syncStatus: SyncStatus;
  version: number;
}

export interface Category extends BaseEntity {
  name: string;
  color: string;
  icon: string;
  eventType: EventType;
  isSystem: boolean;
}

export interface EventRecord extends BaseEntity {
  title: string;
  description: string | null;
  eventType: EventType;
  categoryId: string | null;
  isAllDay: boolean;
  startAt: string; // UTC ISO-8601 or YYYY-MM-DD if isAllDay
  endAt: string | null;
  timezone: string;
  location: string | null;
  priority: PriorityLevel;
}

export interface EventOccurrence extends BaseEntity {
  eventId: string;
  occurrenceDate: string; // YYYY-MM-DD in local calendar
  startAt: string;
  endAt: string | null;
  status: OccurrenceStatus;
  isException: boolean;
  completedAt: string | null;
  notes: string | null;
}
