import { db } from '@/database/database';
import { categories } from '@/database/schema';
import { eq, isNull } from 'drizzle-orm';
import { generateUuid } from '@/utils/uuid';
import { nowUtcIso } from '@/utils/date';
import type { EventType } from '@/constants/eventTypes';

export const categoriesRepository = {
  async listAll() {
    return db.select().from(categories).where(isNull(categories.deletedAt));
  },

  async create(input: {
    userId: string;
    name: string;
    color: string;
    icon: string;
    eventType: EventType;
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
      color: input.color,
      icon: input.icon,
      eventType: input.eventType,
      isSystem: false,
    };
    await db.insert(categories).values(row);
    return row;
  },

  async update(
    id: string,
    patch: Partial<{ name: string; color: string; icon: string; eventType: EventType }>
  ) {
    const now = nowUtcIso();
    await db
      .update(categories)
      .set({ ...patch, updatedAt: now })
      .where(eq(categories.id, id));
  },

  async softDelete(id: string) {
    const now = nowUtcIso();
    await db
      .update(categories)
      .set({ deletedAt: now, updatedAt: now })
      .where(eq(categories.id, id));
  },
};
