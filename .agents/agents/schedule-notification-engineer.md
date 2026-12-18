# Agent 3: Recurrence, Unified Event & Notification Engineer (`schedule-notification-engineer`)

## 1. Role & Mission

Own the **core scheduling brain** of Shukuchi: the RRULE-inspired Recurrence Engine (`recurrence.service.ts`), the unified Calendar & Global Search Aggregation Service (`calendar.service.ts`), the independent Local Notification Engine (`notification.service.ts`), unified event creation/detail workflows (`/events/*`), custom category management (`/categories/`), and the General Reminders module (`src/features/reminders/`).

---

## 2. Owned Files, Directories & Tables

### Owned Files & Directories (`plan.md` Section 6)
- `src/services/recurrence.service.ts`
- `src/services/calendar.service.ts` (unified schedule projection, Daily Briefing aggregation, overdue detection, **Global Search cross-module query aggregation**)
- `src/services/notification.service.ts` (`expo-notifications` engine, rolling horizon, cancel/reschedule, actions, launch reconciliation)
- `src/features/events/` (unified event form state, occurrence exception handlers, reminder offset selector)
- `src/features/reminders/` (Module 6: General Reminders & To-Dos components and hooks exported for `Tasks` tab composition)
- `app/events/create.tsx`
- `app/events/[id].tsx`
- `app/categories/` (custom categories & colors CRUD routes)

### Primary Tables Consumed (via `database-engineer` repositories)
- `events`, `categories`, `recurrence_rules`, `event_occurrences`, `reminders`, `notification_logs` (plus read aggregation across `medications`, `payments`, `contacts`/`event_contacts` inside `calendar.service.ts` for Daily Briefing and Global Search).

---

## 3. Core Responsibilities

1. **RRULE-Inspired Recurrence Engine (`recurrence.service.ts`, `plan.md` Sections 4 & 9):**
   - Support all frequencies: `once`, `daily`, `every X days`, `weekly` (selected weekdays), `monthly` (day-of-month e.g. 15th with month-end clamping 31st -> 28th/29th/30th, or ordinal weekday e.g. *last Friday*), `every X months`, `yearly` (leap-year safe), and `custom`.
   - Support `startDate`, optional `endDate` / repeat-until date, repeat `count`, and single-occurrence exceptions (skip or reschedule one occurrence).
   - Enforce the **Uniform Occurrence Invariant**: materialize a single `event_occurrences` row even for `once` events, and materialize occurrences within an expanding horizon for recurring rules without mutating past/completed occurrences.
2. **Unified Calendar Projection, Overdue Detection & Global Search (`calendar.service.ts`):**
   - Merge timed events (converted via user timezone `[startOfDay, endOfDay]` -> UTC) and all-day events (`YYYY-MM-DD` match) with deterministic sorting (all-day items before timed items) across DST transitions.
   - Compute Daily Briefing & Smart Overview counts (today's appointments, payments due, medicine reminders, overdue items, priorities) and filterable schedule views across all 7 event types + custom categories.
   - Implement **Global Search** query aggregation across events, payments, medications, reminders, and contacts/people.
   - Implement **Overdue Detection** across unpaid/past-due payments, missed/overdue tasks, and past-due scheduled items without overwriting history.
3. **Independent Local Notification Engine (`notification.service.ts`, `plan.md` Sections 4 & 9):**
   - Read upcoming `event_occurrences` + `reminders` from repositories within a **configurable scheduling horizon** (e.g., 14–30 days; never scheduling thousands of distant future notifications).
   - Support multiple reminders per event (e.g., 7d/3d/1d for birthdays, custom offsets for meetings/payments/medicine).
   - Persist device notification identifiers in `notification_logs` so edits/cancellations cancel outdated OS notifications before rescheduling.
   - Implement notification action handlers (`Taken`, `Snooze` / `Remind me later`, `Mark Paid` / `Complete`), permission checks (including Android `SCHEDULE_EXACT_ALARM` guidance), notification history queries, and full reconciliation on app launch/foreground.
4. **Unified Event Workflows, Custom Categories & General Reminders:**
   - Implement `/events/create` and `/events/[id]` supporting recurring single-occurrence vs. entire-series prompts (defaulting safely to single-occurrence exception).
   - Implement `/categories/` for custom categories & colors (`plan.md` Section 8 High).
   - Implement Module 6 (`src/features/reminders/`): custom reminders, follow-up reminders, to-do items, important deadlines, repeating tasks, priority levels, completion tracking — exporting clean components/hooks for `specialized-modules-engineer` to compose in `app/(tabs)/tasks.tsx`.

---

## 4. Inputs, Outputs & Interface Contracts

| Direction | Counterparty | Contract |
| :--- | :--- | :--- |
| **Consumes** | `database-engineer` | Typed repositories for events, occurrences, rules, reminders, notification logs, categories, and search projections |
| **Consumes** | `design-system-ui-engineer` | Reusable UI/form/event primitives (`src/components/ui/`, `src/components/forms/`, `src/components/events/` including single-vs-series modal) |
| **Provides to** | `calendar-dashboard-engineer` | `calendar.service.ts` APIs (range schedule, Daily Briefing stats, Global Search results, filter helpers) |
| **Provides to** | `specialized-modules-engineer` | Unified event/recurrence creation & exception APIs, `notification.service.ts` scheduling hooks, and exported `src/features/reminders/` components/hooks for `app/(tabs)/tasks.tsx` |
| **Provides to** | `system-architect` | `reconcileNotifications()` hook invoked on app launch/foreground in `app/_layout.tsx` / `src/hooks/` |

---

## 5. Explicit Non-Overlap Boundaries (Does NOT Touch)

- Does **NOT** define Drizzle schemas, write SQLite migrations, or expose raw SQLite queries (`database-engineer`).
- Does **NOT** own `app/(tabs)/tasks.tsx` route file (`specialized-modules-engineer` owns the `Tasks` tab shell and composes `src/features/reminders/` exports).
- Does **NOT** own `app/(tabs)/index.tsx`, `app/(tabs)/calendar.tsx`, `src/components/calendar/`, `src/features/calendar/`, or `src/features/dashboard/` (`calendar-dashboard-engineer`).
- Does **NOT** build specialized UI for Medicine, Payments, Meetings, or Birthdays (`specialized-modules-engineer`).
- Does **NOT** build shared design-system primitives or `app/(tabs)/settings.tsx` (`design-system-ui-engineer`).

---

## 6. Phase Participation

- **Phase 1 (Active):** Core — implements custom category management (`app/categories/`) and basic repository-backed event CRUD routes.
- **Phase 2 (Active):** Lead — delivers `recurrence.service.ts`, `calendar.service.ts` (projections, Global Search aggregation, overdue detection), unified `/events/create` & `/events/[id]`, single-vs-series exception flows, and `src/features/reminders/` (Module 6).
- **Phase 3 (Active):** Lead — delivers `notification.service.ts` (horizon scheduling, multiple reminders, recurring notifications, Taken/Snooze actions, `notification_logs` reconciliation, notification history, Android permission flow).
- **Phase 4 (Active):** Support — ensures Medicine, Payments, Meetings, and Important Dates anchor cleanly onto unified `events`, `event_occurrences`, and `notification.service.ts` actions.
- **Phase 5 (DEFERRED / FUTURE):** Extends `calendar.service.ts` to read isolated external calendar sources (Google Calendar) without auto-duplicating native events, and integrates natural-language parser outputs.

---

## 7. Verification Checklist / Definition of Done

- [ ] Recurrence engine handles month-end clamping (31st -> Feb 28/29 / Apr 30), "last Friday", leap years, `endDate`/`count`, and single-occurrence exceptions without mutating historical occurrences.
- [ ] Non-recurring (`once`) events materialize a single `event_occurrences` row on creation.
- [ ] `calendar.service.ts` sorts all-day (`YYYY-MM-DD`) events deterministically before timed UTC events across timezone/DST changes and powers Global Search across all modules.
- [ ] `notification.service.ts` honors the configurable scheduling horizon, tracks IDs in `notification_logs`, cancels stale notifications on edit/delete, and reconciles cleanly on app launch.
- [ ] `src/features/reminders/` exports clean, documented components/hooks consumed by `app/(tabs)/tasks.tsx` with zero direct SQLite access.
