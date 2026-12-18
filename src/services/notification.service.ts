import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { addDays, addMinutes, isAfter, isBefore, parseISO } from 'date-fns';
import { db } from '@/database/database';
import { events, eventOccurrences, notificationLogs, reminders } from '@/database/schema';
import { and, desc, eq, isNull } from 'drizzle-orm';
import { generateUuid } from '@/utils/uuid';
import { nowUtcIso } from '@/utils/date';
import { settingsRepository } from '@/database/repositories/settings.repository';

const ANDROID_CHANNEL_ID = 'shukuchi-reminders';
let channelInitialized = false;
let reconcileInFlight: Promise<number> | null = null;

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

function isPermissionGranted(perms: Notifications.NotificationPermissionsStatus): boolean {
  const p = perms as unknown as { granted?: boolean; status?: string };
  return Boolean(p.granted || p.status === 'granted');
}

async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android' || channelInitialized) return;
  try {
    await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
      name: 'Shukuchi Reminders',
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#22D3EE',
      sound: 'default',
    });
    channelInitialized = true;
  } catch {
    // Channel setup may fail in limited emulators; allow scheduling fallback
  }
}

export const notificationService = {
  async requestPermissions(): Promise<boolean> {
    if (Platform.OS === 'web') return false;
    await ensureAndroidChannel();
    const existing = await Notifications.getPermissionsAsync();
    if (isPermissionGranted(existing)) return true;
    const requested = await Notifications.requestPermissionsAsync();
    return isPermissionGranted(requested);
  },

  async getPermissionStatus(): Promise<string> {
    if (Platform.OS === 'web') return 'unavailable';
    try {
      const perms = await Notifications.getPermissionsAsync();
      return isPermissionGranted(perms) ? 'granted' : 'denied';
    } catch {
      return 'denied';
    }
  },

  /**
   * Schedules a single local notification and persists its deviceNotificationId in notification_logs.
   * `occurrenceId` may be null for standalone test alerts (avoiding FK constraint violations).
   */
  async scheduleForOccurrence(input: {
    userId: string;
    occurrenceId: string | null;
    reminderId: string | null;
    title: string;
    body: string;
    triggerDate: Date;
  }): Promise<string | null> {
    if (Platform.OS === 'web') return null;
    if (!isAfter(input.triggerDate, new Date())) return null;

    await ensureAndroidChannel();

    const deviceNotificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: input.title,
        body: input.body,
        data: {
          occurrenceId: input.occurrenceId,
          reminderId: input.reminderId,
        },
        ...(Platform.OS === 'android' ? { channelId: ANDROID_CHANNEL_ID } : {}),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: input.triggerDate,
      },
    });

    const now = nowUtcIso();
    await db.insert(notificationLogs).values({
      id: generateUuid(),
      userId: input.userId,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      syncStatus: 'local_only',
      version: 1,
      occurrenceId: input.occurrenceId,
      reminderId: input.reminderId,
      deviceNotificationId,
      scheduledFor: input.triggerDate.toISOString(),
      firedAt: null,
      actionTaken: null,
      status: 'scheduled',
    });

    return deviceNotificationId;
  },

  /**
   * Cancels all scheduled notifications for an occurrence and marks logs cancelled.
   */
  async cancelForOccurrence(occurrenceId: string): Promise<void> {
    const logs = await db
      .select()
      .from(notificationLogs)
      .where(
        and(
          eq(notificationLogs.occurrenceId, occurrenceId),
          eq(notificationLogs.status, 'scheduled')
        )
      );

    const now = nowUtcIso();
    for (const log of logs) {
      if (log.deviceNotificationId && Platform.OS !== 'web') {
        try {
          await Notifications.cancelScheduledNotificationAsync(log.deviceNotificationId);
        } catch {
          // Ignore if OS already fired or purged the notification
        }
      }
      await db
        .update(notificationLogs)
        .set({ status: 'cancelled', updatedAt: now })
        .where(eq(notificationLogs.id, log.id));
    }
  },

  /**
   * Snoozes an occurrence notification by `minutes` (default 15) and logs it.
   */
  async snoozeOccurrence(input: {
    userId: string;
    occurrenceId: string;
    title: string;
    body: string;
    minutes?: number;
  }): Promise<string | null> {
    const triggerDate = addMinutes(new Date(), input.minutes ?? 15);
    return this.scheduleForOccurrence({
      userId: input.userId,
      occurrenceId: input.occurrenceId,
      reminderId: null,
      title: `Snoozed: ${input.title}`,
      body: input.body,
      triggerDate,
    });
  },

  /**
   * Reconciles the rolling notification horizon on app launch, foreground, or event mutation.
   * Serialized to prevent concurrent calls from scheduling duplicate OS notifications.
   */
  async reconcileHorizon(userId: string): Promise<number> {
    if (Platform.OS === 'web') return 0;
    if (reconcileInFlight) {
      return reconcileInFlight;
    }

    const run = async (): Promise<number> => {
      const granted = await this.requestPermissions();
      if (!granted) return 0;

      const appSettings = await settingsRepository.get();
      const horizonDays = appSettings?.notificationHorizonDays ?? 14;
      const now = new Date();
      const horizonEnd = addDays(now, horizonDays);

      const pendingOccurrences = await db
        .select({
          occurrenceId: eventOccurrences.id,
          eventId: events.id,
          title: events.title,
          startAt: eventOccurrences.startAt,
        })
        .from(eventOccurrences)
        .innerJoin(events, eq(eventOccurrences.eventId, events.id))
        .where(
          and(
            isNull(events.deletedAt),
            isNull(eventOccurrences.deletedAt),
            eq(eventOccurrences.status, 'pending')
          )
        );

      let scheduledCount = 0;

      for (const occ of pendingOccurrences) {
        const startDate = parseISO(occ.startAt);
        if (Number.isNaN(startDate.getTime())) continue;
        if (isBefore(startDate, now) || isAfter(startDate, horizonEnd)) continue;

        const existingLogs = await db
          .select()
          .from(notificationLogs)
          .where(
            and(
              eq(notificationLogs.occurrenceId, occ.occurrenceId),
              eq(notificationLogs.status, 'scheduled')
            )
          );

        if (existingLogs.length > 0) continue;

        const eventReminders = await db
          .select()
          .from(reminders)
          .where(
            and(
              eq(reminders.eventId, occ.eventId),
              eq(reminders.isEnabled, true),
              isNull(reminders.deletedAt)
            )
          );

        for (const rem of eventReminders) {
          const triggerDate = addMinutes(startDate, -rem.offsetMinutes);
          const id = await this.scheduleForOccurrence({
            userId,
            occurrenceId: occ.occurrenceId,
            reminderId: rem.id,
            title: occ.title,
            body: rem.offsetMinutes > 0 ? `In ${rem.offsetMinutes} minutes` : 'Starting now',
            triggerDate,
          });
          if (id) scheduledCount++;
        }
      }

      return scheduledCount;
    };

    reconcileInFlight = run().finally(() => {
      reconcileInFlight = null;
    });
    return reconcileInFlight;
  },

  async listRecentLogs(limit = 30) {
    return db
      .select()
      .from(notificationLogs)
      .where(isNull(notificationLogs.deletedAt))
      .orderBy(desc(notificationLogs.createdAt))
      .limit(limit);
  },
};
