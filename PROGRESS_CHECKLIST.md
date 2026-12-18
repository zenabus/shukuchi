# Shukuchi — Phase-by-Phase Implementation Checklist

**Product Plan:** `plan.md` (Version 1.0)  
**Architecture Baseline:** `docs/architecture-baseline.md`  
**Agent Roster & Ownership:** `.agents/agents/README.md`  
**UI Consistency Rules:** `.agents/rules/ui-consistency.md`

### Status Legend
- `[ ]` Not started
- `[x]` Completed and verified by independent QA / UI Review gate

---

## Phase 1 — Foundation and Design System *(Active · Offline-First)*

> **Goal (`plan.md` Sec 7):** Functioning offline-first application foundation with navigation, dual themes, reusable UI primitives, SQLite + Drizzle 13-table schema, categories/event types, and basic CRUD.

### 1.1 Expo & Project Setup (`system-architect`)
- [x] Initialize Expo SDK 58 + TypeScript project with strict `tsconfig.json` and `plan.md` Section 6 directory structure (`app/`, `src/components/`, `src/features/`, `src/database/`, `src/services/`, `src/stores/`, `src/hooks/`, `src/utils/`, `src/constants/`, `src/types/`).
- [x] Configure `app.json`, `package.json`, and `eas.json` (development/preview profiles for physical Android & iOS testing).
- [x] Install and configure core dependencies: Expo Router, NativeWind, Lucide React Native, React Native Reanimated, React Native Gesture Handler, Expo SQLite, Drizzle ORM, Expo SecureStore, Zustand, TanStack Query, React Hook Form, Zod, `date-fns`, Expo Notifications, Victory Native.
- [x] Define shared TypeScript domain models (`src/types/`), event-type constants (`src/constants/`), UUID/timezone/tabular formatters (`src/utils/`), Zustand app-state stores (`src/stores/`), and stubbed `src/services/sync.service.ts` interface (offline no-op in v1).

### 1.2 Navigation & Theme Foundation (`system-architect` + `design-system-ui-engineer`)
- [x] Configure root layout (`app/_layout.tsx`) with GestureHandlerRootView, SafeAreaProvider, QueryClientProvider, theme hydration, and non-blocking database initialization.
- [x] Configure 5-tab Expo Router layout (`app/(tabs)/_layout.tsx`) with exact tabs and order: `Home` (`index.tsx`), `Calendar` (`calendar.tsx`), `Tasks` (`tasks.tsx`), `Payments` (`payments.tsx`), `Settings` (`settings.tsx`).
- [x] Register stack/modal routes: `app/events/[id].tsx`, `app/events/create.tsx`, `app/categories/`, `app/medications/`, `app/meetings/`, `app/birthdays/`.
- [x] Implement Dark-first theme (`#171A24` Midnight canvas, `#9B8AFB` Violet, `#76C9AE` Mint, `#F0B96F` Amber) and Light mode parity in NativeWind config and theme tokens (`ui-consistency.md`).

### 1.3 Reusable UI Component Library (`design-system-ui-engineer`)
- [x] Build core UI primitives (`src/components/ui/`): rounded cards (`rounded-2xl`, 1px subtle border), solid action buttons (no outline-only action buttons), tonal/solid status pills, accessible icon-only buttons (`44x44` hit target, `accessibilityLabel`, tooltip/hint), `tabular-nums` typography helpers, empty/error state components.
- [x] Build shared form primitives (`src/components/forms/`) integrated with React Hook Form + Zod (text input, currency input, date/time/all-day picker, recurrence rule picker, multi-reminder offset selector).
- [x] Implement persistent floating `+` Quick-Add FAB and animated Quick-Add menu shell (`Reanimated`) supporting: Event, Reminder, Medicine Schedule, Payment, Meeting, and Birthday.

### 1.4 SQLite + Drizzle 13-Table Database & Repositories (`database-engineer`)
- [x] Configure `Expo SQLite` + `Drizzle ORM` connection (`src/database/database.ts`), migration runner (`src/database/migrations/`), and `Expo SecureStore` local profile ID initialization (documenting optional `SQLCipher` native build hook).
- [x] Implement Drizzle schemas (`src/database/schema/`) for all 13 tables with UUID PKs, `userId` account-ready hook, UTC/calendar-date conventions, and sync metadata (`deletedAt`, `syncStatus`, `version`):
  - [x] `events`, `categories`, `recurrence_rules`, `event_occurrences`, `reminders`, `notification_logs`
  - [x] `medications`, `medication_logs`, `payments`, `payment_logs`, `contacts`, `event_contacts`, `settings`
- [x] Implement typed repositories (`src/database/repositories/`) enforcing the **Uniform Occurrence Invariant** (even `once` events materialize 1 `event_occurrences` row) and non-overwriting history.

### 1.5 Categories, Settings & Basic CRUD (`system-architect` + `database-engineer` + `schedule-notification-engineer` + `design-system-ui-engineer`)
- [x] Define the 7 canonical event types (`medicine`, `payment`, `meeting`, `birthday`, `reminder`, `personal`, `work`) in `src/constants/` (`system-architect`) and seed default system categories & initial `settings` row via `src/database/migrations/` (`database-engineer`) with paired Lucide icons + colors.
- [x] Build **Custom Categories management (`app/categories/`)** to create, edit, and color-code custom categories (`schedule-notification-engineer`).
- [x] Implement basic repository/service-backed Event CRUD (`src/features/events/`, `app/events/create.tsx`, `app/events/[id].tsx`) (`schedule-notification-engineer`).
- [x] Build `app/(tabs)/settings.tsx` with Dark/Light/System theme switch, active timezone & currency preferences, and offline-first status info (`design-system-ui-engineer`).

### 1.6 Phase 1 Verification Gate (`qa-ui-reviewer`)
- [x] Verify app boots 100% offline with zero network calls and zero direct SQLite queries from UI components.
- [x] Verify all 13 tables migrate cleanly, all 7 event types & 5 tabs match spec, and `.agents/rules/ui-consistency.md` passes (dark/light parity, no outline-only action buttons, accessible icon buttons).

---

## Phase 2 — Calendar and Event Management *(Active · Offline-First)*

> **Goal (`plan.md` Sec 7):** Fully functional offline-first scheduling application with multi-view calendar, combinable filters, Global Search, RRULE-inspired recurrence, General Reminders (`Tasks` tab), Home Daily Briefing, and Overdue Detection.

### 2.1 RRULE-Inspired Recurrence Engine (`schedule-notification-engineer`)
- [x] Implement `src/services/recurrence.service.ts` using `date-fns` supporting `once`, `daily`, `every_x_days`, `weekly`, `monthly`, `every_x_months`, `yearly`, and `custom` frequencies.
- [x] Support start date, optional end date ("repeat until"), `maxOccurrences` count, selected weekdays, and monthly ordinal/day rules (e.g., 15th, 31st month-end clamping, last Friday, Feb 29 leap-year handling).
- [x] Implement single-occurrence exception handling (`isException = true` for skipping or rescheduling one instance) and standardized *"This occurrence only"* vs. *"This and future / entire series"* confirmation prompt without overwriting historical logs.
- [x] Implement event completion and cancellation flows updating `event_occurrences` without erasing past history.

### 2.2 Calendar Service, Unified Event Lifecycle & Global Search (`schedule-notification-engineer`)
- [x] Implement `src/services/calendar.service.ts` with local `[startOfDay, endOfDay]` -> UTC window queries for timed events and `YYYY-MM-DD` matching for `isAllDay = true` events, deterministically sorting all-day items before timed items across timezones and DST.
- [x] Implement **Overdue Detection** logic identifying missed/unpaid/incomplete past occurrences (`payment`, `reminder`, `medicine`).
- [x] Implement **Global Search** aggregation in `calendar.service.ts` searching across events, medications, payments, and contacts (`people`).
- [x] Wire full Event Creation & Editing (`app/events/create.tsx`, `app/events/[id].tsx`) with React Hook Form + Zod validation and recurrence/reminder configuration.

### 2.3 Multi-View Calendar & Inline Filters (`calendar-dashboard-engineer`)
- [x] Build **Monthly calendar view** (`app/(tabs)/calendar.tsx`, `src/features/calendar/`, `src/components/calendar/`) with color-coded event-type indicators per day.
- [x] Build **Weekly and Daily views** alongside **Agenda/list chronological view**.
- [x] Build **inline combinable filter bar** directly inside the Calendar screen (`All`, `Medicine`, `Payments`, `Meetings`, `Birthdays`, `Reminders`, `Personal`, `Work`) supporting multi-select combinations (e.g., `Medicine` + `Meetings`) and `All` reset.

### 2.4 Home Daily Briefing, Smart Overview & Search UI (`calendar-dashboard-engineer`)
- [x] Build **Home tab (`app/(tabs)/index.tsx`)** featuring greeting header (`Shukuchi` / time-of-day greeting), **Daily Briefing** (`MONDAY · DAILY BRIEFING` / *"Your day ahead."*), **Smart Overview** KPI cards (`tabular-nums` counts for appointments, payments due, medicine reminders, overdue items), and today's chronological priorities.
- [x] Build **Global Search UI** accessible from Home/Calendar displaying grouped results for events, payments, medicines, and contacts.

### 2.5 Module 6: General Reminders & Unified `Tasks` Tab (`schedule-notification-engineer` + `specialized-modules-engineer`)
- [x] Implement Module 6 (`General Reminders`) logic & UI (`src/features/reminders/`): custom reminders, follow-up reminders, to-do items, important deadlines, repeating tasks, priority levels (`low`/`medium`/`high`), and completion tracking.
- [x] Build unified **`Tasks` tab shell (`app/(tabs)/tasks.tsx`)** composing exported reminder components from `src/features/reminders/` alongside daily scheduled medication checklist slots (ready for Phase 4 medication actions).

### 2.6 Phase 2 Verification Gate (`qa-ui-reviewer`)
- [x] Unit-test recurrence edge cases (31st month-end clamping, last Friday, Feb 29 leap year, DST spring/fall boundaries, all-day `YYYY-MM-DD` non-shifting across UTC offsets).
- [x] Verify single-occurrence reschedule/skip leaves history intact, combinable filters + Global Search return accurate results, and UI rules hold across Month/Week/Day/Agenda, Home, and Tasks.

---

## Phase 3 — Notification System *(Active · Offline-First)*

> **Goal (`plan.md` Sec 7):** Reliable local reminder system built on `expo-notifications`, independent of UI, with bounded scheduling horizon, tracked IDs, actions, snooze, and physical Android verification.

### 3.1 Independent Notification Service & Horizon (`schedule-notification-engineer`)
- [x] Implement `src/services/notification.service.ts` over `expo-notifications`, decoupled from React UI components.
- [x] Implement configurable **scheduling horizon** (from `settings.notificationHorizonDays`) reading upcoming `event_occurrences` + `reminders` from repositories and scheduling a bounded rolling window.
- [x] Support **multiple reminders per event** (e.g., 7 days / 3 days / 1 day before, or custom minute/hour offsets) and **recurring notifications** tied to materialized `event_occurrences`.

### 3.2 Notification Tracking, Snooze & Reconciliation (`schedule-notification-engineer`)
- [x] Persist every scheduled `deviceNotificationId` in `notification_logs` linked to `occurrenceId` and `reminderId`.
- [x] Implement **cancel and reschedule** flows whenever events, occurrences, recurrence rules, or reminders are edited, completed, skipped, or cancelled.
- [x] Implement **app-launch & foreground reconciliation** (`src/hooks/`) to replenish the rolling window and detect notifications missed while device was off.
- [x] Implement **Notification Actions** & **Snooze** (`Taken`, `Remind me later` / `Snooze`, `Mark Paid` / `Complete`) updating occurrence/log state and scheduling snoozed follow-up notifications.

### 3.3 Permissions, History UI & Physical Android Verification (`schedule-notification-engineer` + `design-system-ui-engineer` + `qa-ui-reviewer`)
- [x] Build **Notification History view** (inspecting `notification_logs` scheduled/fired/actioned records) and **Permission Management** section in `app/(tabs)/settings.tsx` (notification permission status, Android exact-alarm capability check, battery optimization guidance).
- [ ] Execute physical Android device verification using EAS development/preview build (not Expo Go alone):
  - [ ] Exact-alarm behavior (`SCHEDULE_EXACT_ALARM` on Android 12+).
  - [ ] OS battery optimization / Doze delivery checks.
  - [ ] Device reboot survival and post-reboot reconciliation check.

---

## Phase 4 — Specialized Modules *(Active · Offline-First)*

> **Goal (`plan.md` Sec 7):** Complete offline-first personal life management application with Medicine, Payments, Meetings, Important Dates, Insights, and Local Backup & Restore.

### 4.1 Module 2: Medicine Tracker & Medication Insights (`specialized-modules-engineer`)
- [x] Build Medication creation, editing, and detail routes (`app/medications/`, `src/features/medications/`): medicine name & description, dosage & instructions, scheduled intake times, start/end dates, daily/weekly/custom recurrence, and refill threshold reminders.
- [x] Implement **non-prescriptive** per-occurrence intake logging (`taken`, `skipped`, `missed`) writing immutable `medication_logs` rows (strictly no automated clinical/catch-up dosing logic).
- [x] Integrate daily medicine checklist into unified **`Tasks` tab (`app/(tabs)/tasks.tsx`)** and medication notifications (`Taken` / `Remind me later`).
- [x] Build **Medication History** & **Medication Insights** (adherence rate & trends using `Victory Native` charts).

### 4.2 Module 3: Payments & Subscriptions (`specialized-modules-engineer`)
- [x] Build **`Payments` tab (`app/(tabs)/payments.tsx`)** and domain workflows (`src/features/payments/`): utilities (electricity, water, internet, rent), credit cards, loans & installments, monthly subscriptions, and one-time upcoming payments.
- [x] Support amount, currency (`tabular-nums`), billing type, due date, and `paid` / `unpaid` / `overdue` tracking tied to `event_occurrences` and immutable `payment_logs`.
- [x] Build **Payment History** view and **Spending Overview** (monthly recurring & upcoming payment summary with `Victory Native` visualization).

### 4.3 Module 4: Meetings & Appointments (`specialized-modules-engineer`)
- [x] Build Meetings routes & feature views (`app/meetings/`, `src/features/meetings/`): title, description, physical location or launchable online meeting link, start/end time, preparation notes, and multiple reminders.
- [x] Implement `contacts` & `event_contacts` participant management (link/create/edit attendees with phone/email/notes) and **Meeting History** view.

### 4.4 Module 5: Important Dates (`specialized-modules-engineer`)
- [x] Build Important Dates routes & feature views (`app/birthdays/`, `src/features/birthdays/`): birthdays, anniversaries, holidays, special occasions, and custom yearly recurring events.
- [x] Enforce calendar-date (`YYYY-MM-DD`, `isAllDay = true`) storage so dates never shift across timezones, with configurable **advance reminders** (7 days, 3 days, 1 day) and optional notes & gift ideas.

### 4.5 Local Backup & Restore (`database-engineer` + `design-system-ui-engineer`)
- [x] Implement full-database local **Backup & Restore** serialization/validation engine (`database-engineer`) covering all 13 tables, schema version checks, and optional encrypted export key handling via `Expo SecureStore`.
- [x] Expose Backup & Restore actions in `app/(tabs)/settings.tsx` (`design-system-ui-engineer`) and verify `src/services/sync.service.ts` remains cleanly stubbed for Phase 5.

### 4.6 Phase 4 Verification Gate (`qa-ui-reviewer`)
- [x] Verify end-to-end offline flows across all 6 modules, non-overwriting history for `medication_logs` and `payment_logs`, non-prescriptive medication guardrails, Backup & Restore round-trip integrity, and full `.agents/rules/ui-consistency.md` compliance across all screens.

---

## Phase 5 — Advanced Features *(DEFERRED / FUTURE — Post-v1)*

> **STATUS BANNER: `DEFERRED / FUTURE — Post-v1 (Do not implement in offline-first v1 release)`**  
> **Rule:** None of the items below are required for or implemented during the v1 offline-first release (Phases 1–4). Keep v1 schemas, UUIDs, `userId` conventions, and `sync.service.ts` boundaries ready so Phase 5 attaches cleanly later (`plan.md` Sections 1, 7, 8, 9).

### 5.1 Cloud Backend, Auth & Multi-Device Sync *(Deferred)*
- [ ] **Supabase Authentication & Account Claiming:** Sign-in/sign-up flows and deterministic local migration remapping v1 `localProfileId` records in all syncable tables to `auth.uid()`.
- [ ] **Cloud Backup & Multi-Device Synchronization:** Activate `src/services/sync.service.ts` with PostgreSQL + TanStack Query, incremental delta sync via `updatedAt` / `deletedAt` / `syncStatus` / `version`, and conflict resolution.
- [ ] **Cloud Data Export & Cross-Device Import:** Multi-device encrypted backup sync and portable export formats.

### 5.2 External Integrations & Native Extensions *(Deferred)*
- [ ] **External Calendar Integrations (Google Calendar):** Import/view external events as a separate, isolated source — never auto-duplicating events between Shukuchi and Google Calendar (`plan.md` Sec 9).
- [ ] **Home Screen Widgets:** Native iOS/Android widgets showing upcoming schedules and daily priorities without opening the app.

### 5.3 Advanced UX & Intelligence *(Deferred)*
- [ ] **Natural Language Input:** Smart event/payment parser (e.g., *"Pay internet bill every 15th"*).
- [ ] **Drag-and-Drop Calendar Rescheduling:** Interactive drag-and-drop occurrence rescheduling in Week/Day/Month views (honoring single-occurrence vs. series rules).
- [ ] **Advanced Statistics & Insights:** Cross-module long-term analytics beyond v1 Spending Overview and Medication Insights.
