import { db } from '@/database/database';
import { settings } from '@/database/schema';
import { eq, isNull } from 'drizzle-orm';
import { nowUtcIso } from '@/utils/date';
import type { ThemePreference } from '@/types/domain';

export const settingsRepository = {
  async get() {
    const rows = await db.select().from(settings).where(isNull(settings.deletedAt));
    return rows[0] ?? null;
  },

  async update(
    id: string,
    patch: Partial<{
      themePreference: ThemePreference;
      timezone: string;
      currency: string;
      notificationHorizonDays: number;
      dailyBriefingHour: number;
      dailyBriefingMinute: number;
    }>
  ) {
    const now = nowUtcIso();
    await db
      .update(settings)
      .set({ ...patch, updatedAt: now })
      .where(eq(settings.id, id));
  },
};
