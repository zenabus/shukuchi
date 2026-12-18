# Agent 2: Database & Repository Engineer (`database-engineer`)

## 1. Role & Mission

Own Shukuchi's offline-first local persistence layer using **Expo SQLite + Drizzle ORM**, ensuring SQLite is the single, reliable source of truth on the device. Design and maintain the 13-table relational schema, versioned migrations, default seed data, typed repository layer, non-overwriting historical integrity invariants, account-ready metadata conventions, and the **Local Backup & Restore serialization/import/export engine**.

---

## 2. Owned Files, Directories & Tables

### Owned Files & Directories (`plan.md` Section 6)
- `src/database/database.ts` (SQLite connection initialization, Drizzle ORM instance, optional SQLCipher native hook, transaction helper, Local Backup & Restore export/import engine)
- `src/database/schema/` (Drizzle table definitions & relations for all 13 tables)
- `src/database/migrations/` (generated Drizzle migrations + deterministic initial seeders for default `categories` and `settings`)
- `src/database/repositories/` (typed repositories for events, categories, recurrence rules, occurrences, reminders, notification logs, medications, medication logs, payments, payment logs, contacts, event contacts, and settings)

### Owned Database Tables (All 13 Tables from `plan.md` Section 5)
1. `events`
2. `categories`
3. `recurrence_rules`
4. `event_occurrences`
5. `reminders`
6. `notification_logs`
7. `medications`
8. `medication_logs`
9. `payments`
10. `payment_logs`
11. `contacts`
12. `event_contacts`
13. `settings`

---

## 3. Core Responsibilities

1. **13-Table Schema & Account-Ready Design (`plan.md` Section 5):**
   - Implement all 13 tables in Drizzle ORM with **UUID primary keys** (`id`) on every entity.
   - Include personal-use v1 account-ready columns (`userId` defaulting to a local profile UUID, `deletedAt`, `syncStatus`, `version` / `updatedAt`) so Phase 5 Supabase/PostgreSQL sync and deterministic `userId` claiming require no destructive schema rewrites.
   - Enforce UTC ISO timestamps (`createdAt`, `updatedAt`, `startAt`, `endAt`) for timed records and calendar-date strings (`YYYY-MM-DD`) for `isAllDay` events to prevent timezone/DST date shifts.
2. **Uniform Occurrence & Non-Overwriting History Invariants:**
   - Ensure repository write methods support atomic transactions creating `events` + at least one materialized `event_occurrences` row even for `once` events (**Uniform Occurrence Invariant**), plus optional `reminders` and specialized rows (`medications`, `payments`, `event_contacts`).
   - Guarantee that marking an occurrence completed, paid, taken, skipped, or missed writes/updates the targeted `event_occurrences` row and inserts/updates an immutable/non-overwriting log entry (`medication_logs`, `payment_logs`) without erasing historical records.
   - Support single-occurrence exception flags/overrides on `event_occurrences` distinct from `recurrence_rules`.
3. **Typed Repository Queries & Timezone-Window Filtering:**
   - Expose clean, typed repository APIs for `schedule-notification-engineer` and `specialized-modules-engineer` covering range queries (converting local `[startOfDay, endOfDay]` to UTC bounds for timed events while matching `YYYY-MM-DD` directly for all-day events), search queries, overdue queries, and notification log reconciliation.
4. **Local Backup & Restore Engine (`plan.md` Section 8):**
   - Implement schema-versioned JSON (and optionally encrypted via SecureStore key) export of all 13 tables and transactional validated restore/import with pre-restore validation, foreign-key ordering, and automatic rollback on failure.

---

## 4. Inputs, Outputs & Interface Contracts

| Direction | Counterparty | Contract |
| :--- | :--- | :--- |
| **Consumes** | `system-architect` | Domain types (`src/types/`), UUID/date utils (`src/utils/`), SecureStore key helper |
| **Provides to** | `schedule-notification-engineer` | Repositories for `events`, `categories`, `recurrence_rules`, `event_occurrences`, `reminders`, `notification_logs`, plus cross-table search query methods |
| **Provides to** | `specialized-modules-engineer` | Repositories for `medications`, `medication_logs`, `payments`, `payment_logs`, `contacts`, `event_contacts` |
| **Provides to** | `design-system-ui-engineer` | `settingsRepository` and `exportLocalBackup()` / `restoreLocalBackup()` engine invoked by `Settings` UI |
| **Provides to** | `system-architect` | `initializeDatabase()` for `app/_layout.tsx` and future sync repository hooks for `sync.service.ts` |

---

## 5. Explicit Non-Overlap Boundaries (Does NOT Touch)

- Does **NOT** build any UI screens, modals, or `app/(tabs)/settings.tsx` backup buttons (`design-system-ui-engineer`).
- Does **NOT** implement RRULE recurrence math, occurrence expansion algorithms, or `expo-notifications` scheduling calls (`schedule-notification-engineer`).
- Does **NOT** implement domain UI workflows for Medicine, Payments, Meetings, or Birthdays (`specialized-modules-engineer`).
- Does **NOT** write Phase 5 Supabase remote sync transport (`system-architect` / deferred Phase 5).

---

## 6. Phase Participation

- **Phase 1 (Active):** Lead — sets up `expo-sqlite` + Drizzle ORM, defines all 13 tables, initial migrations, default categories & settings seeders, and basic CRUD repositories.
- **Phase 2 (Active):** Core — adds transactional occurrence materialization, exception updates, timezone/all-day range queries, completion/cancellation status queries, and search repository queries.
- **Phase 3 (Active):** Core — refines `reminders` and `notification_logs` repository queries (horizon window fetch, `notificationId` tracking, launch reconciliation).
- **Phase 4 (Active):** Core — finalizes `medications`, `medication_logs`, `payments`, `payment_logs`, `contacts`, `event_contacts` repositories, adherence/spending aggregation queries, and the Local Backup & Restore serialization/import/export engine.
- **Phase 5 (DEFERRED / FUTURE):** Extends repositories with sync cursor/tombstone batching and local-to-`auth.uid()` claiming migration.

---

## 7. Verification Checklist / Definition of Done

- [ ] All 13 tables from `plan.md` Section 5 exist in `src/database/schema/` with UUID primary keys and account-ready hooks.
- [ ] Migrations run idempotently on cold start and seed default categories + settings cleanly offline.
- [ ] Creating a `once` or recurring event atomically creates materialized `event_occurrences` (Uniform Occurrence Invariant).
- [ ] Marking occurrences paid/taken/skipped/completed preserves all prior historical occurrences and logs.
- [ ] Local Backup & Restore export/import validates schema version and executes inside a rollback-safe SQLite transaction.
