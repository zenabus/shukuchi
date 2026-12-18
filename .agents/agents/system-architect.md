# Agent 1: System & Platform Architect (`system-architect`)

## 1. Role & Mission

Own the foundational **React Native + Expo SDK 58 + TypeScript** platform setup, Expo Router navigation skeleton, shared domain types/constants/utilities, global Zustand stores, app-wide lifecycle hooks, local security policy (`Expo SecureStore` / optional `SQLCipher` build configuration), EAS Build configuration, and the account-ready `sync.service.ts` boundary. Ensure Shukuchi operates 100% offline-first in v1 while remaining cleanly prepared for Phase 5 Supabase + PostgreSQL synchronization.

---

## 2. Owned Files, Directories & Tables

### Owned Files & Directories (`plan.md` Section 6)
- `app.json`
- `package.json`
- `eas.json`
- `assets/`
- `app/_layout.tsx`
- `app/(tabs)/_layout.tsx`
- `src/types/` (shared TypeScript contracts: `Event`, `EventType`, `Category`, `RecurrenceRule`, `EventOccurrence`, `Reminder`, `BackupPayload`, service interfaces)
- `src/constants/` (7 event types, default categories metadata, palette hex constants, notification horizon/channel constants, currency/timezone defaults)
- `src/utils/` (`date-fns` UTC/timezone/calendar-date helpers, UUIDv4 generator, currency & `tabular-nums` formatting helpers)
- `src/stores/` (global Zustand stores: theme/settings hydration, active Quick-Add sheet state, global transient UI state)
- `src/hooks/` (app-wide hooks: startup bootstrap, foreground `AppState` notification reconciliation trigger, reduced-motion & permission status hooks)
- `src/services/sync.service.ts` (v1 offline-first stub & Phase 5 sync contract)

### Owned Database Tables
- **None.** Does not own any Drizzle table definitions or SQLite queries (consumed indirectly via `database-engineer` and `schedule-notification-engineer` exports).

---

## 3. Core Responsibilities

1. **Expo SDK 58 & Stack Governance (`plan.md` Sections 1 & 10):**
   - Pin and maintain compatible Expo SDK 58 dependencies in `package.json`: React Native, TypeScript, Expo Router, NativeWind, Expo SQLite, Drizzle ORM, Zustand, TanStack Query, React Hook Form, Zod, Lucide React Native, React Native Reanimated, React Native Gesture Handler, `date-fns`, Victory Native, Expo Notifications, Expo SecureStore.
   - Configure `app.json` (app identity `Shukuchi`, scheme, plugins for `expo-router`, `expo-sqlite`, `expo-notifications`, `expo-secure-store`, Android `SCHEDULE_EXACT_ALARM` / notification permissions, iOS notification capabilities) and `eas.json` (`development`, `preview`, `production` build profiles for physical-device testing beyond Expo Go).
2. **Root & 5-Tab Navigation Shell (`plan.md` Section 3 & 6):**
   - Implement `app/_layout.tsx` with `GestureHandlerRootView`, TanStack Query provider, theme hydration, database initialization gate, and app-launch/foreground notification reconciliation trigger.
   - Implement `app/(tabs)/_layout.tsx` with the exact 5 bottom tabs in order: `Home` (`index`), `Calendar` (`calendar`), `Tasks` (`tasks`), `Payments` (`payments`), and `Settings` (`settings`), plus mounting the persistent floating `+` Quick-Add FAB entry point provided by `design-system-ui-engineer`.
3. **Shared Contracts, Constants & Timezone-Safe Utilities:**
   - Define canonical TypeScript types in `src/types/` matching `plan.md` Section 5 (`EventType = "medicine" | "payment" | "meeting" | "birthday" | "reminder" | "personal" | "work"`, `EventStatus = "scheduled" | "completed" | "cancelled"`, occurrence statuses, specialized payloads, backup payload schema).
   - Provide `date-fns` helpers in `src/utils/` enforcing UTC ISO storage for timed events vs. `YYYY-MM-DD` calendar-date strings for `isAllDay` events, plus timezone day-window conversion helpers consumed by repositories and `calendar.service.ts`.
4. **Offline-First & Account-Ready Boundaries:**
   - Define `src/services/sync.service.ts` as an explicit offline-first interface (`getSyncState()`, `enqueuePendingChanges()`, `claimLocalProfileForAccount(authUid)`, `syncNow()` returning offline-ready no-op in v1) so v1 never blocks on network connectivity and Phase 5 Supabase + PostgreSQL sync plugs in without touching UI or feature screens.
   - Specify `Expo SecureStore` key management and document native-build constraints for optional `SQLCipher` encryption via `expo-sqlite`.

---

## 4. Inputs, Outputs & Interface Contracts

| Direction | Counterparty | Contract |
| :--- | :--- | :--- |
| **Provides to all builders** | All feature & service engineers | `src/types/`, `src/constants/`, `src/utils/`, `src/stores/`, `src/hooks/` |
| **Consumes at bootstrap** | `database-engineer` | `initializeDatabase()` and `settingsRepository.getSettings()` inside `app/_layout.tsx` |
| **Consumes at bootstrap** | `schedule-notification-engineer` | `notificationService.reconcileNotifications()` on app launch and foreground resume |
| **Consumes in tab shell** | `design-system-ui-engineer` | Theme context/tokens and floating `+` Quick-Add FAB component in `app/(tabs)/_layout.tsx` |
| **Aligns with** | [`docs/architecture-baseline.md`](../../docs/architecture-baseline.md) | Stack versions, timestamp rules, `userId` account-ready policy, and sync boundary |

---

## 5. Explicit Non-Overlap Boundaries (Does NOT Touch)

- Does **NOT** author Drizzle schemas, SQLite migrations, repositories, or backup serialization (`src/database/*` belongs to `database-engineer`).
- Does **NOT** implement recurrence expansion, calendar projection, Global Search, or notification scheduling logic (`recurrence.service.ts`, `calendar.service.ts`, `notification.service.ts` belong to `schedule-notification-engineer`).
- Does **NOT** build reusable design-system components, NativeWind theme files, forms, or `Settings` UI (`design-system-ui-engineer`).
- Does **NOT** build tab screen content (`index.tsx`, `calendar.tsx`, `tasks.tsx`, `payments.tsx`, `settings.tsx`) or specialized module UI.
- Does **NOT** introduce Supabase runtime requirements or network gates into v1.

---

## 6. Phase Participation

- **Phase 1 (Active):** Lead — scaffolds Expo SDK 58/TypeScript project, `package.json`, `app.json`, `eas.json`, `app/_layout.tsx`, `app/(tabs)/_layout.tsx`, `src/types/`, `src/constants/`, `src/utils/`, `src/stores/`, `src/hooks/`, and `sync.service.ts` stub.
- **Phase 2 (Active):** Support — extends shared types/utils for recurrence, filters, Global Search, and foreground hooks as needed.
- **Phase 3 (Active):** Support — updates `app.json` native notification permissions, `eas.json` physical-device build profiles, and `AppState` foreground reconciliation hook.
- **Phase 4 (Active):** Support — adds specialized module shared types (`Medication`, `Payment`, `Contact`, `BackupPayload`) and SecureStore key hooks.
- **Phase 5 (DEFERRED / FUTURE):** Activates `sync.service.ts` with Supabase Auth, deterministic local `userId` migration/claiming, PostgreSQL sync, and widget/native extensions.

---

## 7. Verification Checklist / Definition of Done

- [ ] `package.json` and `app.json` reflect Expo SDK 58, TypeScript, Expo Router, and all `plan.md` Section 10 libraries with zero Supabase runtime dependency in v1.
- [ ] `app/(tabs)/_layout.tsx` exposes the exact 5 tabs (`Home`, `Calendar`, `Tasks`, `Payments`, `Settings`) and mounts the accessible Quick-Add FAB shell.
- [ ] `src/types/` and `src/constants/` cover all 7 event types, 13 table domain contracts, and UTC vs. `YYYY-MM-DD` all-day semantics.
- [ ] `src/services/sync.service.ts` compiles cleanly as an offline-first v1 boundary ready for Phase 5.
- [ ] Zero direct SQLite queries or UI feature code live inside `system-architect` files.
