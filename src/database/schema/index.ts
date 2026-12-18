import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';

const baseColumns = {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().default('local-default-user'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
  deletedAt: text('deleted_at'),
  syncStatus: text('sync_status').notNull().default('local_only'),
  version: integer('version').notNull().default(1),
};

export const categories = sqliteTable('categories', {
  ...baseColumns,
  name: text('name').notNull(),
  color: text('color').notNull(),
  icon: text('icon').notNull(),
  eventType: text('event_type').notNull(),
  isSystem: integer('is_system', { mode: 'boolean' }).notNull().default(false),
});

export const events = sqliteTable('events', {
  ...baseColumns,
  title: text('title').notNull(),
  description: text('description'),
  eventType: text('event_type').notNull(),
  categoryId: text('category_id').references(() => categories.id),
  isAllDay: integer('is_all_day', { mode: 'boolean' }).notNull().default(false),
  startAt: text('start_at').notNull(),
  endAt: text('end_at'),
  timezone: text('timezone').notNull().default('UTC'),
  location: text('location'),
  priority: text('priority').notNull().default('medium'),
});

export const recurrenceRules = sqliteTable('recurrence_rules', {
  ...baseColumns,
  eventId: text('event_id')
    .notNull()
    .references(() => events.id),
  frequency: text('frequency').notNull(), // once | daily | every_x_days | weekly | monthly | every_x_months | yearly | custom
  interval: integer('interval').notNull().default(1),
  daysOfWeek: text('days_of_week'), // JSON array e.g. [1,3,5]
  dayOfMonth: integer('day_of_month'),
  monthOfYear: integer('month_of_year'),
  ordinalWeek: integer('ordinal_week'), // e.g. -1 for last Friday
  endDate: text('end_date'),
  maxOccurrences: integer('max_occurrences'),
});

export const eventOccurrences = sqliteTable('event_occurrences', {
  ...baseColumns,
  eventId: text('event_id')
    .notNull()
    .references(() => events.id),
  occurrenceDate: text('occurrence_date').notNull(), // YYYY-MM-DD
  startAt: text('start_at').notNull(),
  endAt: text('end_at'),
  status: text('status').notNull().default('pending'), // pending | completed | skipped | cancelled
  isException: integer('is_exception', { mode: 'boolean' }).notNull().default(false),
  completedAt: text('completed_at'),
  notes: text('notes'),
});

export const reminders = sqliteTable('reminders', {
  ...baseColumns,
  eventId: text('event_id')
    .notNull()
    .references(() => events.id),
  offsetMinutes: integer('offset_minutes').notNull().default(0),
  channel: text('channel').notNull().default('local_push'),
  isEnabled: integer('is_enabled', { mode: 'boolean' }).notNull().default(true),
});

export const notificationLogs = sqliteTable('notification_logs', {
  ...baseColumns,
  occurrenceId: text('occurrence_id').references(() => eventOccurrences.id),
  reminderId: text('reminder_id').references(() => reminders.id),
  deviceNotificationId: text('device_notification_id'),
  scheduledFor: text('scheduled_for').notNull(),
  firedAt: text('fired_at'),
  actionTaken: text('action_taken'),
  status: text('status').notNull().default('scheduled'), // scheduled | fired | cancelled | snoozed
});

export const medications = sqliteTable('medications', {
  ...baseColumns,
  eventId: text('event_id')
    .notNull()
    .references(() => events.id),
  name: text('name').notNull(),
  dosage: text('dosage').notNull(),
  instructions: text('instructions'),
  refillThreshold: integer('refill_threshold'),
  remainingQuantity: integer('remaining_quantity'),
});

export const medicationLogs = sqliteTable('medication_logs', {
  ...baseColumns,
  medicationId: text('medication_id')
    .notNull()
    .references(() => medications.id),
  occurrenceId: text('occurrence_id').references(() => eventOccurrences.id),
  status: text('status').notNull(), // taken | skipped | missed
  loggedAt: text('logged_at').notNull(),
  notes: text('notes'),
});

export const payments = sqliteTable('payments', {
  ...baseColumns,
  eventId: text('event_id')
    .notNull()
    .references(() => events.id),
  amount: real('amount').notNull(),
  currency: text('currency').notNull().default('PHP'),
  payee: text('payee').notNull(),
  isAutoPay: integer('is_auto_pay', { mode: 'boolean' }).notNull().default(false),
});

export const paymentLogs = sqliteTable('payment_logs', {
  ...baseColumns,
  paymentId: text('payment_id')
    .notNull()
    .references(() => payments.id),
  occurrenceId: text('occurrence_id').references(() => eventOccurrences.id),
  amountPaid: real('amount_paid').notNull(),
  paidAt: text('paid_at').notNull(),
  status: text('status').notNull(), // paid | skipped | partial
  notes: text('notes'),
});

export const contacts = sqliteTable('contacts', {
  ...baseColumns,
  name: text('name').notNull(),
  relationship: text('relationship'),
  phone: text('phone'),
  email: text('email'),
  birthdayDate: text('birthday_date'), // YYYY-MM-DD
  notes: text('notes'),
});

export const eventContacts = sqliteTable('event_contacts', {
  ...baseColumns,
  eventId: text('event_id')
    .notNull()
    .references(() => events.id),
  contactId: text('contact_id')
    .notNull()
    .references(() => contacts.id),
  role: text('role'),
});

export const settings = sqliteTable('settings', {
  ...baseColumns,
  themePreference: text('theme_preference').notNull().default('dark'),
  timezone: text('timezone').notNull().default('UTC'),
  currency: text('currency').notNull().default('PHP'),
  notificationHorizonDays: integer('notification_horizon_days').notNull().default(14),
  dailyBriefingHour: integer('daily_briefing_hour').notNull().default(8),
  dailyBriefingMinute: integer('daily_briefing_minute').notNull().default(0),
});
