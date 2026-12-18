import { db, expoDb } from '@/database/database';
import {
  categories,
  events,
  recurrenceRules,
  eventOccurrences,
  reminders,
  notificationLogs,
  medications,
  medicationLogs,
  payments,
  paymentLogs,
  contacts,
  eventContacts,
  settings,
} from '@/database/schema';
import { notificationService } from '@/services/notification.service';
import type { ThemePreference } from '@/types/domain';

export const BACKUP_TABLE_KEYS = [
  'categories',
  'settings',
  'contacts',
  'events',
  'recurrence_rules',
  'event_occurrences',
  'reminders',
  'medications',
  'medication_logs',
  'payments',
  'payment_logs',
  'event_contacts',
  'notification_logs',
] as const;

export type BackupTableKey = (typeof BACKUP_TABLE_KEYS)[number];

export interface ShukuchiBackupPayload {
  schemaVersion: 1;
  exportedAt: string;
  tables: Record<BackupTableKey, Record<string, unknown>[]>;
}

export type BackupValidationResult =
  | {
      ok: true;
      payload: ShukuchiBackupPayload;
      totalRecords: number;
      counts: Record<BackupTableKey, number>;
    }
  | {
      ok: false;
      error: string;
    };

export interface BackupImportResult {
  restoredRecords: number;
  exportedAt: string;
  themePreference: ThemePreference | null;
}

function asBool(val: unknown, fallback = false): boolean {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val !== 0;
  return fallback;
}

function asNullableString(val: unknown): string | null {
  return typeof val === 'string' ? val : null;
}

function asNullableNumber(val: unknown): number | null {
  return typeof val === 'number' && Number.isFinite(val) ? val : null;
}

function asString(val: unknown, fallback = ''): string {
  return typeof val === 'string' ? val : fallback;
}

function asNumber(val: unknown, fallback = 0): number {
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback;
}

function normalizeBase(row: Record<string, unknown>) {
  return {
    id: asString(row.id),
    userId: asString(row.userId, 'local-default-user'),
    createdAt: asString(row.createdAt, new Date().toISOString()),
    updatedAt: asString(row.updatedAt, new Date().toISOString()),
    deletedAt: asNullableString(row.deletedAt),
    syncStatus: asString(row.syncStatus, 'local_only'),
    version: asNumber(row.version, 1),
  };
}

export const backupService = {
  /**
   * Exports all 13 local SQLite tables as a structured JSON payload for offline backup.
   */
  async exportJson(): Promise<ShukuchiBackupPayload> {
    const [
      cats,
      evs,
      rules,
      occs,
      rems,
      notifLogs,
      meds,
      medLogs,
      pays,
      payLogs,
      conts,
      evConts,
      sets,
    ] = await Promise.all([
      db.select().from(categories),
      db.select().from(events),
      db.select().from(recurrenceRules),
      db.select().from(eventOccurrences),
      db.select().from(reminders),
      db.select().from(notificationLogs),
      db.select().from(medications),
      db.select().from(medicationLogs),
      db.select().from(payments),
      db.select().from(paymentLogs),
      db.select().from(contacts),
      db.select().from(eventContacts),
      db.select().from(settings),
    ]);

    return {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      tables: {
        categories: cats as Record<string, unknown>[],
        settings: sets as Record<string, unknown>[],
        contacts: conts as Record<string, unknown>[],
        events: evs as Record<string, unknown>[],
        recurrence_rules: rules as Record<string, unknown>[],
        event_occurrences: occs as Record<string, unknown>[],
        reminders: rems as Record<string, unknown>[],
        medications: meds as Record<string, unknown>[],
        medication_logs: medLogs as Record<string, unknown>[],
        payments: pays as Record<string, unknown>[],
        payment_logs: payLogs as Record<string, unknown>[],
        event_contacts: evConts as Record<string, unknown>[],
        notification_logs: notifLogs as Record<string, unknown>[],
      },
    };
  },

  /**
   * Validates raw JSON text or object before attempting any database restore.
   */
  validateBackup(raw: string | unknown): BackupValidationResult {
    let parsed: unknown = raw;
    if (typeof raw === 'string') {
      const trimmed = raw.trim();
      if (!trimmed) {
        return { ok: false, error: 'Paste a Shukuchi JSON backup first.' };
      }
      try {
        parsed = JSON.parse(trimmed);
      } catch {
        return { ok: false, error: 'Invalid JSON syntax. Check that the full backup was copied.' };
      }
    }

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'Backup must be a JSON object.' };
    }

    const obj = parsed as Record<string, unknown>;
    if (obj.schemaVersion !== 1) {
      return {
        ok: false,
        error: `Unsupported backup schemaVersion (${String(obj.schemaVersion)}). Expected version 1.`,
      };
    }

    if (!obj.tables || typeof obj.tables !== 'object' || Array.isArray(obj.tables)) {
      return { ok: false, error: 'Backup is missing the "tables" object.' };
    }

    const rawTables = obj.tables as Record<string, unknown>;
    let recognizedCount = 0;
    const normalizedTables = {} as Record<BackupTableKey, Record<string, unknown>[]>;
    const counts = {} as Record<BackupTableKey, number>;
    let totalRecords = 0;

    for (const key of BACKUP_TABLE_KEYS) {
      const entry = rawTables[key];
      if (entry === undefined) {
        normalizedTables[key] = [];
        counts[key] = 0;
        continue;
      }
      if (!Array.isArray(entry)) {
        return { ok: false, error: `Table "${key}" must be an array.` };
      }
      for (const row of entry) {
        if (!row || typeof row !== 'object' || Array.isArray(row)) {
          return { ok: false, error: `Table "${key}" contains a non-object row.` };
        }
        if (typeof (row as Record<string, unknown>).id !== 'string') {
          return { ok: false, error: `Table "${key}" contains a row missing a valid "id".` };
        }
      }
      recognizedCount++;
      normalizedTables[key] = entry as Record<string, unknown>[];
      counts[key] = entry.length;
      totalRecords += entry.length;
    }

    if (recognizedCount === 0) {
      return { ok: false, error: 'Backup does not contain any recognized Shukuchi tables.' };
    }

    return {
      ok: true,
      payload: {
        schemaVersion: 1,
        exportedAt: asString(obj.exportedAt, new Date().toISOString()),
        tables: normalizedTables,
      },
      totalRecords,
      counts,
    };
  },

  /**
   * Atomically replaces all 13 local SQLite tables from a validated backup payload.
   * Rolls back completely if any foreign key or constraint check fails.
   */
  async importJson(raw: string | ShukuchiBackupPayload): Promise<BackupImportResult> {
    const validation = this.validateBackup(raw);
    if (!validation.ok) {
      throw new Error(validation.error);
    }

    const { payload, totalRecords } = validation;
    const t = payload.tables;

    // Cancel currently scheduled OS notifications for active occurrences before wiping DB
    const existingLogs = await notificationService.listRecentLogs(200).catch(() => []);
    const activeOccurrenceIds = Array.from(
      new Set(
        existingLogs
          .filter((l) => l.status === 'scheduled' && l.occurrenceId)
          .map((l) => l.occurrenceId!)
      )
    );
    for (const occId of activeOccurrenceIds) {
      await notificationService.cancelForOccurrence(occId).catch(() => {});
    }

    expoDb.execSync('BEGIN TRANSACTION;');
    try {
      // 1. Delete children before parents (strict FK order)
      await db.delete(notificationLogs);
      await db.delete(medicationLogs);
      await db.delete(paymentLogs);
      await db.delete(eventContacts);
      await db.delete(reminders);
      await db.delete(recurrenceRules);
      await db.delete(eventOccurrences);
      await db.delete(medications);
      await db.delete(payments);
      await db.delete(events);
      await db.delete(contacts);
      await db.delete(categories);
      await db.delete(settings);

      // 2. Insert parents before children (strict FK order)
      if (t.categories.length > 0) {
        await db.insert(categories).values(
          t.categories.map((r) => ({
            ...normalizeBase(r),
            name: asString(r.name, 'Category'),
            color: asString(r.color, '#22D3EE'),
            icon: asString(r.icon, 'Tag'),
            eventType: asString(r.eventType, 'personal'),
            isSystem: asBool(r.isSystem, false),
          }))
        );
      }

      if (t.settings.length > 0) {
        await db.insert(settings).values(
          t.settings.map((r) => ({
            ...normalizeBase(r),
            themePreference: asString(r.themePreference, 'dark'),
            timezone: asString(r.timezone, 'UTC'),
            currency: asString(r.currency, 'PHP'),
            notificationHorizonDays: asNumber(r.notificationHorizonDays, 14),
            dailyBriefingHour: asNumber(r.dailyBriefingHour, 8),
            dailyBriefingMinute: asNumber(r.dailyBriefingMinute, 0),
          }))
        );
      }

      if (t.contacts.length > 0) {
        await db.insert(contacts).values(
          t.contacts.map((r) => ({
            ...normalizeBase(r),
            name: asString(r.name, 'Contact'),
            relationship: asNullableString(r.relationship),
            phone: asNullableString(r.phone),
            email: asNullableString(r.email),
            birthdayDate: asNullableString(r.birthdayDate),
            notes: asNullableString(r.notes),
          }))
        );
      }

      if (t.events.length > 0) {
        await db.insert(events).values(
          t.events.map((r) => ({
            ...normalizeBase(r),
            title: asString(r.title, 'Untitled Event'),
            description: asNullableString(r.description),
            eventType: asString(r.eventType, 'personal'),
            categoryId: asNullableString(r.categoryId),
            isAllDay: asBool(r.isAllDay, false),
            startAt: asString(r.startAt, new Date().toISOString()),
            endAt: asNullableString(r.endAt),
            timezone: asString(r.timezone, 'UTC'),
            location: asNullableString(r.location),
            priority: asString(r.priority, 'medium'),
          }))
        );
      }

      if (t.recurrence_rules.length > 0) {
        await db.insert(recurrenceRules).values(
          t.recurrence_rules.map((r) => ({
            ...normalizeBase(r),
            eventId: asString(r.eventId),
            frequency: asString(r.frequency, 'once'),
            interval: asNumber(r.interval, 1),
            daysOfWeek: asNullableString(r.daysOfWeek),
            dayOfMonth: asNullableNumber(r.dayOfMonth),
            monthOfYear: asNullableNumber(r.monthOfYear),
            ordinalWeek: asNullableNumber(r.ordinalWeek),
            endDate: asNullableString(r.endDate),
            maxOccurrences: asNullableNumber(r.maxOccurrences),
          }))
        );
      }

      if (t.event_occurrences.length > 0) {
        await db.insert(eventOccurrences).values(
          t.event_occurrences.map((r) => ({
            ...normalizeBase(r),
            eventId: asString(r.eventId),
            occurrenceDate: asString(r.occurrenceDate),
            startAt: asString(r.startAt),
            endAt: asNullableString(r.endAt),
            status: asString(r.status, 'pending'),
            isException: asBool(r.isException, false),
            completedAt: asNullableString(r.completedAt),
            notes: asNullableString(r.notes),
          }))
        );
      }

      if (t.reminders.length > 0) {
        await db.insert(reminders).values(
          t.reminders.map((r) => ({
            ...normalizeBase(r),
            eventId: asString(r.eventId),
            offsetMinutes: asNumber(r.offsetMinutes, 0),
            channel: asString(r.channel, 'local_push'),
            isEnabled: asBool(r.isEnabled, true),
          }))
        );
      }

      if (t.medications.length > 0) {
        await db.insert(medications).values(
          t.medications.map((r) => ({
            ...normalizeBase(r),
            eventId: asString(r.eventId),
            name: asString(r.name, 'Medication'),
            dosage: asString(r.dosage, '1 dose'),
            instructions: asNullableString(r.instructions),
            refillThreshold: asNullableNumber(r.refillThreshold),
            remainingQuantity: asNullableNumber(r.remainingQuantity),
          }))
        );
      }

      if (t.medication_logs.length > 0) {
        await db.insert(medicationLogs).values(
          t.medication_logs.map((r) => ({
            ...normalizeBase(r),
            medicationId: asString(r.medicationId),
            occurrenceId: asNullableString(r.occurrenceId),
            status: asString(r.status, 'taken'),
            loggedAt: asString(r.loggedAt, new Date().toISOString()),
            notes: asNullableString(r.notes),
          }))
        );
      }

      if (t.payments.length > 0) {
        await db.insert(payments).values(
          t.payments.map((r) => ({
            ...normalizeBase(r),
            eventId: asString(r.eventId),
            amount: asNumber(r.amount, 0),
            currency: asString(r.currency, 'PHP'),
            payee: asString(r.payee, 'Payee'),
            isAutoPay: asBool(r.isAutoPay, false),
          }))
        );
      }

      if (t.payment_logs.length > 0) {
        await db.insert(paymentLogs).values(
          t.payment_logs.map((r) => ({
            ...normalizeBase(r),
            paymentId: asString(r.paymentId),
            occurrenceId: asNullableString(r.occurrenceId),
            amountPaid: asNumber(r.amountPaid, 0),
            paidAt: asString(r.paidAt, new Date().toISOString()),
            status: asString(r.status, 'paid'),
            notes: asNullableString(r.notes),
          }))
        );
      }

      if (t.event_contacts.length > 0) {
        await db.insert(eventContacts).values(
          t.event_contacts.map((r) => ({
            ...normalizeBase(r),
            eventId: asString(r.eventId),
            contactId: asString(r.contactId),
            role: asNullableString(r.role),
          }))
        );
      }

      if (t.notification_logs.length > 0) {
        // Imported 'scheduled' deviceNotificationIds belong to the source device;
        // mark them cancelled so reconcileHorizon cleanly schedules fresh OS alarms.
        await db.insert(notificationLogs).values(
          t.notification_logs.map((r) => ({
            ...normalizeBase(r),
            occurrenceId: asNullableString(r.occurrenceId),
            reminderId: asNullableString(r.reminderId),
            deviceNotificationId: null,
            scheduledFor: asString(r.scheduledFor, new Date().toISOString()),
            firedAt: asNullableString(r.firedAt),
            actionTaken: asNullableString(r.actionTaken),
            status: asString(r.status, 'cancelled') === 'scheduled' ? 'cancelled' : asString(r.status, 'cancelled'),
          }))
        );
      }

      expoDb.execSync('COMMIT;');
    } catch (err) {
      try {
        expoDb.execSync('ROLLBACK;');
      } catch {
        // ignore rollback error if transaction already aborted
      }
      throw err;
    }

    const restoredSettings = t.settings[0];
    const themePref = restoredSettings
      ? (asString(restoredSettings.themePreference, 'dark') as ThemePreference)
      : null;
    const restoredUserId = restoredSettings
      ? asString(restoredSettings.userId, 'local-default-user')
      : 'local-default-user';

    // Re-schedule local notifications for all restored pending occurrences
    notificationService.reconcileHorizon(restoredUserId).catch(() => {});

    return {
      restoredRecords: totalRecords,
      exportedAt: payload.exportedAt,
      themePreference: themePref,
    };
  },
};
