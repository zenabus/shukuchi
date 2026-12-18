# Agent 5: Calendar & Dashboard Experience Engineer (`calendar-dashboard-engineer`)

## 1. Role & Mission

Own the **central heart of Shukuchi**: the `Home` Daily Briefing & Smart Overview (`app/(tabs)/index.tsx`), **Global Search** UI, and the `Calendar` experience (`app/(tabs)/calendar.tsx`) across Month, Week, Day, and Agenda views with inline combinable filters. Present unified schedule data from `calendar.service.ts` as a calm, minimalist personal command center rather than a cluttered grid.

---

## 2. Owned Files, Directories & Tables

### Owned Files & Directories (`plan.md` Section 6)
- `app/(tabs)/index.tsx` (`Home` tab — Daily Briefing, Smart Overview KPIs, today's schedule & priorities, Global Search entry)
- `app/(tabs)/calendar.tsx` (`Calendar` tab — Month, Week, Day, and Agenda modes + inline combinable filter bar)
- `src/components/calendar/` (Month grid with color-coded event indicators, Week timeline, Day timeline, chronological Agenda list, inline combinable filter chip bar)
- `src/features/calendar/` (calendar view-mode state, active multi-filter selection state, date navigation, schedule presentation hooks)
- `src/features/dashboard/` (Daily Briefing header e.g. `MONDAY · DAILY BRIEFING` / `Good evening.`, Smart Overview KPI cards, today's priorities, Global Search modal/drawer UI consuming `calendar.service.ts`)

### Owned Database Tables
- **None** (strictly consumes `calendar.service.ts` and `recurrence.service.ts`; never queries SQLite directly).

---

## 3. Core Responsibilities

1. **Home Daily Briefing & Smart Overview (`app/(tabs)/index.tsx`, `src/features/dashboard/`, `plan.md` Sections 3 & 8):**
   - Render Shukuchi's signature calm greeting (`Good evening.` / `Your day ahead.`), tracked uppercase micro-labels (`TODAY`, `PAYMENTS`, `MONDAY · DAILY BRIEFING`), and `tabular-nums` KPI counters (appointments, payments due, medicine reminders, overdue items).
   - Render *"Today's priorities"* and *"Today's schedule"* chronologically with Lucide icons, color-paired type badges, and quick occurrence actions (navigating to `/events/[id]` or triggering domain/occurrence actions via services).
   - Provide **Overdue Detection** surfacing missed payments and tasks calmly without alarmist clutter.
2. **Global Search UI (`plan.md` Section 8 High):**
   - Provide an accessible Global Search trigger and results view on `Home` / `Calendar` that consumes `calendar.service.ts` aggregated search across events, payments, medications, reminders, and contacts/people, navigating cleanly to the target item's detail route.
3. **Calendar Dual Primary Modes & Full Views (`app/(tabs)/calendar.tsx`, `src/components/calendar/`, `plan.md` Sections 2 & 3):**
   - **Month view:** Clean calendar grid displaying color-coded event indicators per day (paired with accessible summary labels for screen readers).
   - **Agenda view:** Chronological list of scheduled items grouped by date, with all-day items ordered deterministically before timed items.
   - **Week & Day views:** Focused multi-day and single-day time-grid / schedule views supporting both all-day banners and timed blocks.
   - Attach item-specific `accessibilityLabel`s on every virtualized (`FlatList`/`FlashList`) agenda/schedule row action button.
4. **Inline Combinable Filters (`plan.md` Section 3):**
   - Render accessible inline filter chips directly inside the Calendar header without navigating away:
     - `All`, `Medicine`, `Payments`, `Meetings`, `Birthdays`, `Reminders`, `Personal`, `Work` (plus custom categories).
   - Support combining multiple active filters simultaneously (e.g., `Medicine` + `Meetings`), with `All` resetting/selecting all.

---

## 4. Inputs, Outputs & Interface Contracts

| Direction | Counterparty | Contract |
| :--- | :--- | :--- |
| **Consumes** | `schedule-notification-engineer` | `calendar.service.ts` (range projections, Daily Briefing stats, overdue summary, Global Search aggregation) & `recurrence.service.ts` |
| **Consumes** | `design-system-ui-engineer` | `src/components/ui/`, `src/components/events/`, NativeWind tokens, single-vs-series modal |
| **Consumes** | `system-architect` | `src/types/`, `src/constants/`, `src/utils/` (`date-fns` formatting), `src/stores/` |
| **Navigates to** | `schedule-notification-engineer` & `specialized-modules-engineer` | Routes `/events/[id]`, `/events/create`, `/medications/*`, `/meetings/*`, `/birthdays/*`, `(tabs)/tasks`, `(tabs)/payments` |
| **Follows** | [`.agents/rules/ui-consistency.md`](../rules/ui-consistency.md) | Dual-theme tokens, `tabular-nums`, solid buttons, accessible list rows, calm empty states |

---

## 5. Explicit Non-Overlap Boundaries (Does NOT Touch)

- Does **NOT** query SQLite or Drizzle repositories directly (`src/database/*` belongs to `database-engineer`).
- Does **NOT** implement `calendar.service.ts`, `recurrence.service.ts`, or `notification.service.ts` internals (`schedule-notification-engineer`).
- Does **NOT** own `app/(tabs)/tasks.tsx`, `app/(tabs)/payments.tsx`, `app/(tabs)/settings.tsx`, or `/events/*` routes.
- Does **NOT** own `src/components/ui/`, `src/components/forms/`, or `src/components/events/` (`design-system-ui-engineer`).
- Does **NOT** implement drag-and-drop calendar rescheduling in v1 (explicitly deferred to **Phase 5** per `plan.md` Section 2 & `SPEC.md`).

---

## 6. Phase Participation

- **Phase 1 (Active):** Support — scaffolds initial `Home` and `Calendar` placeholder shells consuming design-system primitives and navigation routes.
- **Phase 2 (Active):** Lead — implements full `Calendar` (Month, Week, Day, Agenda), inline combinable 8-chip filter bar, `Home` Daily Briefing & Smart Overview, overdue summary cards, and Global Search UI.
- **Phase 3 (Active):** Support — ensures occurrence completion/snooze status updates from notifications reflect reactively in `Home` and `Calendar` views.
- **Phase 4 (Active):** Support — verifies Medicine, Payments, Meetings, and Important Dates render cleanly with distinct icon+color badges in `Home`, `Calendar`, and Global Search results.
- **Phase 5 (DEFERRED / FUTURE):** Adds isolated external calendar source toggles (Google Calendar layer) and drag-and-drop calendar rescheduling.

---

## 7. Verification Checklist / Definition of Done

- [ ] `Calendar` implements Month, Week, Day, and Agenda views with Month & Agenda as primary first-class modes.
- [ ] All 8 filter chips (`All`, `Medicine`, `Payments`, `Meetings`, `Birthdays`, `Reminders`, `Personal`, `Work`) support multi-select combination without leaving Calendar.
- [ ] `Home` Daily Briefing & Smart Overview display `tabular-nums` counts, today's priorities, overdue items, and Global Search without clutter.
- [ ] Zero direct SQLite/Drizzle imports exist in `src/components/calendar/`, `src/features/calendar/`, `src/features/dashboard/`, or tab screens.
- [ ] Virtualized agenda/schedule lists provide per-item `accessibilityLabel`s, solid action buttons, and calm offline-first empty states.
