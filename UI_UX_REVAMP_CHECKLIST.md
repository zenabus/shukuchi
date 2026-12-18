# Shukuchi Abyssal — UI/UX Revamp Checklist

**Visual Direction:** Shukuchi Abyssal (Deep Obsidian `#071016` + Electric Cyan `#22D3EE` Dark Default / Glacier `#F4F8FA` + Deep Teal-Cyan `#0E7490` Light Parity)  
**Scope:** Full End-to-End UI/UX Revamp (Phase by Phase)  
**Governance:** Offline-first SQLite/Drizzle · Zero outline-only action buttons · Accessible icon buttons (`>= 44x44` + tooltip) · Mandatory `tabular-nums` · Paired color + Lucide icon + text semantics

### Status Legend
- `[ ]` Not started
- `[/]` In progress
- `[x]` Completed & verified (`typecheck` + `lint` + UI review)

---

## Phase 1 — Abyssal Design System, Theme Parity & Core UI Primitives
- [x] Update `tailwind.config.js` with `abyss` (dark) and `glacier` (light) surface scales and semantic color tokens.
- [x] Overhaul `src/constants/theme.ts` with WCAG AA Dark/Light palettes and export `useAppTheme()` helper hook.
- [x] Extend `src/constants/eventTypes.ts` with theme-aware dark/light colors, tints, and Lucide icon mappings for all 7 event types.
- [x] Update `app.json` notification accent color (`#22D3EE`) and sync `.agents/rules/ui-consistency.md` with Shukuchi Abyssal tokens.
- [x] Add human-readable date/time & relative formatting helpers in `src/utils/date.ts` (eliminate all raw ISO timestamps).
- [x] Upgrade core primitives (`Button`, `Card`, `StatusPill`, `IconButton` with long-press tooltip, `EmptyState` with icon badge, `FormField` with focus ring).
- [x] Create new shared primitives (`EventTypeIcon`, `ScreenHeader`, `SegmentedControl`, `EventRowCard`, `SkeletonCard`, `ToastProvider`, `ConfirmSheet`, `RecurrenceScopeSheet`).
- [x] Update `app/_layout.tsx` with `ToastProvider`, Abyssal/Glacier root background, and graceful `dbError` recovery UI.
- [x] **Phase 1 Gate:** Run `npm run typecheck`, `npm run lint`, verify Dark/Light contrast & zero outline buttons, commit clean checkpoint.

---

## Phase 2 — Navigation Shell, Tab Bar Polish & Smart NLP Quick-Add Sheet
- [x] Restyle 5-tab bar in `app/(tabs)/_layout.tsx` (`Home`, `Calendar`, `Tasks`, `Payments` with `Wallet` icon, `Settings`) using Abyssal/Glacier tokens and active indicator.
- [x] Revamp `src/components/ui/FloatingQuickAdd.tsx` into a dimmed-backdrop Quick-Add Bottom Sheet with Reanimated spring motion (`useReducedMotion()` compliant).
- [x] Wire live Natural Language Quick-Add bar (`src/services/nlp.service.ts`) inside Quick-Add Sheet with live parsed chips and 1-tap create / customize flow.
- [x] Render the 6 module creation options (`Event`, `Reminder`, `Medicine Schedule`, `Payment`, `Meeting`, `Birthday`) in a color-coded 2×3 icon tile grid.
- [x] Add `ScreenHeader` with working Back navigation to all stack screens (`events/[id]`, `medications`, `meetings`, `birthdays`, `categories`).
- [x] **Phase 2 Gate:** Run `npm run typecheck`, `npm run lint`, verify navigation & Quick-Add animations, commit clean checkpoint.

---

## Phase 3 — Home Daily Briefing, Actionable Global Search & Overdue Center
- [x] Revamp `app/(tabs)/index.tsx` Daily Briefing Hero (contextual greeting, tracked micro-label, formatted date, daily completion progress bar).
- [x] Upgrade Global Search to render tappable, grouped live search results (Events, Medications, Payments, Contacts) + clear (`X`) button + zero-result state.
- [x] Upgrade 2×2 Smart Overview KPI Grid (`Meetings`, `Payments Due`, `Medicines`, `Overdue`) with `tabular-nums`, Lucide icon badges, currency formatting, and tap navigation.
- [x] Add horizontal **Quick Modules** shortcut strip (`Medications`, `Meetings`, `Birthdays`, `Categories`) so every screen is 1 tap away.
- [x] Add actionable **Attention Required (Overdue)** section with inline `Complete` and `Move to Today` controls.
- [x] Replace static Today's Priorities cards with interactive `EventRowCard` items (tap-to-detail + one-tap complete + Toast feedback).
- [x] **Phase 3 Gate:** Run `npm run typecheck`, `npm run lint`, verify Home flows & search navigation, commit clean checkpoint.

---

## Phase 4 — Interactive Multi-View Calendar & Full Event Create/Edit/Detail Lifecycle
- [x] Add range and upcoming query methods to `src/services/calendar.service.ts` (`getOccurrencesForDateRange`, `getUpcomingOccurrences`).
- [x] Extend `events.repository.ts` & `modules.repository.ts` so creating/editing recurring events materializes occurrences via `recurrence.service.ts` and persists linked `medications`, `payments`, `contacts`, and `reminders` records.
- [x] Expand `src/utils/invalidateEventQueries.ts` to cover all module and range query keys.
- [x] Build `src/components/calendar/MonthGrid.tsx` (7-column grid, month prev/next, `Today` jump pill, multi-type event dots + `+N` overflow, accessible labels).
- [x] Build `src/components/calendar/WeekStrip.tsx` (7-day horizontal date selector with event dots).
- [x] Build `src/components/calendar/DayTimeline.tsx` (pinned All-Day strip + hourly schedule grid + current-time indicator).
- [x] Build `src/components/calendar/CalendarFilterBar.tsx` (inline combinable 8-chip filter bar with Lucide icons + semantic active fills + custom categories).
- [x] Revamp `app/(tabs)/calendar.tsx` wiring `SegmentedControl` (`Month` · `Week` · `Day` · `Agenda`), interactive `selectedDate`, and `EventRowCard`.
- [x] Revamp `app/events/create.tsx` (Create + Edit support, `KeyboardAvoidingView`, NLP smart-fill bar, Priority picker, Recurrence rule selector, Reminder offset selector, and dynamic fields for Medicine, Payment, Meeting, and Birthday).
- [x] Revamp `app/events/[id].tsx` (hero card, formatted schedule/recurrence, `Edit` action, `Complete` / `Skip` / `Reschedule` with `RecurrenceScopeSheet`, occurrence history, and `ConfirmSheet` before Delete).
- [x] **Phase 4 Gate:** Run `npm run typecheck`, `npm run lint`, verify all 4 calendar views + full CRUD & recurrence flows, commit clean checkpoint.

---

## Phase 5 — Tasks Checklist & Payments Financial Overview
- [x] Revamp `app/(tabs)/tasks.tsx` with `SegmentedControl` (`Today`, `Overdue`, `Upcoming`, `Completed`) and daily completion progress header.
- [x] Build tactile checklist cards for General Reminders (priority indicator, animated check, snooze/reschedule) and Daily Medicine Schedule (`Taken` / `Skip`, strictly non-prescriptive).
- [x] Revamp `app/(tabs)/payments.tsx` with Monthly Financial Hero (`Due This Month`, `Paid This Month`, `Overdue` in user's configured currency + `tabular-nums`).
- [x] Integrate **SVG Spending Overview** (`react-native-svg` donut ring + top obligations bar breakdown, avoiding Skia peer-dependency mismatch) styled in Shukuchi Abyssal tokens.
- [x] Upgrade Payment cards (payee monogram, due countdown, Auto-Pay badge, Paid/Upcoming/Overdue state preventing duplicate accidental logs) + chronological **Payment History** ledger.
- [x] **Phase 5 Gate:** Run `npm run typecheck`, `npm run lint`, verify Tasks & Payments flows + chart rendering, commit clean checkpoint.

---

## Phase 6 — Specialized Modules & Settings Polish
- [x] Revamp `app/medications/index.tsx` (7-day adherence summary, low-stock refill alerts, `Taken`/`Skip` with Toast feedback, intake history log).
- [x] Revamp `app/meetings/index.tsx` (`Today`/`Upcoming` tabs, formatted time ranges, location/link pill, tap-to-detail).
- [x] Revamp `app/birthdays/index.tsx` (monogram avatars, sorted by next upcoming birthday with countdown pills, inline/modal Add Contact & Birthday form).
- [x] Revamp `app/categories/index.tsx` (WCAG-verified color swatch picker, Lucide icon picker grid, edit/delete for custom categories).
- [x] Revamp `app/(tabs)/settings.tsx` into inset-grouped sections: Appearance (`SegmentedControl`), editable Currency/Timezone/Daily Briefing/Horizon preferences, Workspace Modules links, Notifications & History + Test Notification, and JSON Backup Export (`backupService.exportJson()`).
- [x] **Phase 6 Gate:** Run `npm run typecheck`, `npm run lint`, full cross-screen Dark/Light parity & accessibility audit, update Walkthrough artifact, commit final checkpoint.
