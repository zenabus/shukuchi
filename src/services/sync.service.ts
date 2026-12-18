import { db } from '@/database/database';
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
import { eq } from 'drizzle-orm';

export interface SyncResult {
  status: 'offline_noop' | 'synced' | 'error';
  pushedCount: number;
  pulledCount: number;
  error?: string;
}

export interface SyncTransport {
  pushChanges(changes: Record<string, unknown[]>): Promise<number>;
  pullChanges(sinceIso: string | null): Promise<Record<string, unknown[]>>;
}

let activeTransport: SyncTransport | null = null;

export const syncService = {
  registerTransport(transport: SyncTransport | null) {
    activeTransport = transport;
  },

  isEnabled(): boolean {
    return activeTransport !== null;
  },

  /**
   * Remaps all local-only records from `localProfileId` to `authUid` upon sign-in.
   */
  async claimLocalProfile(localProfileId: string, authUid: string): Promise<void> {
    const tables = [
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
    ];

    for (const table of tables) {
      await db
        .update(table)
        .set({ userId: authUid, syncStatus: 'pending' })
        .where(eq(table.userId, localProfileId));
    }
  },

  async syncNow(sinceIso: string | null = null): Promise<SyncResult> {
    if (!activeTransport) {
      return { status: 'offline_noop', pushedCount: 0, pulledCount: 0 };
    }

    try {
      const pendingEvents = await db
        .select()
        .from(events)
        .where(eq(events.syncStatus, 'pending'));

      const pushedCount = await activeTransport.pushChanges({ events: pendingEvents });
      const pulled = await activeTransport.pullChanges(sinceIso);
      const pulledCount = Object.values(pulled).reduce((sum, arr) => sum + arr.length, 0);

      return { status: 'synced', pushedCount, pulledCount };
    } catch (err) {
      return {
        status: 'error',
        pushedCount: 0,
        pulledCount: 0,
        error: err instanceof Error ? err.message : 'Sync failed',
      };
    }
  },
};
