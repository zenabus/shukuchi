import { expoDb, db, getOrCreateLocalProfileId } from '@/database/database';
import { categories, settings } from '@/database/schema';
import { EVENT_TYPES, EVENT_TYPE_META } from '@/constants/eventTypes';
import { generateUuid } from '@/utils/uuid';
import { nowUtcIso, getDeviceTimezone } from '@/utils/date';
import { count } from 'drizzle-orm';

const CREATE_TABLES_SQL = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL DEFAULT 'local-default-user',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  sync_status TEXT NOT NULL DEFAULT 'local_only',
  version INTEGER NOT NULL DEFAULT 1,
  name TEXT NOT NULL,
  color TEXT NOT NULL,
  icon TEXT NOT NULL,
  event_type TEXT NOT NULL,
  is_system INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL DEFAULT 'local-default-user',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  sync_status TEXT NOT NULL DEFAULT 'local_only',
  version INTEGER NOT NULL DEFAULT 1,
  title TEXT NOT NULL,
  description TEXT,
  event_type TEXT NOT NULL,
  category_id TEXT REFERENCES categories(id),
  is_all_day INTEGER NOT NULL DEFAULT 0,
  start_at TEXT NOT NULL,
  end_at TEXT,
  timezone TEXT NOT NULL DEFAULT 'UTC',
  location TEXT,
  priority TEXT NOT NULL DEFAULT 'medium'
);

CREATE TABLE IF NOT EXISTS recurrence_rules (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL DEFAULT 'local-default-user',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  sync_status TEXT NOT NULL DEFAULT 'local_only',
  version INTEGER NOT NULL DEFAULT 1,
  event_id TEXT NOT NULL REFERENCES events(id),
  frequency TEXT NOT NULL,
  interval INTEGER NOT NULL DEFAULT 1,
  days_of_week TEXT,
  day_of_month INTEGER,
  month_of_year INTEGER,
  ordinal_week INTEGER,
  end_date TEXT,
  max_occurrences INTEGER
);

CREATE TABLE IF NOT EXISTS event_occurrences (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL DEFAULT 'local-default-user',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  sync_status TEXT NOT NULL DEFAULT 'local_only',
  version INTEGER NOT NULL DEFAULT 1,
  event_id TEXT NOT NULL REFERENCES events(id),
  occurrence_date TEXT NOT NULL,
  start_at TEXT NOT NULL,
  end_at TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  is_exception INTEGER NOT NULL DEFAULT 0,
  completed_at TEXT,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS reminders (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL DEFAULT 'local-default-user',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  sync_status TEXT NOT NULL DEFAULT 'local_only',
  version INTEGER NOT NULL DEFAULT 1,
  event_id TEXT NOT NULL REFERENCES events(id),
  offset_minutes INTEGER NOT NULL DEFAULT 0,
  channel TEXT NOT NULL DEFAULT 'local_push',
  is_enabled INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS notification_logs (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL DEFAULT 'local-default-user',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  sync_status TEXT NOT NULL DEFAULT 'local_only',
  version INTEGER NOT NULL DEFAULT 1,
  occurrence_id TEXT REFERENCES event_occurrences(id),
  reminder_id TEXT REFERENCES reminders(id),
  device_notification_id TEXT,
  scheduled_for TEXT NOT NULL,
  fired_at TEXT,
  action_taken TEXT,
  status TEXT NOT NULL DEFAULT 'scheduled'
);

CREATE TABLE IF NOT EXISTS medications (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL DEFAULT 'local-default-user',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  sync_status TEXT NOT NULL DEFAULT 'local_only',
  version INTEGER NOT NULL DEFAULT 1,
  event_id TEXT NOT NULL REFERENCES events(id),
  name TEXT NOT NULL,
  dosage TEXT NOT NULL,
  instructions TEXT,
  refill_threshold INTEGER,
  remaining_quantity INTEGER
);

CREATE TABLE IF NOT EXISTS medication_logs (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL DEFAULT 'local-default-user',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  sync_status TEXT NOT NULL DEFAULT 'local_only',
  version INTEGER NOT NULL DEFAULT 1,
  medication_id TEXT NOT NULL REFERENCES medications(id),
  occurrence_id TEXT REFERENCES event_occurrences(id),
  status TEXT NOT NULL,
  logged_at TEXT NOT NULL,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL DEFAULT 'local-default-user',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  sync_status TEXT NOT NULL DEFAULT 'local_only',
  version INTEGER NOT NULL DEFAULT 1,
  event_id TEXT NOT NULL REFERENCES events(id),
  amount REAL NOT NULL,
  currency TEXT NOT NULL DEFAULT 'PHP',
  payee TEXT NOT NULL,
  is_auto_pay INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS payment_logs (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL DEFAULT 'local-default-user',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  sync_status TEXT NOT NULL DEFAULT 'local_only',
  version INTEGER NOT NULL DEFAULT 1,
  payment_id TEXT NOT NULL REFERENCES payments(id),
  occurrence_id TEXT REFERENCES event_occurrences(id),
  amount_paid REAL NOT NULL,
  paid_at TEXT NOT NULL,
  status TEXT NOT NULL,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS contacts (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL DEFAULT 'local-default-user',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  sync_status TEXT NOT NULL DEFAULT 'local_only',
  version INTEGER NOT NULL DEFAULT 1,
  name TEXT NOT NULL,
  relationship TEXT,
  phone TEXT,
  email TEXT,
  birthday_date TEXT,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS event_contacts (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL DEFAULT 'local-default-user',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  sync_status TEXT NOT NULL DEFAULT 'local_only',
  version INTEGER NOT NULL DEFAULT 1,
  event_id TEXT NOT NULL REFERENCES events(id),
  contact_id TEXT NOT NULL REFERENCES contacts(id),
  role TEXT
);

CREATE TABLE IF NOT EXISTS settings (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL DEFAULT 'local-default-user',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  sync_status TEXT NOT NULL DEFAULT 'local_only',
  version INTEGER NOT NULL DEFAULT 1,
  theme_preference TEXT NOT NULL DEFAULT 'dark',
  timezone TEXT NOT NULL DEFAULT 'UTC',
  currency TEXT NOT NULL DEFAULT 'PHP',
  notification_horizon_days INTEGER NOT NULL DEFAULT 14,
  daily_briefing_hour INTEGER NOT NULL DEFAULT 8,
  daily_briefing_minute INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_events_type_deleted ON events(event_type, deleted_at);
CREATE INDEX IF NOT EXISTS idx_occurrences_date_status ON event_occurrences(occurrence_date, status, deleted_at);
CREATE INDEX IF NOT EXISTS idx_occurrences_event ON event_occurrences(event_id, deleted_at);
CREATE INDEX IF NOT EXISTS idx_medications_event ON medications(event_id, deleted_at);
CREATE INDEX IF NOT EXISTS idx_payments_event ON payments(event_id, deleted_at);
CREATE INDEX IF NOT EXISTS idx_reminders_event ON reminders(event_id, deleted_at);
CREATE INDEX IF NOT EXISTS idx_notification_logs_occ ON notification_logs(occurrence_id, status);
`;

export async function initializeDatabase(): Promise<string> {
  const userId = await getOrCreateLocalProfileId();
  expoDb.execSync(CREATE_TABLES_SQL);

  const now = nowUtcIso();

  // Seed default system categories if empty
  const existingCats = await db.select({ value: count() }).from(categories);
  if ((existingCats[0]?.value ?? 0) === 0) {
    const seedRows = EVENT_TYPES.map((type) => {
      const meta = EVENT_TYPE_META[type];
      return {
        id: generateUuid(),
        userId,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        syncStatus: 'local_only',
        version: 1,
        name: meta.label,
        color: meta.color,
        icon: meta.icon,
        eventType: meta.type,
        isSystem: true,
      };
    });
    await db.insert(categories).values(seedRows);
  }

  // Seed initial settings row if empty
  const existingSettings = await db.select({ value: count() }).from(settings);
  if ((existingSettings[0]?.value ?? 0) === 0) {
    await db.insert(settings).values({
      id: generateUuid(),
      userId,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      syncStatus: 'local_only',
      version: 1,
      themePreference: 'dark',
      timezone: getDeviceTimezone(),
      currency: 'PHP',
      notificationHorizonDays: 14,
      dailyBriefingHour: 8,
      dailyBriefingMinute: 0,
    });
  }

  return userId;
}
