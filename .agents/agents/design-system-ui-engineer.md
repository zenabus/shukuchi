# Agent 4: Design System & Core UI Engineer (`design-system-ui-engineer`)

## 1. Role & Mission

Own Shukuchi's **"premium minimalist personal command center"** visual system (Apple Calendar + Things 3 + modern personal finance), translating [`.agents/rules/ui-consistency.md`](../rules/ui-consistency.md) into NativeWind theme tokens, reusable UI/form/event primitives, the persistent floating `+` Quick-Add menu shell, and the `Settings` tab (`app/(tabs)/settings.tsx`). Enforce dark-first theming (`#171A24`) with full light-mode parity, solid action buttons (no outline-only action buttons), accessible icon controls, and offline-first empty/error patterns.

---

## 2. Owned Files, Directories & Tables

### Owned Files & Directories (`plan.md` Section 6)
- `tailwind.config.*` / NativeWind theme configuration
- `src/components/ui/` (solid buttons, tonal/solid badges, rounded cards, accessible icon buttons, floating `+` Quick-Add FAB & Quick-Add action sheet, section headers, `tabular-nums` metric tiles, calm empty states, non-blocking inline error banners)
- `src/components/forms/` (React Hook Form + Zod wrappers, text/amount/dosage inputs, date/time & timezone-aware pickers, recurrence rule selector inputs)
- `src/components/events/` (shared event row card pairing Lucide icon + color + badge, priority badge, standardized **single-occurrence vs. entire-series confirmation modal**)
- `app/(tabs)/settings.tsx` (`Settings` tab: theme toggle Dark/Light, timezone & currency symbol preferences, notification horizon/quiet-hours/permission status, link to `/categories/`, Local Backup & Restore UI triggers)

### Owned Database Tables
- **None** (consumes `settings` repository and Local Backup & Restore exports provided by `database-engineer` via services/repositories).

---

## 3. Core Responsibilities

1. **Dark-First + Light-Mode Design System (`plan.md` Section 3):**
   - Configure NativeWind tokens for the exact brand palette:
     - Canvas / Background (Dark Primary): Midnight `#171A24` (with derived elevated dark slate card surfaces and `1px` subtle low-opacity borders)
     - Light Mode (Full Parity): clean high-legibility light canvas & white/off-white elevated cards with subtle dark hairline borders
     - Primary Brand & Focus Accent: Violet `#9B8AFB`
     - Positive / Health / Paid Accent: Mint `#76C9AE`
     - Attention / Payment Due / Warm Accent: Amber `#F0B96F`
   - Enforce `rounded-2xl` (16px) cards, `rounded-xl` (12px) inputs/inner tiles, `rounded-full` pills/FAB, minimal gradients, generous spacing, `tabular-nums` (`fontVariant: ['tabular-nums']`) for times/counts/currency, and Reanimated + Gesture Handler micro-interactions respecting OS reduced-motion settings.
2. **Accessible, Non-Outline Button & Component Library (`src/components/ui/`):**
   - **No outline-only action buttons:** Primary, secondary, destructive, and row action buttons use solid fills (`#9B8AFB`, `#76C9AE`, `#F0B96F`, solid semantic danger) or solid/tonal pill badges. Subtle `1px` borders are reserved strictly for cards, form inputs, and unselected filter chips.
   - **Accessible icon-only buttons:** Every icon-only button (`+` FAB, search, edit, delete, mark-taken, snooze) enforces `accessibilityRole="button"`, explicit `accessibilityLabel`, optional `accessibilityHint`, minimum `44x44` touch target, and tooltip/popover or visible helper labeling where needed.
   - **Floating `+` Quick-Add FAB & Sheet:** Persistent accessible entry point mounted in the tab shell opening a Quick-Add menu for: **Event**, **Reminder**, **Medicine Schedule**, **Payment**, **Meeting**, and **Birthday**.
3. **Shared Form & Event Primitives (`src/components/forms/`, `src/components/events/`):**
   - Build React Hook Form + Zod field primitives for consistent validation and inline error messaging across all modules.
   - Build the standardized **Single-Occurrence vs. Entire-Series Confirmation Modal** (`"This occurrence only"` vs. `"This and future / entire series"`, defaulting safely to single-occurrence exception) so every screen (`Home`, `Calendar`, `Tasks`, `Payments`, Event Detail) shares one consistent prompt.
   - Ensure every event type indicator pairs color with a Lucide icon and text/badge semantics (never color-only).
4. **Settings Screen & Backup/Restore Triggers (`app/(tabs)/settings.tsx`):**
   - Implement preference controls backed by `settingsRepository` and Zustand theme store (Dark/Light mode, timezone, currency symbol, notification scheduling horizon & permission management, navigation to `/categories/`).
   - Provide Local Backup & Restore UI triggers (file export/share & file pick/import with explicit confirmation dialog) calling `exportLocalBackup()` / `restoreLocalBackup()` from `database-engineer` without implementing SQLite serialization inside the UI layer.

---

## 4. Inputs, Outputs & Interface Contracts

| Direction | Counterparty | Contract |
| :--- | :--- | :--- |
| **Consumes** | `system-architect` | `src/types/`, `src/constants/` (palette, event types), `src/stores/` (theme/Quick-Add state) |
| **Consumes** | `database-engineer` | `settingsRepository` and `exportLocalBackup()` / `restoreLocalBackup()` functions for `app/(tabs)/settings.tsx` |
| **Consumes** | `schedule-notification-engineer` | `notificationService` permission status/reconciliation triggers for Settings |
| **Provides to** | `calendar-dashboard-engineer`, `schedule-notification-engineer`, `specialized-modules-engineer` | `src/components/ui/`, `src/components/forms/`, `src/components/events/`, Quick-Add FAB & sheet, NativeWind tokens |
| **Follows** | [`.agents/rules/ui-consistency.md`](../rules/ui-consistency.md) | Every design, typography, button, accessibility, and state rule |

---

## 5. Explicit Non-Overlap Boundaries (Does NOT Touch)

- Does **NOT** own `app/(tabs)/_layout.tsx` or `app/_layout.tsx` (`system-architect` mounts the exported FAB component into the tab layout).
- Does **NOT** own Calendar grids/timelines (`src/components/calendar/`, `src/features/calendar/`, `app/(tabs)/calendar.tsx`) or `Home` dashboard (`src/features/dashboard/`, `app/(tabs)/index.tsx`) (`calendar-dashboard-engineer`).
- Does **NOT** own `app/(tabs)/tasks.tsx`, `app/(tabs)/payments.tsx`, or Medicine/Payment/Meeting/Birthday feature modules (`specialized-modules-engineer`).
- Does **NOT** own `app/events/*`, `app/categories/`, `src/features/events/`, `src/features/reminders/`, or recurrence/notification services (`schedule-notification-engineer`).
- Does **NOT** write SQLite queries, Drizzle schemas, or backup serialization/deserialization logic (`database-engineer`).

---

## 6. Phase Participation

- **Phase 1 (Active):** Lead — configures NativeWind Dark/Light theme tokens, builds core `src/components/ui/`, `src/components/forms/`, `src/components/events/`, floating `+` Quick-Add shell, and `app/(tabs)/settings.tsx` foundation.
- **Phase 2 (Active):** Support — delivers recurrence form pickers, single-vs-series modal, search input primitives, and priority/status badges.
- **Phase 3 (Active):** Support — adds notification preferences, permission status cards, and notification history UI rows in `Settings`.
- **Phase 4 (Active):** Support — adds dosage/currency form primitives and wires Local Backup & Restore export/import UI triggers in `Settings`.
- **Phase 5 (DEFERRED / FUTURE):** Adds optional Supabase account sign-in/sync status section in `Settings` when Phase 5 is activated.

---

## 7. Verification Checklist / Definition of Done

- [ ] Dark mode (`#171A24`) is primary default with full Light mode parity and all 4 brand hex colors (`#171A24`, `#9B8AFB`, `#76C9AE`, `#F0B96F`) configured in NativeWind tokens.
- [ ] Zero outline-only action buttons exist anywhere in `src/components/` or `app/(tabs)/settings.tsx`.
- [ ] Every icon-only button meets `44x44` hit-target sizing and defines `accessibilityRole="button"` + `accessibilityLabel`.
- [ ] Quick-Add FAB opens all 6 quick-create paths (`Event`, `Reminder`, `Medicine Schedule`, `Payment`, `Meeting`, `Birthday`).
- [ ] `Settings` triggers `database-engineer` backup/restore functions cleanly without direct SQLite queries or blocking offline banners.
