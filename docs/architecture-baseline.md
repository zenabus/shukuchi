# Shukuchi — Architecture & Offline-First Baseline

**Document Status:** Baseline Preparation Artifact (R1)  
**Source Authorities:** `plan.md` (Version 1.0, Sections 1–11) · `PROGRESS_CHECKLIST.md` · `.agents/agents/README.md` · `.agents/rules/ui-consistency.md`

---

## 1. Product Vision & Foundational Decisions

**Shukuchi.** (*"YOUR LIFE, IN MOTION."*) is an offline-first personal life management mobile application built with React Native and Expo SDK 58. Rather than isolating calendar events, medication reminders, bills, meetings, birthdays, and to-dos into six disconnected mini-apps, Shukuchi unifies everything around one central architectural principle (`plan.md` Introduction & Section 11):

> **"Everything that requires your attention becomes an event, schedule, or reminder."**

### 1.1 Pre-Development Decisions (`plan.md` Section 11)

| Decision Area | v1 Baseline Commitment | Future Evolution (Phase 5) |
| :--- | :--- | :--- |
| **Target Scope** | **Personal-use v1**, single primary local profile on device | **User-account-ready** schemas, UUIDs, and deterministic `userId` claiming for multi-user / multi-device use |
| **Data Authority** | **Offline-first with Expo SQLite + Drizzle ORM** as the primary source of truth | **Supabase + PostgreSQL** added as an optional cloud backup & sync layer (strictly deferred; never required in v1) |
| **Visual Direction** | **Dark-first** premium minimalist command center (`#171A24`, `#9B8AFB`, `#76C9AE`, `#F0B96F`) with full **Light mode** parity | Preserved across themes, widgets, and future surfaces (see `.agents/rules/ui-consistency.md`) |
| **Scheduling Core** | **Unified `events` engine** powering Calendar, Home Daily Briefing, Tasks, Payments, and local Notifications | External calendar integrations (e.g., Google Calendar) mapped as separate non-duplicating sources |

---

## 2. Six Core Modules & Unified `events` System

### 2.1 Six Core Modules (`plan.md` Section 2)

All six modules read and write through the shared unified `events` core and specialized extension tables:

1. **Calendar & Schedule** *(Central Hub)*: Monthly, weekly, daily, and chronological agenda/list views; all-day and timed events; recurring schedules; color-coded event types; combinable inline filters (`All`, `Medicine`, `Payments`, `Meetings`, `Birthdays`, `Reminders`, `Personal`, `Work`); drag-and-drop rescheduling deferred to Phase 5.
2. **Medicine Tracker**: Medicine name & description, dosage & instructions, scheduled intake times, start/end dates, daily/weekly/custom recurrence, per-occurrence `taken` / `skipped` / `missed` status, non-overwriting medication history, refill reminders, and adherence insights (strictly non-prescriptive).
3. **Payments & Subscriptions**: Utilities (electricity, water, internet, rent), credit cards, loans & installments, monthly subscriptions, one-time upcoming payments, amount, currency, due date, `paid` / `unpaid` / `overdue` tracking, payment history, and monthly spending overview — intentionally focused on obligations without becoming a full budgeting suite.
4. **Meetings & Appointments**: Title & description, physical location or online meeting link, participants & contact details (`contacts`, `event_contacts`), start/end time, preparation notes, multiple reminders, and meeting history.
5. **Important Dates**: Birthdays, anniversaries, holidays, special occasions, custom yearly recurring events, advance reminders (e.g., 7 days, 3 days, 1 day), and optional notes & gift ideas.
6. **General Reminders**: Custom reminders, follow-up reminders, to-do items, important deadlines, repeating tasks, priority levels, and completion tracking (surfaced alongside daily medication tasks in the `Tasks` tab).

### 2.2 Seven Event Types & Common `Event` Model (`plan.md` Section 5)

Every record in the unified schedule carries one of the seven canonical event types:

- `"medicine"`
- `"payment"`
- `"meeting"`
- `"birthday"`
- `"reminder"`
- `"personal"`
- `"work"`

Canonical TypeScript shape (`plan.md` Section 5, extended with v1 account/sync readiness hooks):

```ts
export type EventType =
  | "medicine"
  | "payment"
  | "meeting"
  | "birthday"
  | "reminder"
  | "personal"
  | "work";

export type EventStatus = "scheduled" | "completed" | "cancelled";

export type Event = {
  id: string;                 // UUID v4
  userId: string;             // Local profile UUID in v1; remapped to Supabase auth.uid() in Phase 5
  title: string;
  description?: string;
  type: EventType;
  categoryId?: string;        // References categories.id (system or user-created custom category)
  startAt: string;            // Timed: UTC ISO-8601; All-day (isAllDay=true): YYYY-MM-DD calendar date
  endAt?: string;             // Timed: UTC ISO-8601; All-day: YYYY-MM-DD inclusive/boundary calendar date
  isAllDay: boolean;
  recurrenceRuleId?: string;  // References recurrence_rules.id
  priority?: "low" | "medium" | "high"; // Used by General Reminders / tasks
  status: EventStatus;
  createdAt: string;          // UTC ISO-8601
  updatedAt: string;          // UTC ISO-8601
  deletedAt?: string | null;  // Tombstone for future Phase 5 sync
  syncStatus: "local" | "pending" | "synced";
  version: number;            // Monotonic revision counter for conflict detection in Phase 5
};
```

> **Note on `Reminder configuration`:** In `plan.md` Section 5, events support multiple reminder offsets. Rather than embedding an unstructured JSON blob on `events`, reminder configurations live in the normalized `reminders` table linked to `eventId` (with optional occurrence-level overrides).

---

## 3. Offline-First Persistence, Account-Ready Hooks & Sync Boundary

### 3.1 Local Source of Truth
- **Expo SQLite + Drizzle ORM** is the authoritative data store on device.
- Every create, edit, reschedule, skip, payment mark-paid, medication mark-taken, search, and notification reconciliation operation executes **100% offline** with zero network calls.
- The UI must never present blocking offline banners, network-dependent loading gates, or disabled CRUD forms in v1.

### 3.2 User-Account-Ready Schema Conventions (Personal v1 -> Phase 5 Multi-Device)
To support personal single-user use immediately while keeping PostgreSQL migration frictionless:

1. **Globally Unique UUID Primary Keys:** Every entity in all 13 tables uses a client-generated UUID v4 string (`id`), eliminating auto-increment ID collisions during future cross-device merges.
2. **Local-Default `userId` Ownership Column:** All user-owned syncable tables carry a non-null `userId` text column initialized in v1 to a deterministic or generated `localProfileId` persisted in `settings` / `Expo SecureStore` (e.g., `"local-default"` or a local profile UUID).
   - **Phase 5 Claiming & Remapping Contract:** When a user first authenticates with Supabase in Phase 5, an atomic local migration transaction remaps all records where `userId = localProfileId` to the authenticated `auth.uid()`, marks them `syncStatus = "pending"`, and records `lastSyncedAt` upon upload.
3. **Sync Metadata Hooks:** Syncable tables include:
   - `updatedAt` (UTC ISO-8601)
   - `deletedAt` (nullable UTC ISO-8601 soft-delete tombstone so deletions propagate across devices without losing audit integrity)
   - `syncStatus` (`"local" | "pending" | "synced"`, defaulting to `"local"` in v1)
   - `lastSyncedAt` (nullable UTC ISO-8601) and `version` (integer, incremented on local mutation)
4. **Stubbed Sync Service Interface (`src/services/sync.service.ts`):**
   - Exposes a clean interface (`getSyncState()`, `enqueuePendingChanges()`, `claimLocalProfileForAccount(authUid)`, `syncNow()`) implemented as a safe offline no-op in Phases 1–4.
   - Repositories update `updatedAt`, `syncStatus`, and `version` consistently so Phase 5 cloud sync attaches to `sync.service.ts` + TanStack Query without rewriting UI screens or repositories.

---

## 4. Timestamps, Timezones & Mixed Day-Boundary Specification

Shukuchi enforces strict separation between **instants in time** and **floating calendar dates** (`plan.md` Section 5 #2):

### 4.1 Storage Rules
1. **Audit & Timed Event Fields (`createdAt`, `updatedAt`, `deletedAt`, `paidAt`, `takenAt`, timed `startAt`, timed `endAt`):**
   - Stored as **UTC ISO-8601 strings** (e.g., `"2026-12-15T00:00:00.000Z"`).
   - Display formatting converts from UTC into the user's active timezone stored in `settings.timezone` (defaulting to device IANA timezone, e.g., `"Asia/Manila"`).
2. **All-Day Events (`isAllDay = true`):**
   - Birthdays, anniversaries, holidays, and date-only bills/reminders are stored as **calendar date strings (`YYYY-MM-DD`)** in `startDate` / `startAt` (e.g., `"2026-01-20"`), **never** as UTC midnight instants (`2026-01-20T00:00:00.000Z`).
   - Reason: A UTC midnight timestamp shifts backward to January 19 in negative UTC offsets (or forward/backward across DST transitions), causing birthdays and due dates to appear on the wrong day.

### 4.2 Local Day & Range Query Semantics (`calendar.service.ts` & Repositories)
When querying items for a local calendar day `D` (`YYYY-MM-DD`) or date range `[D_start, D_end]` in the user's active timezone `TZ`:

1. **Timed Window Calculation:** Convert local `[startOfDay(D_start, TZ), endOfDay(D_end, TZ)]` via `date-fns` / timezone helpers into exact UTC bounds `[utcRangeStart, utcRangeEnd]`.
2. **Dual-Predicate Query on `event_occurrences`:**
   - **All-day branch (`isAllDay = true`):** Match `occurrenceDate >= D_start AND occurrenceDate <= D_end` directly using calendar-date string comparison.
   - **Timed branch (`isAllDay = false`):** Match `(occurrenceStartAt <= utcRangeEnd AND COALESCE(occurrenceEndAt, occurrenceStartAt) >= utcRangeStart)`.
   - Exclude soft-deleted rows (`deletedAt IS NULL`).
3. **Deterministic Mixed Sorting (Across Timezones & DST):**
   - Within any single day bucket `D`:
     1. **All-day occurrences first** (`isAllDay = true`), sorted by `type` priority / `title` ascending.
     2. **Timed occurrences next** (`isAllDay = false`), sorted by `occurrenceStartAt` UTC ascending, tie-broken by `title` ascending and `id` ascending.
   - During DST "spring forward" or "fall back" days, converting local day boundaries to UTC bounds ensures events are never duplicated or dropped, and UTC chronological ordering remains unambiguous.

---

## 5. Thirteen-Table Database Schema Specification (`plan.md` Section 5)

All 13 tables reside in `src/database/schema/` managed by Drizzle ORM over Expo SQLite.

| # | Table | Responsibility | Key Columns & Relationships |
| :-: | :--- | :--- | :--- |
| 1 | `events` | Common calendar & schedule records | `id` (UUID PK), `userId`, `title`, `description`, `type` (7 enum values), `categoryId` (FK -> `categories.id`), `startAt`, `endAt`, `isAllDay`, `recurrenceRuleId` (FK -> `recurrence_rules.id`), `priority`, `status` (`scheduled\|completed\|cancelled`), `createdAt`, `updatedAt`, `deletedAt`, `syncStatus`, `version` |
| 2 | `categories` | System & user-created custom categories | `id` (UUID PK), `userId`, `name`, `colorHex`, `iconName`, `isSystem` (bool), `sortOrder`, `createdAt`, `updatedAt`, `deletedAt`, `syncStatus` |
| 3 | `recurrence_rules` | RRULE-inspired schedule templates | `id` (UUID PK), `userId`, `frequency` (`once\|daily\|every_x_days\|weekly\|monthly\|every_x_months\|yearly\|custom`), `interval` (int >= 1), `weekdaysMask` / `weekdaysJson` (e.g. `[1,3]`), `monthlyMode` (`day_of_month\|nth_weekday\|last_weekday`), `dayOfMonth` (1–31), `weekdayOfMonth` (weekday + ordinal e.g. `-1` for last Friday), `startsOn` (`YYYY-MM-DD` / UTC), `endsOn` (nullable), `maxOccurrences` (nullable int), `timezone`, `createdAt`, `updatedAt`, `deletedAt`, `syncStatus` |
| 4 | `event_occurrences` | Materialized individual instances | `id` (UUID PK), `userId`, `eventId` (FK -> `events.id`), `recurrenceRuleId` (nullable FK), `occurrenceDate` (`YYYY-MM-DD` local date), `startAt` (UTC ISO or `YYYY-MM-DD`), `endAt`, `isAllDay`, `isException` (bool), `isSkipped` (bool), `overrideTitle`, `overrideNotes`, `status` (`scheduled\|completed\|cancelled\|skipped\|missed\|overdue`), `completedAt`, `createdAt`, `updatedAt`, `deletedAt`, `syncStatus` |
| 5 | `reminders` | Multi-offset reminder rules per event | `id` (UUID PK), `userId`, `eventId` (FK -> `events.id`), `occurrenceId` (nullable FK -> `event_occurrences.id` for per-instance snooze/override), `offsetMinutes` (int, e.g. `0`, `15`, `60`, `1440` = 1d, `4320` = 3d, `10080` = 7d), `triggerType` (`relative\|absolute`), `absoluteTriggerAt` (nullable UTC ISO), `isEnabled`, `createdAt`, `updatedAt`, `deletedAt`, `syncStatus` |
| 6 | `notification_logs` | Tracked local notification IDs & audit | `id` (UUID PK), `userId`, `occurrenceId` (FK -> `event_occurrences.id`), `reminderId` (nullable FK -> `reminders.id`), `deviceNotificationId` (Expo notification identifier), `scheduledFor` (UTC ISO), `deliveredAt`, `actionTaken` (`none\|dismissed\|taken\|snoozed\|opened`), `snoozedUntil`, `status` (`scheduled\|cancelled\|fired\|reconciled\|failed`), `createdAt`, `updatedAt` |
| 7 | `medications` | Medicine-specific metadata | `id` (UUID PK), `userId`, `eventId` (unique FK -> `events.id`), `medicineName`, `dosage` (e.g. `"500 mg"`), `instructions` (e.g. `"After breakfast"`), `refillThreshold` (nullable int), `remainingUnits` (nullable int), `refillReminderEnabled` (bool), `startDate`, `endDate`, `createdAt`, `updatedAt`, `deletedAt`, `syncStatus` |
| 8 | `medication_logs` | Non-overwriting intake history | `id` (UUID PK), `userId`, `medicationId` (FK -> `medications.id`), `occurrenceId` (FK -> `event_occurrences.id`), `status` (`taken\|skipped\|missed`), `loggedAt` (UTC ISO), `notes`, `createdAt`, `updatedAt`, `deletedAt`, `syncStatus` |
| 9 | `payments` | Payment & subscription definitions | `id` (UUID PK), `userId`, `eventId` (unique FK -> `events.id`), `amount` (integer minor units or decimal-safe numeric), `currency` (e.g. `"PHP"`), `billingKind` (`utility\|credit_card\|loan\|subscription\|one_time`), `payeeName`, `isRecurring`, `autopayNote`, `createdAt`, `updatedAt`, `deletedAt`, `syncStatus` |
| 10 | `payment_logs` | Per-occurrence payment records | `id` (UUID PK), `userId`, `paymentId` (FK -> `payments.id`), `occurrenceId` (FK -> `event_occurrences.id`), `expectedAmount`, `paidAmount`, `currency`, `status` (`unpaid\|paid\|overdue\|skipped`), `paidAt` (nullable UTC ISO), `referenceNote`, `createdAt`, `updatedAt`, `deletedAt`, `syncStatus` |
| 11 | `contacts` | People linked to meetings/birthdays | `id` (UUID PK), `userId`, `fullName`, `phone`, `email`, `relationship` / `role`, `notes` (e.g., gift ideas for Important Dates), `createdAt`, `updatedAt`, `deletedAt`, `syncStatus` |
| 12 | `event_contacts` | Join table linking events & contacts | `id` (UUID PK), `userId`, `eventId` (FK -> `events.id`), `contactId` (FK -> `contacts.id`), `participantRole` (`attendee\|organizer\|honoree`), `createdAt`, `deletedAt`, `syncStatus` |
| 13 | `settings` | Device & user preferences | `id` (UUID PK), `localProfileId` (UUID), `linkedAuthUid` (nullable, Phase 5), `themeMode` (`dark\|light\|system`, default `"dark"`), `timezone` (IANA string), `currencyCode` (default `"PHP"`), `currencySymbol` (default `"₱"`), `notificationHorizonDays` (int, default `14`–`30`), `defaultSnoozeMinutes` (int, default `15`), `dailyBriefingEnabled` (bool), `appLockEnabled` (bool), `lastBackupAt`, `lastSyncedAt`, `updatedAt` |

**Meeting-Specific Fields:** Meetings & Appointments use `events` (`title`, `description`, `startAt`, `endAt`) + `contacts`/`event_contacts` for participants, plus optional structured fields (`location`, `meetingUrl`, `preparationNotes`) either as dedicated columns on `events` or a typed extension record cleanly mapped by the repository without adding a 14th table outside the 13-table spec.

---

## 6. Recurrence Engine & Uniform Occurrence Invariant

### 6.1 Separation of Rules from Occurrences
`recurrence_rules` holds the schedule formula; `event_occurrences` holds concrete scheduled instances.

- **Uniform Occurrence Invariant:** Even non-recurring (`frequency = "once"`) events **must materialize a single `event_occurrences` row** upon creation. Because every event has at least one `event_occurrences` row:
  - `notification_logs`, `medication_logs`, and `payment_logs` always reference a non-null `occurrenceId`.
  - Calendar queries, overdue checks, snoozes, and completions operate uniformly over `event_occurrences` without split null-join logic.

### 6.2 RRULE-Inspired Edge-Case Handling (`plan.md` Section 4 & Section 9)
`src/services/recurrence.service.ts` uses `date-fns` and explicit calendar arithmetic (never naive `+ 30 days` or `+ 365 days` increments):

- **Frequencies Supported:** `once`, `daily`, `every_x_days`, `weekly`, `monthly`, `every_x_months`, `yearly`, `custom` (e.g., Tue + Thu).
- **Bounds:** Start date, optional end date ("repeat until"), or `maxOccurrences` count.
- **Month-End Clamping:** A monthly bill on the **31st** clamps safely to the last day of shorter months (Feb 28/29, Apr 30) and restores to the 31st in 31-day months (e.g., Mar 31) rather than drifting permanently to the 28th.
- **Ordinal Weekday Rules:** Supports patterns such as *"last Friday of every month"* or *"2nd Tuesday"*.
- **Leap Year Handling:** Yearly events on Feb 29 follow a deterministic non-leap-year policy (Feb 28 in non-leap years, Feb 29 in leap years).
- **Single-Occurrence Exceptions:** Rescheduling, skipping, or editing a single occurrence updates only that `event_occurrences` row (`isException = true`), leaving sibling and historical occurrences intact.
- **Series vs. Instance Mutation Policy:** Edits to a recurring event present an explicit user choice: *"This occurrence only"* (updates single `event_occurrences` row) vs. *"This and future / entire series"* (updates rule/future unlogged occurrences while preserving past completed/paid/taken records).
- **Non-Overwriting History:** Marking a payment `paid` or medication `taken`/`skipped`/`missed` records an immutable log entry (`payment_logs` / `medication_logs`) tied to that `occurrenceId`. Historical records are never overwritten when future rules change.

---

## 7. Local Notification Engine (`notification.service.ts`)

`src/services/notification.service.ts` operates independently of UI components using `expo-notifications`:

1. **Bounded Scheduling Horizon:** Reads `settings.notificationHorizonDays` (e.g., 14–30 days ahead) and schedules only upcoming `event_occurrences` + `reminders` within `[now, now + horizon]`. Never queues hundreds/thousands of distant notifications at once.
2. **Rolling Replenishment & Reconciliation:** Reconciles device-scheduled notifications against SQLite `notification_logs` on:
   - App launch / foreground resume (`AppState`)
   - Event, occurrence, reminder, or setting mutation
   - Notification action responses (`Taken`, `Snooze`, `Remind me later`)
3. **Tracked Notification IDs:** Every scheduled notification stores its `deviceNotificationId` in `notification_logs`. When an event is edited, rescheduled, snoozed, completed, or cancelled, outdated notifications are cancelled cleanly by tracked ID before new ones are scheduled.
4. **Notification Actions:** Supports interactive actions (e.g., `Taken` -> logs `medication_logs` + marks occurrence `completed`; `Remind me later` / `Snooze` -> schedules snoozed reminder offset and logs action).
5. **Android Physical-Device Verification Requirements (`plan.md` Section 4 & 9):**
   - Expo Go alone is insufficient for production alarm reliability.
   - Must validate on physical Android hardware (EAS development/preview builds):
     - Exact alarm permissions (`SCHEDULE_EXACT_ALARM` / Android 12+ behavior and graceful inexact fallback + Settings prompt if denied)
     - OS battery optimization / Doze mode impact (clear user guidance in Settings)
     - Notification survival and app-launch reconciliation after **device reboot**

---

## 8. Layered Architecture & Project Structure (`plan.md` Section 6)

### 8.1 Strict Dependency Flow

```
app/ (Expo Router Screens) & src/features/ (Feature UI)
        │  calls hooks / services / stores (NEVER SQLite directly)
        ▼
src/services/ (Business Logic: recurrence, calendar, notification, sync stub)
        │  calls typed repository methods
        ▼
src/database/repositories/ (Drizzle Queries & Transactions)
        │
        ▼
src/database/schema/ & Expo SQLite (Local Source of Truth)
```

### 8.2 Section 6 Directory Map & Ownership

```text
shukuchi/
├── app/
│   ├── (tabs)/
│   │   ├── index.tsx        # Home tab (Daily Briefing & Smart Overview)
│   │   ├── calendar.tsx     # Calendar tab (Month, Week, Day, Agenda + inline filters)
│   │   ├── tasks.tsx        # Tasks tab (Module 6 General Reminders + daily medicine checklist)
│   │   ├── payments.tsx     # Payments tab (Bills, subscriptions, overdue, spending overview)
│   │   └── settings.tsx     # Settings tab (Theme, timezone, currency, permissions, backup/restore)
│   ├── events/
│   │   ├── [id].tsx         # Unified Event Detail & occurrence exception controls
│   │   └── create.tsx       # Unified Event Creation / Quick-Add target
│   ├── medications/         # Dedicated Medicine Tracker screens & insights
│   ├── meetings/            # Dedicated Meetings & Contacts screens
│   ├── birthdays/           # Dedicated Important Dates & gift-note screens
│   └── categories/          # Custom Categories management (create/edit colors & icons)
├── src/
│   ├── components/
│   │   ├── ui/              # Theme-aware primitives (solid buttons, cards, badges, FAB, tooltips)
│   │   ├── calendar/        # Reusable Month/Week/Day/Agenda calendar primitives
│   │   ├── events/          # Shared event cards, type badges, recurrence prompt modal
│   │   └── forms/           # React Hook Form + Zod inputs, date/time/recurrence pickers
│   ├── features/            # dashboard/, calendar/, events/, medications/, payments/, meetings/, birthdays/, reminders/
│   ├── database/            # database.ts, schema/, migrations/, repositories/
│   ├── services/            # notification.service.ts, recurrence.service.ts, calendar.service.ts, sync.service.ts
│   ├── stores/              # Zustand client state (theme, active filters, quick-add modal)
│   ├── hooks/               # App-wide hooks (boot reconciliation, theme, reduced motion)
│   ├── utils/               # Date/timezone helpers, currency/tabular formatters, UUID generator
│   ├── constants/           # Theme palette tokens, 7 event types metadata, default categories
│   └── types/               # Shared domain & DTO TypeScript definitions
├── assets/
├── app.json
└── package.json
```

---

## 9. Complete Tech Stack Inventory (`plan.md` Sections 1 & 10)

| Layer | Technology | Role in Shukuchi |
| :--- | :--- | :--- |
| **Framework & Language** | React Native, Expo SDK 58, TypeScript | Cross-platform mobile runtime & strict static typing |
| **Navigation** | Expo Router | File-based routing, `(tabs)` shell, stack & modal routes |
| **Styling & UI** | NativeWind + Custom component library | Dark-first `#171A24` + Light mode design tokens & reusable primitives |
| **Icons & Motion** | Lucide React Native, React Native Reanimated, React Native Gesture Handler | Paired icons, smooth transitions, accessible touch gestures |
| **Calendar & Charts** | Custom calendar components or React Native Calendars; Victory Native | Calendar grids/agenda; Spending Overview & Medication Adherence insights |
| **Local Database** | Expo SQLite + Drizzle ORM | Offline-first relational source of truth, typed schema & migrations |
| **Secrets & Local Security** | Expo SecureStore | Local profile ID, app lock preferences, backup encryption key/passphrase storage |
| **State & Async** | Zustand + TanStack Query | Zustand for UI/app state; TanStack Query for async query cache & future Phase 5 sync |
| **Forms & Validation** | React Hook Form + Zod | Schema-validated forms across all 6 modules |
| **Date Math** | `date-fns` | Calendar arithmetic, RRULE expansion, timezone-safe formatting |
| **Notifications** | Expo Notifications | Local scheduled reminders, horizon replenishment, action categories |
| **Builds** | EAS Build | Development & production Android/iOS builds for real-device verification |
| **Future Cloud (Phase 5)** | Supabase + PostgreSQL | Strictly deferred post-v1 auth, cloud backup, and multi-device sync |

---

## 10. Privacy, Security & Technical Guardrails

### 10.1 Privacy & Local Data Protection (`plan.md` Section 5 #6)
- Health (medications), financial (payments), and personal appointment data reside strictly on-device in v1.
- **Sensitive Keys:** Store local profile identifiers, PIN/biometric lock flags, and backup key material in **`Expo SecureStore`** (never plaintext `AsyncStorage`).
- **Optional SQLCipher Database Encryption:** `Expo SQLite` supports `SQLCipher` encryption, subject to custom native build (`EAS Build` / prebuild) requirements and platform compatibility constraints (not available in standard Expo Go). Architecture treats SQLCipher integration as an optional build-time hardening layer behind `src/database/database.ts`.
- **Local Backup & Restore (v1 High-Priority Feature):** Phase 4 includes local JSON / encrypted backup export and restore with schema-version validation inside `src/database/` and a trigger in `app/(tabs)/settings.tsx`.

### 10.2 Non-Negotiable Technical Guardrails (`plan.md` Sections 8 & 9)
1. **Non-Prescriptive Medication Tracking:** Shukuchi logs user-configured schedules and user-reported intake (`taken`, `skipped`, `missed`). It must **never** prescribe dosages, diagnose conditions, or compute clinical catch-up dosing after a missed dose.
2. **External Calendar Isolation (Phase 5):** Google Calendar / external calendars are treated as a separate read/mapped source so native Shukuchi events are never silently duplicated across providers.
3. **Section 8 Feature Readiness:** Architecture explicitly supports Quick Add, Global Search (`calendar.service.ts` cross-module search), Smart Overview / Daily Briefing (`Home`), Snooze, Overdue Detection, Custom Categories (`app/categories/`), Local Backup & Restore, Spending Overview, and Medication Insights in v1 (Phases 1–4), while deferring Calendar Integration, Home Screen Widgets, Natural Language Input, and Drag-and-Drop Rescheduling to Phase 5.

---

## 11. Preparation Artifacts Cross-Reference Index

- **Implementation Progress Checklist:** `PROGRESS_CHECKLIST.md`
- **UI Consistency Rules:** `.agents/rules/ui-consistency.md`
- **Project-Local Agent Roster:** `.agents/agents/README.md`
  - `.agents/agents/system-architect.md`
  - `.agents/agents/database-engineer.md`
  - `.agents/agents/schedule-notification-engineer.md`
  - `.agents/agents/design-system-ui-engineer.md`
  - `.agents/agents/calendar-dashboard-engineer.md`
  - `.agents/agents/specialized-modules-engineer.md`
  - `.agents/agents/qa-ui-reviewer.md`
