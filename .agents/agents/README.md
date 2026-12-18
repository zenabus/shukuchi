# Shukuchi Project-Local Agent Roster & Ownership Matrix

> **Purpose:** Define the non-overlapping multi-agent team responsible for designing, implementing, and verifying **Shukuchi** (*"YOUR LIFE, IN MOTION."*) phase by phase in alignment with [`plan.md`](../../plan.md), [`docs/architecture-baseline.md`](../../docs/architecture-baseline.md), [`.agents/rules/ui-consistency.md`](../rules/ui-consistency.md), and [`PROGRESS_CHECKLIST.md`](../../PROGRESS_CHECKLIST.md).
>
> **Core Architectural Mandate:** Offline-first React Native (Expo SDK 58 + TypeScript) application with **SQLite + Drizzle ORM** as the primary local source of truth, a unified `events` system, strict separation between `recurrence_rules` and materialized `event_occurrences` (including the **Uniform Occurrence Invariant** for `once` events), local `expo-notifications`, personal-use v1 with account-ready identifiers/hooks, and Supabase/PostgreSQL strictly deferred to **Phase 5**.

---

## 1. Agent Roster Overview

| # | Agent | File | Primary Focus | Builder / Verifier |
| :--- | :--- | :--- | :--- | :--- |
| 1 | **System & Platform Architect** | [`system-architect.md`](./system-architect.md) | Expo SDK 58/TypeScript scaffold, root & tab router shells, shared types/constants/utils/stores/app-wide hooks, EAS Build, SecureStore/SQLCipher policy, `sync.service.ts` stub | Builder |
| 2 | **Database & Repository Engineer** | [`database-engineer.md`](./database-engineer.md) | `expo-sqlite` + Drizzle ORM initialization, migrations, all 13 tables, typed repositories, UUID/UTC/calendar-date/account-ready hooks, Local Backup & Restore serialization/import/export engine | Builder |
| 3 | **Recurrence, Event & Notification Engineer** | [`schedule-notification-engineer.md`](./schedule-notification-engineer.md) | `recurrence.service.ts`, `calendar.service.ts` (including Global Search aggregation & overdue detection), `notification.service.ts`, unified `events` CRUD & exception handling, `src/features/reminders/` exports, `/events/*`, `/categories/` | Builder |
| 4 | **Design System & Core UI Engineer** | [`design-system-ui-engineer.md`](./design-system-ui-engineer.md) | NativeWind dark-first (`#171A24`) + light-mode tokens, reusable UI/form/event primitives, floating `+` Quick-Add FAB & menu shell, `app/(tabs)/settings.tsx` preferences & Backup/Restore UI triggers | Builder |
| 5 | **Calendar & Dashboard Experience Engineer** | [`calendar-dashboard-engineer.md`](./calendar-dashboard-engineer.md) | `Home` Daily Briefing & Smart Overview (`app/(tabs)/index.tsx`), `Calendar` Month/Week/Day/Agenda views & combinable filters (`app/(tabs)/calendar.tsx`), Global Search UI | Builder |
| 6 | **Specialized Modules Engineer** | [`specialized-modules-engineer.md`](./specialized-modules-engineer.md) | Medicine Tracker (`medications`), Payments & Subscriptions (`payments`), Meetings & Appointments (`meetings`), Important Dates (`birthdays`), unified `Tasks` tab shell (`app/(tabs)/tasks.tsx`), `Payments` tab (`app/(tabs)/payments.tsx`) | Builder |
| 7 | **QA, Offline Integrity & UI Reviewer** | [`qa-ui-reviewer.md`](./qa-ui-reviewer.md) | Independent phase-gate verification, `ui-consistency.md` audits, DST/calendar-date/recurrence edge-case verification, Android physical-device notification checks, non-overwriting history audits | Independent Verifier (no production code) |

---

## 2. Complete Ownership Matrix

Every directory/file from `plan.md` Section 6, every database table from `plan.md` Section 5, every core module from `plan.md` Section 2, and every service/cross-cutting capability has **exactly one** builder owner and independent QA review by `qa-ui-reviewer.md`.

### 2.1 `plan.md` Section 6 Directory & File Ownership

| Path (`plan.md` Section 6 & Config) | Single Builder Owner | Independent Reviewer | Notes |
| :--- | :--- | :--- | :--- |
| `app.json` | `system-architect` | `qa-ui-reviewer` | Expo SDK 58 config, icons, permissions (`SCHEDULE_EXACT_ALARM`, notifications) |
| `package.json` | `system-architect` | `qa-ui-reviewer` | Dependency governance (Expo SDK 58 stack from `plan.md` Sec 10) |
| `eas.json` | `system-architect` | `qa-ui-reviewer` | EAS Build profiles (development/preview/production for real-device testing) |
| `assets/` | `system-architect` | `qa-ui-reviewer` | App icons, splash assets, notification sounds/icons |
| `app/_layout.tsx` | `system-architect` | `qa-ui-reviewer` | Root providers (TanStack Query, GestureHandler, theme hydration, DB/notification bootstrap) |
| `app/(tabs)/_layout.tsx` | `system-architect` | `qa-ui-reviewer` | 5-tab bar (`Home`, `Calendar`, `Tasks`, `Payments`, `Settings`) + persistent FAB mount |
| `app/(tabs)/index.tsx` | `calendar-dashboard-engineer` | `qa-ui-reviewer` | `Home` tab — Daily Briefing & Smart Overview |
| `app/(tabs)/calendar.tsx` | `calendar-dashboard-engineer` | `qa-ui-reviewer` | `Calendar` tab — Month, Week, Day, Agenda + inline combinable filters |
| `app/(tabs)/tasks.tsx` | `specialized-modules-engineer` | `qa-ui-reviewer` | `Tasks` tab — composes `src/features/reminders/` exports + `src/features/medications/` |
| `app/(tabs)/payments.tsx` | `specialized-modules-engineer` | `qa-ui-reviewer` | `Payments` tab — bills, subscriptions, overdue status, spending overview |
| `app/(tabs)/settings.tsx` | `design-system-ui-engineer` | `qa-ui-reviewer` | `Settings` tab — theme, timezone/currency, notification prefs, category link, backup UI triggers |
| `app/events/[id].tsx` | `schedule-notification-engineer` | `qa-ui-reviewer` | Unified event detail, occurrence actions, single-vs-series edit/delete prompt |
| `app/events/create.tsx` | `schedule-notification-engineer` | `qa-ui-reviewer` | Unified event creation route (dispatched from Quick-Add or Calendar) |
| `app/medications/` | `specialized-modules-engineer` | `qa-ui-reviewer` | Medicine detail, refill & adherence history routes |
| `app/meetings/` | `specialized-modules-engineer` | `qa-ui-reviewer` | Meeting detail, participant/contact & prep notes routes |
| `app/birthdays/` | `specialized-modules-engineer` | `qa-ui-reviewer` | Important dates detail, advance reminders & gift ideas routes |
| `app/categories/` | `schedule-notification-engineer` | `qa-ui-reviewer` | Custom categories creation/editing routes (`categories` table) |
| `tailwind.config.*` (NativeWind theme config) | `design-system-ui-engineer` | `qa-ui-reviewer` | Design tokens (`#171A24`, `#9B8AFB`, `#76C9AE`, `#F0B96F`, light parity) |
| `src/components/ui/` | `design-system-ui-engineer` | `qa-ui-reviewer` | Solid buttons, cards, badges, accessible icon buttons, FAB & Quick-Add sheet, empty/error states |
| `src/components/forms/` | `design-system-ui-engineer` | `qa-ui-reviewer` | React Hook Form + Zod field wrappers, date/time pickers, currency/dosage inputs |
| `src/components/events/` | `design-system-ui-engineer` | `qa-ui-reviewer` | Reusable event row card, type/category badge, single-vs-series confirmation modal |
| `src/components/calendar/` | `calendar-dashboard-engineer` | `qa-ui-reviewer` | Month grid, Week/Day timeline, Agenda list, filter chip bar |
| `src/features/dashboard/` | `calendar-dashboard-engineer` | `qa-ui-reviewer` | Daily Briefing, Smart Overview KPIs, today's priorities, Global Search UI |
| `src/features/calendar/` | `calendar-dashboard-engineer` | `qa-ui-reviewer` | Calendar view state, active filter combination state, schedule presentation hooks |
| `src/features/events/` | `schedule-notification-engineer` | `qa-ui-reviewer` | Unified event form logic, occurrence exception logic, reminder offset editor |
| `src/features/reminders/` | `schedule-notification-engineer` | `qa-ui-reviewer` | General Reminders & To-Dos logic/components exported for `Tasks` tab composition |
| `src/features/medications/` | `specialized-modules-engineer` | `qa-ui-reviewer` | Medicine Tracker state/UI, non-prescriptive intake actions, Victory Native adherence charts |
| `src/features/payments/` | `specialized-modules-engineer` | `qa-ui-reviewer` | Payments & Subscriptions state/UI, paid/unpaid/overdue tracking, Victory Native spending overview |
| `src/features/meetings/` | `specialized-modules-engineer` | `qa-ui-reviewer` | Meetings & Appointments state/UI, `contacts` / `event_contacts` picker, prep notes |
| `src/features/birthdays/` | `specialized-modules-engineer` | `qa-ui-reviewer` | Important Dates state/UI, yearly recurrence presets, 7d/3d/1d reminders, gift notes |
| `src/database/database.ts` | `database-engineer` | `qa-ui-reviewer` | `expo-sqlite` connection, optional SQLCipher config hook, Drizzle client, Backup/Restore engine |
| `src/database/schema/` | `database-engineer` | `qa-ui-reviewer` | All 13 Drizzle table definitions + relations + account-ready columns |
| `src/database/migrations/` | `database-engineer` | `qa-ui-reviewer` | Versioned Drizzle SQLite migrations + default category/settings seeders |
| `src/database/repositories/` | `database-engineer` | `qa-ui-reviewer` | Typed CRUD, transactional event+occurrence writes, local query helpers |
| `src/services/recurrence.service.ts` | `schedule-notification-engineer` | `qa-ui-reviewer` | RRULE-inspired recurrence expansion, month-end/leap-year/weekday rules, occurrence exceptions |
| `src/services/calendar.service.ts` | `schedule-notification-engineer` | `qa-ui-reviewer` | Unified schedule projection, timezone/all-day range queries, overdue detection, Global Search aggregation |
| `src/services/notification.service.ts` | `schedule-notification-engineer` | `qa-ui-reviewer` | `expo-notifications` scheduling horizon, cancel/reschedule, action handlers, launch reconciliation |
| `src/services/sync.service.ts` | `system-architect` | `qa-ui-reviewer` | Offline-first v1 no-op/interface boundary; Phase 5 Supabase/PostgreSQL sync contract |
| `src/stores/` | `system-architect` | `qa-ui-reviewer` | Global Zustand stores (theme/settings hydration, active modal/Quick-Add state, app-wide UI state) |
| `src/hooks/` | `system-architect` | `qa-ui-reviewer` | App-wide hooks (app launch/foreground reconciliation trigger, theme/reduced-motion, permission hooks) |
| `src/utils/` | `system-architect` | `qa-ui-reviewer` | Pure helpers (`date-fns` timezone/calendar-date utilities, UUID generation, currency/number formatters) |
| `src/constants/` | `system-architect` | `qa-ui-reviewer` | 7 event types, default categories, theme palette constants, notification channel/horizon constants |
| `src/types/` | `system-architect` | `qa-ui-reviewer` | Shared TypeScript domain contracts (`Event`, `EventType`, `RecurrenceRule`, `BackupPayload`, service interfaces) |

### 2.2 13 Database Tables Ownership (`plan.md` Section 5)

**Schema, Migrations, Repositories & Backup Serialization Owner (all 13 tables):** `database-engineer`  
**Independent Audit:** `qa-ui-reviewer`

| # | Table | Schema & Repo Owner | Primary Service / Domain Consumer Owner |
| :--- | :--- | :--- | :--- |
| 1 | `events` | `database-engineer` | `schedule-notification-engineer` (unified event core) |
| 2 | `categories` | `database-engineer` | `schedule-notification-engineer` (`app/categories/`) |
| 3 | `recurrence_rules` | `database-engineer` | `schedule-notification-engineer` (`recurrence.service.ts`) |
| 4 | `event_occurrences` | `database-engineer` | `schedule-notification-engineer` (`recurrence.service.ts`, `calendar.service.ts`, `notification.service.ts`) |
| 5 | `reminders` | `database-engineer` | `schedule-notification-engineer` (`notification.service.ts`) |
| 6 | `notification_logs` | `database-engineer` | `schedule-notification-engineer` (`notification.service.ts`) |
| 7 | `medications` | `database-engineer` | `specialized-modules-engineer` (`src/features/medications/`) |
| 8 | `medication_logs` | `database-engineer` | `specialized-modules-engineer` (`src/features/medications/`) |
| 9 | `payments` | `database-engineer` | `specialized-modules-engineer` (`src/features/payments/`) |
| 10 | `payment_logs` | `database-engineer` | `specialized-modules-engineer` (`src/features/payments/`) |
| 11 | `contacts` | `database-engineer` | `specialized-modules-engineer` (`src/features/meetings/`) |
| 12 | `event_contacts` | `database-engineer` | `specialized-modules-engineer` (`src/features/meetings/`) |
| 13 | `settings` | `database-engineer` | `design-system-ui-engineer` (`app/(tabs)/settings.tsx`) & `system-architect` (`src/stores/`) |

### 2.3 Six Core Modules & Key Services Ownership

| Module / Capability | Single Builder Owner | Composed Dependencies (Read/Call Only) | Independent Reviewer |
| :--- | :--- | :--- | :--- |
| **1. Calendar & Schedule** | `calendar-dashboard-engineer` (UI/Views/Filters) | Calls `schedule-notification-engineer` (`calendar.service.ts`, `recurrence.service.ts`) | `qa-ui-reviewer` |
| **2. Medicine Tracker** | `specialized-modules-engineer` | Calls unified `events`/repositories & `notification.service.ts`; uses `design-system-ui-engineer` primitives | `qa-ui-reviewer` |
| **3. Payments & Subscriptions** | `specialized-modules-engineer` | Calls unified `events`/repositories & `notification.service.ts`; uses `design-system-ui-engineer` primitives | `qa-ui-reviewer` |
| **4. Meetings & Appointments** | `specialized-modules-engineer` | Calls unified `events`/repositories & `notification.service.ts`; uses `design-system-ui-engineer` primitives | `qa-ui-reviewer` |
| **5. Important Dates** | `specialized-modules-engineer` | Calls unified `events`/repositories & `notification.service.ts`; uses `design-system-ui-engineer` primitives | `qa-ui-reviewer` |
| **6. General Reminders** | `schedule-notification-engineer` (`src/features/reminders/`) | `specialized-modules-engineer` composes exported `Tasks` tab components in `app/(tabs)/tasks.tsx` | `qa-ui-reviewer` |
| **Recurrence Engine** (`recurrence.service.ts`) | `schedule-notification-engineer` | Calls `database-engineer` repositories | `qa-ui-reviewer` |
| **Calendar & Global Search Aggregation** (`calendar.service.ts`) | `schedule-notification-engineer` | Calls `database-engineer` repositories; consumed by `calendar-dashboard-engineer` | `qa-ui-reviewer` |
| **Notification Engine** (`notification.service.ts`) | `schedule-notification-engineer` | Calls `database-engineer` repositories & `expo-notifications` | `qa-ui-reviewer` |
| **Local Backup & Restore Engine** | `database-engineer` (serialization/export/import) | Triggered from `app/(tabs)/settings.tsx` (`design-system-ui-engineer`) | `qa-ui-reviewer` |
| **Sync Boundary** (`sync.service.ts`) | `system-architect` (v1 interface stub; Phase 5 activation) | Invokes `database-engineer` repositories in Phase 5 | `qa-ui-reviewer` |

---

## 3. Explicit Composition Contracts

To prevent cross-boundary file edits while keeping Shukuchi cohesive around the unified `events` system, agents interact strictly through these exported contracts:

1. **Unified `Tasks` Tab Composition (`app/(tabs)/tasks.tsx`):**
   - `specialized-modules-engineer` owns `app/(tabs)/tasks.tsx` and `src/features/medications/`.
   - `schedule-notification-engineer` owns `src/features/reminders/` and exports documented reminder list/card/action components and TanStack Query/state hooks (`RemindersSection`, `useRemindersList`, completion/snooze handlers).
   - `app/(tabs)/tasks.tsx` renders both the Reminders/To-Do section (imported from `src/features/reminders/`) and the daily Medicine schedule/checklist section (imported from `src/features/medications/`) inside a single unified `Tasks` screen without modifying `src/features/reminders/` internals.

2. **Calendar Views & Global Search (`calendar.service.ts` -> `calendar-dashboard-engineer`):**
   - `schedule-notification-engineer` owns `src/services/calendar.service.ts`, which queries `database-engineer` repositories to return unified day/range projections, Daily Briefing summary counts, overdue flags, and **Global Search** aggregated results across events, payments, medications, reminders, and contacts/people.
   - `calendar-dashboard-engineer` consumes `calendar.service.ts` inside `src/features/calendar/`, `src/features/dashboard/`, `app/(tabs)/index.tsx`, and `app/(tabs)/calendar.tsx`. It never imports `src/database/` directly.

3. **Settings Local Backup & Restore (`design-system-ui-engineer` -> `database-engineer`):**
   - `database-engineer` exposes typed `exportLocalBackup()` and `restoreLocalBackup(payload)` functions (plus schema version validation and transaction rollback guarantees) from `src/database/database.ts` / backup repository module.
   - `design-system-ui-engineer` owns `app/(tabs)/settings.tsx` and invokes those exported functions via UI buttons/confirmations, handling file picker/share-sheet triggers without writing SQLite serialization or table-restore logic.

4. **Specialized Module Persistence (`specialized-modules-engineer` -> `schedule-notification-engineer` + `database-engineer`):**
   - Every Medicine, Payment, Meeting, and Birthday item is anchored to an `events` record + materialized `event_occurrences` (enforcing the **Uniform Occurrence Invariant**) and scheduled via `notification.service.ts`.
   - `specialized-modules-engineer` creates/updates schedules through unified event/recurrence service APIs (`schedule-notification-engineer`) and domain repositories (`database-engineer`), and uses the shared single-occurrence vs. entire-series confirmation modal from `src/components/events/` (`design-system-ui-engineer`).

5. **Strict Layering Rule:**
   - `app/` & `src/features/` -> `src/services/` -> `src/database/repositories/` -> `src/database/schema/` + `Expo SQLite`.
   - UI screens and components **never** execute raw SQLite queries or Drizzle statements directly.

---

## 4. Phase-by-Phase Orchestration Workflow

Implementation progress is tracked in [`PROGRESS_CHECKLIST.md`](../../PROGRESS_CHECKLIST.md), governed architecturally by [`docs/architecture-baseline.md`](../../docs/architecture-baseline.md), and styled according to [`.agents/rules/ui-consistency.md`](../rules/ui-consistency.md).

### Active Offline-First Phases (v1)

- **Phase 1 — Foundation and Design System:**
  1. `system-architect` initializes Expo SDK 58 + TypeScript, `package.json`, `app.json`, `eas.json`, root/5-tab router shells, shared types/constants/utils/stores, and `sync.service.ts` stub.
  2. `database-engineer` implements `expo-sqlite` + Drizzle ORM, all 13 tables, migrations, UUID/UTC/calendar-date/account-ready conventions, and default category/settings seeders.
  3. `design-system-ui-engineer` implements Dark-first (`#171A24`) + Light theme tokens, solid UI/form/event primitives, floating `+` Quick-Add shell, and `Settings` screen.
  4. `schedule-notification-engineer` implements `app/categories/` custom category CRUD and basic event CRUD foundation.
  5. `qa-ui-reviewer` executes the Phase 1 Verification Gate before Phase 2 starts.

- **Phase 2 — Calendar and Event Management:**
  1. `schedule-notification-engineer` implements `recurrence.service.ts` (RRULE-inspired expansion, exceptions, single-vs-series), `calendar.service.ts` (projections, Global Search aggregation, overdue detection), unified `/events/create` & `/events/[id]`, and `src/features/reminders/`.
  2. `calendar-dashboard-engineer` implements `Home` Daily Briefing & Smart Overview, Global Search UI, and `Calendar` (Month, Week, Day, Agenda + combinable 8-chip filter bar).
  3. `specialized-modules-engineer` delivers the initial `app/(tabs)/tasks.tsx` shell composing `src/features/reminders/`.
  4. `qa-ui-reviewer` executes the Phase 2 Verification Gate (DST/all-day/recurrence/UI consistency).

- **Phase 3 — Notification System:**
  1. `schedule-notification-engineer` implements `notification.service.ts` (`expo-notifications`), configurable scheduling horizon, multiple reminders per event, recurring occurrence notifications, Taken/Snooze/Remind-me-later actions, `notification_logs` reconciliation on launch, and notification history.
  2. `design-system-ui-engineer` wires notification preferences & permission status controls in `Settings`.
  3. `qa-ui-reviewer` executes the Phase 3 Verification Gate including physical Android exact-alarm (`SCHEDULE_EXACT_ALARM`), Doze/battery optimization, and reboot verification.

- **Phase 4 — Specialized Modules:**
  1. `specialized-modules-engineer` implements Medicine Tracker (`medications`, `medication_logs`, Victory Native adherence insights, `Tasks` tab integration), Payments & Subscriptions (`payments`, `payment_logs`, overdue tracking, Victory Native spending overview, `Payments` tab), Meetings & Appointments (`contacts`, `event_contacts`, prep notes), and Important Dates (7d/3d/1d advance reminders, gift notes).
  2. `database-engineer` finalizes Local Backup & Restore serialization/import/export engine; `design-system-ui-engineer` wires Settings backup/restore triggers.
  3. `qa-ui-reviewer` executes the full Phase 4 Release Gate (non-prescriptive medicine audit, non-overwriting payment/med logs, backup/restore round-trip, full offline check).

### Deferred / Future Phase (Post-v1)

- **Phase 5 — Advanced Features (`DEFERRED / FUTURE`):**
  - Strictly out of scope for v1 offline-first delivery. Covers Supabase Auth + deterministic local-profile `userId` claiming, cloud backup & multi-device sync (`sync.service.ts` + PostgreSQL + TanStack Query), cross-device export/import, isolated external calendar import (Google Calendar without auto-duplication), home screen widgets, advanced statistics, natural language input, and drag-and-drop calendar rescheduling.
