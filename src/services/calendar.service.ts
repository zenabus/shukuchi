import { db } from '@/database/database';
import {
  events,
  eventOccurrences,
  medications,
  payments,
  contacts,
} from '@/database/schema';
import { and, desc, eq, gte, isNull, like, lt, lte, or } from 'drizzle-orm';
import { addDays } from 'date-fns';
import { toLocalDateString, nowUtcIso } from '@/utils/date';
import { modulesRepository } from '@/database/repositories/modules.repository';
import { notificationService } from '@/services/notification.service';
import type { EventType } from '@/constants/eventTypes';

export interface CalendarOccurrenceItem {
  occurrenceId: string;
  eventId: string;
  title: string;
  description: string | null;
  eventType: EventType;
  categoryId: string | null;
  location: string | null;
  isAllDay: boolean;
  occurrenceDate: string;
  startAt: string;
  endAt: string | null;
  status: string;
  isException: boolean;
  priority: string;
}

export interface GlobalSearchResults {
  events: { id: string; title: string; eventType: string; startAt: string }[];
  medications: { id: string; name: string; dosage: string }[];
  payments: { id: string; payee: string; amount: number; currency: string }[];
  contacts: { id: string; name: string; relationship: string | null }[];
}

const OCCURRENCE_SELECT = {
  occurrenceId: eventOccurrences.id,
  eventId: events.id,
  title: events.title,
  description: events.description,
  eventType: events.eventType,
  categoryId: events.categoryId,
  location: events.location,
  isAllDay: events.isAllDay,
  occurrenceDate: eventOccurrences.occurrenceDate,
  startAt: eventOccurrences.startAt,
  endAt: eventOccurrences.endAt,
  status: eventOccurrences.status,
  isException: eventOccurrences.isException,
  priority: events.priority,
};

function sortOccurrences(items: CalendarOccurrenceItem[]): CalendarOccurrenceItem[] {
  return [...items].sort((a, b) => {
    if (a.occurrenceDate !== b.occurrenceDate) {
      return a.occurrenceDate.localeCompare(b.occurrenceDate);
    }
    if (a.isAllDay !== b.isAllDay) return a.isAllDay ? -1 : 1;
    return a.startAt.localeCompare(b.startAt);
  });
}

function applyFilters(
  rows: (Omit<CalendarOccurrenceItem, 'eventType'> & { eventType: string })[],
  filterTypes?: EventType[],
  categoryIds?: string[]
): CalendarOccurrenceItem[] {
  const hasTypeFilters = Boolean(filterTypes && filterTypes.length > 0);
  const hasCategoryFilters = Boolean(categoryIds && categoryIds.length > 0);

  const filtered =
    !hasTypeFilters && !hasCategoryFilters
      ? rows
      : rows.filter((r) => {
          const matchesType = hasTypeFilters
            ? filterTypes!.includes(r.eventType as EventType)
            : false;
          const matchesCat =
            hasCategoryFilters && r.categoryId ? categoryIds!.includes(r.categoryId) : false;
          return matchesType || matchesCat;
        });

  return sortOccurrences(
    filtered.map((r) => ({ ...r, eventType: r.eventType as EventType }))
  );
}

export const calendarService = {
  /**
   * Returns occurrences for a local calendar date (YYYY-MM-DD),
   * deterministically sorting all-day items before timed items.
   */
  async getOccurrencesForDate(
    localDate: string,
    filterTypes?: EventType[],
    categoryIds?: string[]
  ): Promise<CalendarOccurrenceItem[]> {
    const rows = await db
      .select(OCCURRENCE_SELECT)
      .from(eventOccurrences)
      .innerJoin(events, eq(eventOccurrences.eventId, events.id))
      .where(
        and(
          isNull(events.deletedAt),
          isNull(eventOccurrences.deletedAt),
          eq(eventOccurrences.occurrenceDate, localDate)
        )
      );

    return applyFilters(rows, filterTypes, categoryIds);
  },

  /**
   * Returns occurrences across an inclusive local date range [startDate, endDate] (YYYY-MM-DD).
   */
  async getOccurrencesForDateRange(
    startDate: string,
    endDate: string,
    filterTypes?: EventType[],
    categoryIds?: string[]
  ): Promise<CalendarOccurrenceItem[]> {
    const rows = await db
      .select(OCCURRENCE_SELECT)
      .from(eventOccurrences)
      .innerJoin(events, eq(eventOccurrences.eventId, events.id))
      .where(
        and(
          isNull(events.deletedAt),
          isNull(eventOccurrences.deletedAt),
          gte(eventOccurrences.occurrenceDate, startDate),
          lte(eventOccurrences.occurrenceDate, endDate)
        )
      );

    return applyFilters(rows, filterTypes, categoryIds);
  },

  /**
   * Returns upcoming pending occurrences starting tomorrow for the next `days` days.
   */
  async getUpcomingOccurrences(
    days = 14,
    filterTypes?: EventType[]
  ): Promise<CalendarOccurrenceItem[]> {
    const tomorrow = toLocalDateString(addDays(new Date(), 1));
    const endDate = toLocalDateString(addDays(new Date(), days));
    const rows = await db
      .select(OCCURRENCE_SELECT)
      .from(eventOccurrences)
      .innerJoin(events, eq(eventOccurrences.eventId, events.id))
      .where(
        and(
          isNull(events.deletedAt),
          isNull(eventOccurrences.deletedAt),
          eq(eventOccurrences.status, 'pending'),
          gte(eventOccurrences.occurrenceDate, tomorrow),
          lte(eventOccurrences.occurrenceDate, endDate)
        )
      );

    return applyFilters(rows, filterTypes);
  },

  /**
   * Returns recently completed occurrences (most recent first).
   */
  async getCompletedOccurrences(
    filterTypes?: EventType[],
    limit = 40
  ): Promise<CalendarOccurrenceItem[]> {
    const rows = await db
      .select(OCCURRENCE_SELECT)
      .from(eventOccurrences)
      .innerJoin(events, eq(eventOccurrences.eventId, events.id))
      .where(
        and(
          isNull(events.deletedAt),
          isNull(eventOccurrences.deletedAt),
          eq(eventOccurrences.status, 'completed')
        )
      )
      .orderBy(desc(eventOccurrences.completedAt))
      .limit(limit);

    const mapped = rows.map((r) => ({ ...r, eventType: r.eventType as EventType }));
    if (!filterTypes || filterTypes.length === 0) return mapped;
    return mapped.filter((r) => filterTypes.includes(r.eventType));
  },

  /**
   * Overdue Detection: identifies pending past occurrences for payment, reminder, or medicine.
   */
  async getOverdueOccurrences(): Promise<CalendarOccurrenceItem[]> {
    const today = toLocalDateString(new Date());
    const rows = await db
      .select(OCCURRENCE_SELECT)
      .from(eventOccurrences)
      .innerJoin(events, eq(eventOccurrences.eventId, events.id))
      .where(
        and(
          isNull(events.deletedAt),
          isNull(eventOccurrences.deletedAt),
          eq(eventOccurrences.status, 'pending'),
          lt(eventOccurrences.occurrenceDate, today)
        )
      );

    return sortOccurrences(
      rows
        .filter((r) => ['payment', 'reminder', 'medicine'].includes(r.eventType))
        .map((r) => ({ ...r, eventType: r.eventType as EventType }))
    );
  },

  async completeOccurrence(occurrenceId: string) {
    const now = nowUtcIso();
    const rows = await db
      .select({
        eventId: eventOccurrences.eventId,
        userId: eventOccurrences.userId,
        eventType: events.eventType,
      })
      .from(eventOccurrences)
      .innerJoin(events, eq(eventOccurrences.eventId, events.id))
      .where(eq(eventOccurrences.id, occurrenceId));

    await db
      .update(eventOccurrences)
      .set({ status: 'completed', completedAt: now, updatedAt: now })
      .where(eq(eventOccurrences.id, occurrenceId));

    await notificationService.cancelForOccurrence(occurrenceId).catch(() => {});

    // Keep linked medication/payment logs automatically synchronized (idempotent per occurrenceId)
    const meta = rows[0];
    if (meta) {
      if (meta.eventType === 'medicine') {
        const med = await modulesRepository.getMedicationByEventId(meta.eventId);
        if (med) {
          await modulesRepository.logMedicationIntake({
            userId: meta.userId,
            medicationId: med.id,
            occurrenceId,
            status: 'taken',
          });
        }
      } else if (meta.eventType === 'payment') {
        const pay = await modulesRepository.getPaymentByEventId(meta.eventId);
        if (pay) {
          await modulesRepository.logPayment({
            userId: meta.userId,
            paymentId: pay.id,
            occurrenceId,
            amountPaid: pay.amount,
            status: 'paid',
          });
        }
      }
    }
  },

  async reopenOccurrence(occurrenceId: string) {
    const now = nowUtcIso();
    const rows = await db
      .select({ userId: eventOccurrences.userId })
      .from(eventOccurrences)
      .where(eq(eventOccurrences.id, occurrenceId));
    await db
      .update(eventOccurrences)
      .set({ status: 'pending', completedAt: null, updatedAt: now })
      .where(eq(eventOccurrences.id, occurrenceId));
    if (rows[0]) {
      notificationService.reconcileHorizon(rows[0].userId).catch(() => {});
    }
  },

  async skipOccurrence(occurrenceId: string) {
    const now = nowUtcIso();
    const rows = await db
      .select({
        eventId: eventOccurrences.eventId,
        userId: eventOccurrences.userId,
        eventType: events.eventType,
      })
      .from(eventOccurrences)
      .innerJoin(events, eq(eventOccurrences.eventId, events.id))
      .where(eq(eventOccurrences.id, occurrenceId));

    await db
      .update(eventOccurrences)
      .set({ status: 'skipped', isException: true, updatedAt: now })
      .where(eq(eventOccurrences.id, occurrenceId));

    await notificationService.cancelForOccurrence(occurrenceId).catch(() => {});

    const meta = rows[0];
    if (meta && meta.eventType === 'medicine') {
      const med = await modulesRepository.getMedicationByEventId(meta.eventId);
      if (med) {
        await modulesRepository.logMedicationIntake({
          userId: meta.userId,
          medicationId: med.id,
          occurrenceId,
          status: 'skipped',
        });
      }
    }
  },

  async rescheduleOccurrence(occurrenceId: string, newDate: string, newStartAt: string) {
    const now = nowUtcIso();
    const rows = await db
      .select({ userId: eventOccurrences.userId })
      .from(eventOccurrences)
      .where(eq(eventOccurrences.id, occurrenceId));
    await notificationService.cancelForOccurrence(occurrenceId).catch(() => {});
    await db
      .update(eventOccurrences)
      .set({
        occurrenceDate: newDate,
        startAt: newStartAt,
        isException: true,
        updatedAt: now,
      })
      .where(eq(eventOccurrences.id, occurrenceId));
    if (rows[0]) {
      notificationService.reconcileHorizon(rows[0].userId).catch(() => {});
    }
  },

  /**
   * Global Search across events, medications, payments, and contacts.
   */
  async globalSearch(queryText: string): Promise<GlobalSearchResults> {
    const q = `%${queryText.trim()}%`;
    if (q === '%%') {
      return { events: [], medications: [], payments: [], contacts: [] };
    }

    const [evRows, medRows, payRows, contactRows] = await Promise.all([
      db
        .select({
          id: events.id,
          title: events.title,
          eventType: events.eventType,
          startAt: events.startAt,
        })
        .from(events)
        .where(and(isNull(events.deletedAt), or(like(events.title, q), like(events.description, q)))),
      db
        .select({ id: medications.id, name: medications.name, dosage: medications.dosage })
        .from(medications)
        .where(and(isNull(medications.deletedAt), like(medications.name, q))),
      db
        .select({
          id: payments.id,
          payee: payments.payee,
          amount: payments.amount,
          currency: payments.currency,
        })
        .from(payments)
        .where(and(isNull(payments.deletedAt), like(payments.payee, q))),
      db
        .select({ id: contacts.id, name: contacts.name, relationship: contacts.relationship })
        .from(contacts)
        .where(and(isNull(contacts.deletedAt), like(contacts.name, q))),
    ]);

    return {
      events: evRows,
      medications: medRows,
      payments: payRows,
      contacts: contactRows,
    };
  },
};
