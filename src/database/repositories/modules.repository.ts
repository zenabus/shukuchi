import { db } from '@/database/database';
import {
  contacts,
  eventContacts,
  events,
  medicationLogs,
  medications,
  paymentLogs,
  payments,
} from '@/database/schema';
import { and, desc, eq, isNull } from 'drizzle-orm';
import { generateUuid } from '@/utils/uuid';
import { nowUtcIso } from '@/utils/date';
import type { MedicationLogStatus } from '@/types/domain';

export const modulesRepository = {
  async listMedications() {
    const rows = await db
      .select({ med: medications })
      .from(medications)
      .innerJoin(events, eq(medications.eventId, events.id))
      .where(and(isNull(medications.deletedAt), isNull(events.deletedAt)));
    return rows.map((r) => r.med);
  },

  async getMedicationByEventId(eventId: string) {
    const rows = await db
      .select()
      .from(medications)
      .where(and(eq(medications.eventId, eventId), isNull(medications.deletedAt)));
    return rows[0] ?? null;
  },

  async updateMedicationQuantity(medicationId: string, remainingQuantity: number) {
    const now = nowUtcIso();
    await db
      .update(medications)
      .set({ remainingQuantity: Math.max(0, remainingQuantity), updatedAt: now })
      .where(eq(medications.id, medicationId));
  },

  async logMedicationIntake(input: {
    userId: string;
    medicationId: string;
    occurrenceId?: string | null;
    status: MedicationLogStatus;
    notes?: string | null;
  }) {
    // Prevent duplicate intake logs for the exact same occurrence
    if (input.occurrenceId) {
      const existingLog = await db
        .select()
        .from(medicationLogs)
        .where(
          and(
            eq(medicationLogs.medicationId, input.medicationId),
            eq(medicationLogs.occurrenceId, input.occurrenceId),
            isNull(medicationLogs.deletedAt)
          )
        );
      if (existingLog[0]) {
        return existingLog[0];
      }
    }

    const now = nowUtcIso();
    const row = {
      id: generateUuid(),
      userId: input.userId,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      syncStatus: 'local_only',
      version: 1,
      medicationId: input.medicationId,
      occurrenceId: input.occurrenceId ?? null,
      status: input.status,
      loggedAt: now,
      notes: input.notes ?? null,
    };
    await db.insert(medicationLogs).values(row);

    // Decrement remaining stock when a dose is marked taken and stock tracking is enabled
    if (input.status === 'taken') {
      const existing = await db
        .select()
        .from(medications)
        .where(eq(medications.id, input.medicationId));
      const med = existing[0];
      if (med && typeof med.remainingQuantity === 'number' && med.remainingQuantity > 0) {
        await db
          .update(medications)
          .set({ remainingQuantity: med.remainingQuantity - 1, updatedAt: now })
          .where(eq(medications.id, input.medicationId));
      }
    }

    return row;
  },

  async listMedicationLogs() {
    return db
      .select()
      .from(medicationLogs)
      .where(isNull(medicationLogs.deletedAt))
      .orderBy(desc(medicationLogs.loggedAt));
  },

  async listPayments() {
    const rows = await db
      .select({ pay: payments })
      .from(payments)
      .innerJoin(events, eq(payments.eventId, events.id))
      .where(and(isNull(payments.deletedAt), isNull(events.deletedAt)));
    return rows.map((r) => r.pay);
  },

  async getPaymentByEventId(eventId: string) {
    const rows = await db
      .select()
      .from(payments)
      .where(and(eq(payments.eventId, eventId), isNull(payments.deletedAt)));
    return rows[0] ?? null;
  },

  async logPayment(input: {
    userId: string;
    paymentId: string;
    occurrenceId?: string | null;
    amountPaid: number;
    status: 'paid' | 'skipped' | 'partial';
    notes?: string | null;
  }) {
    // Prevent duplicate payment receipts for the exact same occurrence
    if (input.occurrenceId) {
      const existingLog = await db
        .select()
        .from(paymentLogs)
        .where(
          and(
            eq(paymentLogs.paymentId, input.paymentId),
            eq(paymentLogs.occurrenceId, input.occurrenceId),
            isNull(paymentLogs.deletedAt)
          )
        );
      if (existingLog[0]) {
        return existingLog[0];
      }
    }

    const now = nowUtcIso();
    const row = {
      id: generateUuid(),
      userId: input.userId,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      syncStatus: 'local_only',
      version: 1,
      paymentId: input.paymentId,
      occurrenceId: input.occurrenceId ?? null,
      amountPaid: input.amountPaid,
      paidAt: now,
      status: input.status,
      notes: input.notes ?? null,
    };
    await db.insert(paymentLogs).values(row);
    return row;
  },

  async listPaymentLogs() {
    return db
      .select()
      .from(paymentLogs)
      .where(isNull(paymentLogs.deletedAt))
      .orderBy(desc(paymentLogs.paidAt));
  },

  async listContacts() {
    return db.select().from(contacts).where(isNull(contacts.deletedAt));
  },

  async createContact(input: {
    userId: string;
    name: string;
    relationship?: string | null;
    birthdayDate?: string | null;
    notes?: string | null;
  }) {
    const now = nowUtcIso();
    const row = {
      id: generateUuid(),
      userId: input.userId,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      syncStatus: 'local_only',
      version: 1,
      name: input.name,
      relationship: input.relationship ?? null,
      phone: null,
      email: null,
      birthdayDate: input.birthdayDate ?? null,
      notes: input.notes ?? null,
    };
    await db.insert(contacts).values(row);
    return row;
  },

  async updateContact(
    id: string,
    patch: Partial<{
      name: string;
      relationship: string | null;
      birthdayDate: string | null;
      notes: string | null;
    }>
  ) {
    const now = nowUtcIso();
    await db
      .update(contacts)
      .set({ ...patch, updatedAt: now })
      .where(eq(contacts.id, id));
  },

  async softDeleteContact(id: string) {
    const now = nowUtcIso();
    await db
      .update(contacts)
      .set({ deletedAt: now, updatedAt: now })
      .where(eq(contacts.id, id));
    await db
      .update(eventContacts)
      .set({ deletedAt: now, updatedAt: now })
      .where(and(eq(eventContacts.contactId, id), isNull(eventContacts.deletedAt)));
  },
};
