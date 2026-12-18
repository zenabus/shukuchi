import { db } from '@/database/database';
import {
  contacts,
  eventContacts,
  eventOccurrences,
  events,
  medications,
  payments,
  recurrenceRules,
  reminders,
} from '@/database/schema';
import { and, asc, desc, eq, gte, isNull } from 'drizzle-orm';
import { addDays, parseISO } from 'date-fns';
import { generateUuid } from '@/utils/uuid';
import {
  getDeviceTimezone,
  nowUtcIso,
  parseLocalDateString,
  toLocalDateString,
} from '@/utils/date';
import { generateOccurrenceDates, type RecurrenceRuleInput } from '@/services/recurrence.service';
import { notificationService } from '@/services/notification.service';
import type { EventType } from '@/constants/eventTypes';
import type { PriorityLevel, RecurrenceFrequency } from '@/types/domain';

export interface LinkedMedicationInput {
  name: string;
  dosage: string;
  instructions?: string | null;
  remainingQuantity?: number | null;
  refillThreshold?: number | null;
}

export interface LinkedPaymentInput {
  payee: string;
  amount: number;
  currency: string;
  isAutoPay?: boolean;
}

export interface LinkedContactInput {
  name: string;
  relationship?: string | null;
  birthdayDate?: string | null;
}

export interface CreateEventInput {
  userId: string;
  title: string;
  description?: string | null;
  eventType: EventType;
  categoryId?: string | null;
  isAllDay?: boolean;
  startAt: string;
  endAt?: string | null;
  timezone?: string;
  location?: string | null;
  priority?: PriorityLevel;
  recurrence?: RecurrenceRuleInput;
  reminderOffsets?: number[];
  medication?: LinkedMedicationInput;
  payment?: LinkedPaymentInput;
  contact?: LinkedContactInput;
}

function buildOccurrenceIsoForDate(
  occurrenceDate: string,
  templateStartAt: string,
  isAllDay: boolean
): string {
  if (isAllDay) {
    const localMidnight = parseLocalDateString(occurrenceDate);
    return localMidnight.toISOString();
  }
  const template = parseISO(templateStartAt);
  const target = parseLocalDateString(occurrenceDate);
  if (!Number.isNaN(template.getTime())) {
    target.setHours(template.getHours(), template.getMinutes(), 0, 0);
  }
  return target.toISOString();
}

function computeHorizonDays(frequency: RecurrenceFrequency): number {
  switch (frequency) {
    case 'yearly':
      return 365 * 3;
    case 'monthly':
    case 'every_x_months':
      return 365;
    case 'weekly':
      return 180;
    case 'daily':
    case 'every_x_days':
    case 'custom':
      return 60;
    case 'once':
    default:
      return 1;
  }
}

export const eventsRepository = {
  async listAll() {
    return db
      .select()
      .from(events)
      .where(isNull(events.deletedAt))
      .orderBy(desc(events.startAt));
  },

  async getById(id: string) {
    const rows = await db.select().from(events).where(eq(events.id, id));
    const event = rows[0] ?? null;
    if (!event || event.deletedAt) return null;

    const [occurrences, rules, eventReminders, medRows, payRows, evContactRows] = await Promise.all([
      db
        .select()
        .from(eventOccurrences)
        .where(and(eq(eventOccurrences.eventId, id), isNull(eventOccurrences.deletedAt)))
        .orderBy(asc(eventOccurrences.occurrenceDate)),
      db
        .select()
        .from(recurrenceRules)
        .where(and(eq(recurrenceRules.eventId, id), isNull(recurrenceRules.deletedAt))),
      db
        .select()
        .from(reminders)
        .where(and(eq(reminders.eventId, id), isNull(reminders.deletedAt))),
      db
        .select()
        .from(medications)
        .where(and(eq(medications.eventId, id), isNull(medications.deletedAt))),
      db
        .select()
        .from(payments)
        .where(and(eq(payments.eventId, id), isNull(payments.deletedAt))),
      db
        .select({
          contactId: eventContacts.contactId,
          name: contacts.name,
          relationship: contacts.relationship,
          birthdayDate: contacts.birthdayDate,
        })
        .from(eventContacts)
        .innerJoin(contacts, eq(eventContacts.contactId, contacts.id))
        .where(
          and(
            eq(eventContacts.eventId, id),
            isNull(eventContacts.deletedAt),
            isNull(contacts.deletedAt)
          )
        ),
    ]);

    return {
      event,
      occurrences,
      recurrenceRule: rules[0] ?? null,
      reminders: eventReminders,
      medication: medRows[0] ?? null,
      payment: payRows[0] ?? null,
      contact: evContactRows[0] ?? null,
    };
  },

  /**
   * Creates an event, enforces the Uniform Occurrence Invariant, materializes
   * recurring occurrences over a bounded horizon, and inserts linked module records.
   */
  async create(input: CreateEventInput) {
    const now = nowUtcIso();
    const eventId = generateUuid();
    const tz = input.timezone ?? getDeviceTimezone();
    const isAllDay = input.isAllDay ?? false;
    const recurrence: RecurrenceRuleInput = input.recurrence ?? { frequency: 'once' };

    const eventRow = {
      id: eventId,
      userId: input.userId,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      syncStatus: 'local_only',
      version: 1,
      title: input.title,
      description: input.description ?? null,
      eventType: input.eventType,
      categoryId: input.categoryId ?? null,
      isAllDay,
      startAt: input.startAt,
      endAt: input.endAt ?? null,
      timezone: tz,
      location: input.location ?? null,
      priority: input.priority ?? 'medium',
    };

    const ruleRow = {
      id: generateUuid(),
      userId: input.userId,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      syncStatus: 'local_only',
      version: 1,
      eventId,
      frequency: recurrence.frequency,
      interval: recurrence.interval ?? 1,
      daysOfWeek: recurrence.daysOfWeek ? JSON.stringify(recurrence.daysOfWeek) : null,
      dayOfMonth: recurrence.dayOfMonth ?? null,
      monthOfYear: null,
      ordinalWeek: recurrence.ordinalWeek ?? null,
      endDate: recurrence.endDate ?? null,
      maxOccurrences: recurrence.frequency === 'once' ? 1 : (recurrence.maxOccurrences ?? 60),
    };

    const startObj = parseISO(input.startAt);
    const rangeStart = Number.isNaN(startObj.getTime()) ? new Date() : startObj;
    const rangeEnd = addDays(rangeStart, computeHorizonDays(recurrence.frequency));

    const generatedDates =
      recurrence.frequency === 'once'
        ? [isAllDay ? input.startAt.slice(0, 10) : toLocalDateString(rangeStart)]
        : generateOccurrenceDates(
            input.startAt,
            { ...recurrence, maxOccurrences: Math.min(recurrence.maxOccurrences ?? 60, 60) },
            rangeStart,
            rangeEnd
          );

    const uniqueDates = Array.from(
      new Set(
        generatedDates.length > 0
          ? generatedDates
          : [isAllDay ? input.startAt.slice(0, 10) : toLocalDateString(rangeStart)]
      )
    );

    const durationMs =
      input.endAt && !isAllDay
        ? Math.max(0, parseISO(input.endAt).getTime() - rangeStart.getTime())
        : 0;

    const occurrenceRows = uniqueDates.map((occDate) => {
      const occStartIso = buildOccurrenceIsoForDate(occDate, input.startAt, isAllDay);
      const occEndIso =
        durationMs > 0 ? new Date(parseISO(occStartIso).getTime() + durationMs).toISOString() : null;

      return {
        id: generateUuid(),
        userId: input.userId,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        syncStatus: 'local_only',
        version: 1,
        eventId,
        occurrenceDate: occDate,
        startAt: occStartIso,
        endAt: occEndIso,
        status: 'pending',
        isException: false,
        completedAt: null,
        notes: null,
      };
    });

    await db.insert(events).values(eventRow);
    await db.insert(recurrenceRules).values(ruleRow);
    if (occurrenceRows.length > 0) {
      await db.insert(eventOccurrences).values(occurrenceRows);
    }

    if (input.reminderOffsets && input.reminderOffsets.length > 0) {
      await db.insert(reminders).values(
        input.reminderOffsets.map((offsetMinutes) => ({
          id: generateUuid(),
          userId: input.userId,
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
          syncStatus: 'local_only',
          version: 1,
          eventId,
          offsetMinutes,
          channel: 'local_push',
          isEnabled: true,
        }))
      );
    }

    if (input.eventType === 'medicine' && input.medication) {
      await db.insert(medications).values({
        id: generateUuid(),
        userId: input.userId,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        syncStatus: 'local_only',
        version: 1,
        eventId,
        name: input.medication.name || input.title,
        dosage: input.medication.dosage || '1 dose',
        instructions: input.medication.instructions ?? null,
        remainingQuantity: input.medication.remainingQuantity ?? null,
        refillThreshold: input.medication.refillThreshold ?? null,
      });
    }

    if (input.eventType === 'payment' && input.payment) {
      await db.insert(payments).values({
        id: generateUuid(),
        userId: input.userId,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        syncStatus: 'local_only',
        version: 1,
        eventId,
        payee: input.payment.payee || input.title,
        amount: input.payment.amount,
        currency: input.payment.currency || 'PHP',
        isAutoPay: input.payment.isAutoPay ?? false,
      });
    }

    if (input.eventType === 'birthday' && input.contact) {
      const contactId = generateUuid();
      await db.insert(contacts).values({
        id: contactId,
        userId: input.userId,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        syncStatus: 'local_only',
        version: 1,
        name: input.contact.name || input.title,
        relationship: input.contact.relationship ?? null,
        phone: null,
        email: null,
        birthdayDate: input.contact.birthdayDate ?? uniqueDates[0] ?? null,
        notes: input.description ?? null,
      });
      await db.insert(eventContacts).values({
        id: generateUuid(),
        userId: input.userId,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        syncStatus: 'local_only',
        version: 1,
        eventId,
        contactId,
        role: 'honoree',
      });
    }

    notificationService.reconcileHorizon(input.userId).catch(() => {});

    return { event: eventRow, occurrence: occurrenceRows[0] };
  },

  async update(
    id: string,
    patch: Partial<
      Omit<
        CreateEventInput,
        'userId' | 'recurrence' | 'reminderOffsets' | 'medication' | 'payment' | 'contact'
      >
    >
  ) {
    const now = nowUtcIso();
    await db
      .update(events)
      .set({ ...patch, updatedAt: now })
      .where(eq(events.id, id));
  },

  /**
   * Updates an event and its linked module/recurrence metadata while preserving
   * all past completed or skipped occurrences without creating duplicates.
   */
  async updateWithDetails(
    id: string,
    userId: string,
    input: Omit<CreateEventInput, 'userId'>
  ) {
    const now = nowUtcIso();
    const isAllDay = input.isAllDay ?? false;

    await db
      .update(events)
      .set({
        title: input.title,
        description: input.description ?? null,
        eventType: input.eventType,
        categoryId: input.categoryId ?? null,
        isAllDay,
        startAt: input.startAt,
        endAt: input.endAt ?? null,
        location: input.location ?? null,
        priority: input.priority ?? 'medium',
        updatedAt: now,
      })
      .where(eq(events.id, id));

    if (input.recurrence) {
      const existingRules = await db
        .select()
        .from(recurrenceRules)
        .where(and(eq(recurrenceRules.eventId, id), isNull(recurrenceRules.deletedAt)));

      const rulePatch = {
        frequency: input.recurrence.frequency,
        interval: input.recurrence.interval ?? 1,
        daysOfWeek: input.recurrence.daysOfWeek
          ? JSON.stringify(input.recurrence.daysOfWeek)
          : null,
        dayOfMonth: input.recurrence.dayOfMonth ?? null,
        endDate: input.recurrence.endDate ?? null,
        maxOccurrences:
          input.recurrence.frequency === 'once' ? 1 : (input.recurrence.maxOccurrences ?? 60),
        updatedAt: now,
      };

      if (existingRules[0]) {
        await db
          .update(recurrenceRules)
          .set(rulePatch)
          .where(eq(recurrenceRules.id, existingRules[0].id));
      } else {
        await db.insert(recurrenceRules).values({
          id: generateUuid(),
          userId,
          createdAt: now,
          deletedAt: null,
          syncStatus: 'local_only',
          version: 1,
          eventId: id,
          monthOfYear: null,
          ordinalWeek: input.recurrence.ordinalWeek ?? null,
          ...rulePatch,
        });
      }

      const todayStr = toLocalDateString(new Date());

      // Cancel scheduled notifications for pending occurrences about to be replaced
      const pendingToReplace = await db
        .select({ id: eventOccurrences.id })
        .from(eventOccurrences)
        .where(
          input.recurrence.frequency === 'once'
            ? and(
                eq(eventOccurrences.eventId, id),
                eq(eventOccurrences.status, 'pending'),
                isNull(eventOccurrences.deletedAt)
              )
            : and(
                eq(eventOccurrences.eventId, id),
                eq(eventOccurrences.status, 'pending'),
                isNull(eventOccurrences.deletedAt),
                gte(eventOccurrences.occurrenceDate, todayStr)
              )
        );

      for (const occ of pendingToReplace) {
        await notificationService.cancelForOccurrence(occ.id).catch(() => {});
      }

      if (pendingToReplace.length > 0) {
        await db
          .update(eventOccurrences)
          .set({ deletedAt: now, updatedAt: now })
          .where(
            input.recurrence.frequency === 'once'
              ? and(
                  eq(eventOccurrences.eventId, id),
                  eq(eventOccurrences.status, 'pending'),
                  isNull(eventOccurrences.deletedAt)
                )
              : and(
                  eq(eventOccurrences.eventId, id),
                  eq(eventOccurrences.status, 'pending'),
                  isNull(eventOccurrences.deletedAt),
                  gte(eventOccurrences.occurrenceDate, todayStr)
                )
          );
      }

      // Collect all remaining non-deleted occurrence dates (e.g. completed/skipped/historical)
      // so regeneration never creates duplicate rows on the same calendar date.
      const preservedOccs = await db
        .select({ occurrenceDate: eventOccurrences.occurrenceDate })
        .from(eventOccurrences)
        .where(and(eq(eventOccurrences.eventId, id), isNull(eventOccurrences.deletedAt)));
      const preservedDates = new Set(preservedOccs.map((o) => o.occurrenceDate));

      const startObj = parseISO(input.startAt);
      const rangeStart = Number.isNaN(startObj.getTime()) ? new Date() : startObj;
      const rangeEnd = addDays(rangeStart, computeHorizonDays(input.recurrence.frequency));
      const dates =
        input.recurrence.frequency === 'once'
          ? [isAllDay ? input.startAt.slice(0, 10) : toLocalDateString(rangeStart)]
          : generateOccurrenceDates(
              input.startAt,
              { ...input.recurrence, maxOccurrences: 60 },
              rangeStart,
              rangeEnd
            );

      const durationMs =
        input.endAt && !isAllDay
          ? Math.max(0, parseISO(input.endAt).getTime() - rangeStart.getTime())
          : 0;

      const datesToInsert = Array.from(new Set(dates)).filter((occDate) => {
        if (preservedDates.has(occDate)) return false;
        // For recurring series edited after their original start date, don't backfill past pending occurrences
        if (input.recurrence!.frequency !== 'once' && occDate < todayStr) return false;
        return true;
      });

      if (datesToInsert.length > 0) {
        await db.insert(eventOccurrences).values(
          datesToInsert.map((occDate) => {
            const occStartIso = buildOccurrenceIsoForDate(occDate, input.startAt, isAllDay);
            const occEndIso =
              durationMs > 0
                ? new Date(parseISO(occStartIso).getTime() + durationMs).toISOString()
                : null;
            return {
              id: generateUuid(),
              userId,
              createdAt: now,
              updatedAt: now,
              deletedAt: null,
              syncStatus: 'local_only',
              version: 1,
              eventId: id,
              occurrenceDate: occDate,
              startAt: occStartIso,
              endAt: occEndIso,
              status: 'pending',
              isException: false,
              completedAt: null,
              notes: null,
            };
          })
        );
      }
    }

    if (input.reminderOffsets) {
      await db
        .update(reminders)
        .set({ deletedAt: now, updatedAt: now })
        .where(and(eq(reminders.eventId, id), isNull(reminders.deletedAt)));
      if (input.reminderOffsets.length > 0) {
        await db.insert(reminders).values(
          input.reminderOffsets.map((offsetMinutes) => ({
            id: generateUuid(),
            userId,
            createdAt: now,
            updatedAt: now,
            deletedAt: null,
            syncStatus: 'local_only',
            version: 1,
            eventId: id,
            offsetMinutes,
            channel: 'local_push',
            isEnabled: true,
          }))
        );
      }
    }

    // Sync linked medication record (or soft-delete if eventType changed away from medicine)
    if (input.eventType === 'medicine' && input.medication) {
      const existing = await db
        .select()
        .from(medications)
        .where(and(eq(medications.eventId, id), isNull(medications.deletedAt)));
      if (existing[0]) {
        await db
          .update(medications)
          .set({
            name: input.medication.name || input.title,
            dosage: input.medication.dosage || '1 dose',
            instructions: input.medication.instructions ?? null,
            remainingQuantity: input.medication.remainingQuantity ?? null,
            refillThreshold: input.medication.refillThreshold ?? null,
            updatedAt: now,
          })
          .where(eq(medications.id, existing[0].id));
      } else {
        await db.insert(medications).values({
          id: generateUuid(),
          userId,
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
          syncStatus: 'local_only',
          version: 1,
          eventId: id,
          name: input.medication.name || input.title,
          dosage: input.medication.dosage || '1 dose',
          instructions: input.medication.instructions ?? null,
          remainingQuantity: input.medication.remainingQuantity ?? null,
          refillThreshold: input.medication.refillThreshold ?? null,
        });
      }
    } else if (input.eventType !== 'medicine') {
      await db
        .update(medications)
        .set({ deletedAt: now, updatedAt: now })
        .where(and(eq(medications.eventId, id), isNull(medications.deletedAt)));
    }

    // Sync linked payment record (or soft-delete if eventType changed away from payment)
    if (input.eventType === 'payment' && input.payment) {
      const existing = await db
        .select()
        .from(payments)
        .where(and(eq(payments.eventId, id), isNull(payments.deletedAt)));
      if (existing[0]) {
        await db
          .update(payments)
          .set({
            payee: input.payment.payee || input.title,
            amount: input.payment.amount,
            currency: input.payment.currency || 'PHP',
            isAutoPay: input.payment.isAutoPay ?? false,
            updatedAt: now,
          })
          .where(eq(payments.id, existing[0].id));
      } else {
        await db.insert(payments).values({
          id: generateUuid(),
          userId,
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
          syncStatus: 'local_only',
          version: 1,
          eventId: id,
          payee: input.payment.payee || input.title,
          amount: input.payment.amount,
          currency: input.payment.currency || 'PHP',
          isAutoPay: input.payment.isAutoPay ?? false,
        });
      }
    } else if (input.eventType !== 'payment') {
      await db
        .update(payments)
        .set({ deletedAt: now, updatedAt: now })
        .where(and(eq(payments.eventId, id), isNull(payments.deletedAt)));
    }

    // Sync linked birthday contact record
    if (input.eventType === 'birthday' && input.contact) {
      const existingLink = await db
        .select()
        .from(eventContacts)
        .where(and(eq(eventContacts.eventId, id), isNull(eventContacts.deletedAt)));

      if (existingLink[0]) {
        await db
          .update(contacts)
          .set({
            name: input.contact.name || input.title,
            relationship: input.contact.relationship ?? null,
            birthdayDate: input.contact.birthdayDate ?? null,
            notes: input.description ?? null,
            updatedAt: now,
          })
          .where(eq(contacts.id, existingLink[0].contactId));
      } else {
        const contactId = generateUuid();
        await db.insert(contacts).values({
          id: contactId,
          userId,
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
          syncStatus: 'local_only',
          version: 1,
          name: input.contact.name || input.title,
          relationship: input.contact.relationship ?? null,
          phone: null,
          email: null,
          birthdayDate: input.contact.birthdayDate ?? null,
          notes: input.description ?? null,
        });
        await db.insert(eventContacts).values({
          id: generateUuid(),
          userId,
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
          syncStatus: 'local_only',
          version: 1,
          eventId: id,
          contactId,
          role: 'honoree',
        });
      }
    }

    notificationService.reconcileHorizon(userId).catch(() => {});
  },

  async softDeleteOccurrence(occurrenceId: string) {
    const now = nowUtcIso();
    await notificationService.cancelForOccurrence(occurrenceId).catch(() => {});
    await db
      .update(eventOccurrences)
      .set({ deletedAt: now, status: 'cancelled', isException: true, updatedAt: now })
      .where(eq(eventOccurrences.id, occurrenceId));
  },

  async softDelete(id: string) {
    const now = nowUtcIso();

    const pendingOccs = await db
      .select({ id: eventOccurrences.id })
      .from(eventOccurrences)
      .where(
        and(
          eq(eventOccurrences.eventId, id),
          eq(eventOccurrences.status, 'pending'),
          isNull(eventOccurrences.deletedAt)
        )
      );
    for (const occ of pendingOccs) {
      await notificationService.cancelForOccurrence(occ.id).catch(() => {});
    }

    await db
      .update(events)
      .set({ deletedAt: now, updatedAt: now })
      .where(eq(events.id, id));
    await db
      .update(eventOccurrences)
      .set({ deletedAt: now, updatedAt: now })
      .where(and(eq(eventOccurrences.eventId, id), eq(eventOccurrences.status, 'pending')));
    await db
      .update(recurrenceRules)
      .set({ deletedAt: now, updatedAt: now })
      .where(and(eq(recurrenceRules.eventId, id), isNull(recurrenceRules.deletedAt)));
    await db
      .update(reminders)
      .set({ deletedAt: now, updatedAt: now })
      .where(and(eq(reminders.eventId, id), isNull(reminders.deletedAt)));
    await db
      .update(medications)
      .set({ deletedAt: now, updatedAt: now })
      .where(and(eq(medications.eventId, id), isNull(medications.deletedAt)));
    await db
      .update(payments)
      .set({ deletedAt: now, updatedAt: now })
      .where(and(eq(payments.eventId, id), isNull(payments.deletedAt)));
    await db
      .update(eventContacts)
      .set({ deletedAt: now, updatedAt: now })
      .where(and(eq(eventContacts.eventId, id), isNull(eventContacts.deletedAt)));
  },
};
