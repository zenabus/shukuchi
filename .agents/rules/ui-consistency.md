# Shukuchi — Cross-Screen UI Consistency Rules

**Authority & Traceability:**
- Product Plan: `plan.md` (Sections 1, 2, 3, 4, 6, 7, 8, 9, 10)
- Architecture Baseline: `docs/architecture-baseline.md`
- Agent Roster & Ownership: `.agents/agents/README.md`
- Progress Tracking: `PROGRESS_CHECKLIST.md`
- Primary Enforcers: `.agents/agents/design-system-ui-engineer.md` (tokens/primitives), `.agents/agents/calendar-dashboard-engineer.md` (`Home` & `Calendar`), `.agents/agents/specialized-modules-engineer.md` (`Tasks`, `Payments`, specialized flows), `.agents/agents/schedule-notification-engineer.md` (`events/`, `categories/`, reminders), and `.agents/agents/qa-ui-reviewer.md` (independent UI audit gate).

> **Scope & Stack Constraint:** All rules in this document target **React Native + Expo SDK 58 + TypeScript + Expo Router + NativeWind + Lucide React Native + React Native Reanimated + React Native Gesture Handler + Victory Native**. Do **not** introduce web DOM, Bootstrap (`.btn-outline-*`), or jQuery patterns. All UI states must operate **100% offline-first** on local SQLite data.

---

## 1. Visual Identity & Aesthetic Direction

- **Brand Name:** **Shukuchi.**
- **Tagline:** *"YOUR LIFE, IN MOTION."*
- **Aesthetic Benchmark:** A **premium minimalist personal command center** balancing the clarity of Apple Calendar, the calm tactile focus of Things 3, and the numerical precision of modern personal finance apps.
- **Anti-Pattern Guardrail:** Screens must **never** resemble a cluttered legacy spreadsheet/calendar grid crammed with tiny borders, dense multi-column tables, or competing chromes. Prioritize generous breathing room, calm typographic hierarchy, and purposeful color accents.
- **Unified Visual Grammar:** Because Shukuchi is powered by a single `events` core (`plan.md` Section 2), a Medicine dose, a Payment due date, a Client Meeting, a Birthday, and a General Reminder must feel like members of one cohesive design family across `Home`, `Calendar`, `Tasks`, `Payments`, and detail sheets.

---

## 2. Dark-First Color System & Light-Mode Parity

Shukuchi uses **Dark Mode as the primary default theme** and provides **Light Mode with full visual and functional parity** (configurable in `Settings` + system preference support).

### 2.1 Core Theme Tokens (Shukuchi Abyssal & Glacier)

| Token Role | Dark Mode (`Abyssal`, Primary Default) | Light Mode (`Glacier`, Full Parity) | Usage Rules |
| :--- | :--- | :--- | :--- |
| **Canvas / Screen Background** | `#071016` (Deep Abyss) | `#F4F8FA` (Cool Glacier Mist) | Root screen canvas across all 5 tabs and stack screens |
| **Elevated Card Surface** | `#0E1A24` (Abyssal Slate) | `#FFFFFF` (Pure Elevated White) | Primary cards, schedule containers, bottom sheets |
| **Secondary / Nested Surface** | `#162634` (Trench Steel) | `#E8F0F5` (Frost Surface) | Nested tiles, inputs, unselected filter pills, chart track |
| **Subtle Hairline Border** | `#213647` | `#D4E1EA` | `1px` subtle borders on cards, inputs, and unselected chips only |
| **Primary Text** | `#F0F7FA` | `#0A161F` | Greetings, titles, primary numbers, active labels |
| **Secondary / Muted Text** | `#8EA8B8` / `#5B7586` | `#476070` / `#748D9D` | Subtitles, timestamps, micro-labels, helper copy |
| **Primary Brand Accent (Cyan)** | `#22D3EE` (fill/text/icon) | `#0E7490` (fill/text/icon) | Primary CTAs, `+` FAB, active tab indicator, selected day, personal |
| **Success / Health / Paid (Emerald)** | `#34D399` | `#047857` | Completed tasks, taken medicine, paid bills, positive adherence |
| **Attention / Finance (Amber)** | `#F5B952` | `#B45309` | Upcoming/overdue payments, refill alerts, attention cues |
| **Meetings / Focus (Indigo)** | `#818CF8` | `#4F46E5` | Meetings, work schedules |
| **Birthdays / Social (Rose)** | `#FB7185` | `#BE123C` | Birthdays, anniversaries, contacts |
| **Reminders (Sky)** | `#38BDF8` | `#0369A1` | General reminders, to-dos |
| **Danger / Destructive Solid** | `#F87171` | `#DC2626` | Destructive solid confirmation buttons (`Delete`), critical overdue alerts |

### 2.2 Contrast & Light-Mode Parity Rules
- **Solid Accent Buttons:** When `#9B8AFB`, `#76C9AE`, or `#F0B96F` are used as **solid button fills**, pair them with high-contrast dark foreground text (`#171A24`) or verify WCAG AA (>= 4.5:1) contrast for label & icon legibility in both themes.
- **Light-Mode Text/Badge Legibility:** Never place raw `#9B8AFB`, `#76C9AE`, or `#F0B96F` as small body text directly on `#FFFFFF` / `#F6F7FB`. In Light Mode, use their accessible contrast variants (`#6D5AE6`, `#1F7A5C`, `#9A5B13`) for text/icons or wrap them in high-contrast tonal/solid pill badges.
- **Custom Category Colors:** User-created categories (`app/categories/`) must select from curated palette swatches that guarantee contrast in both Dark and Light modes.

### 2.3 Never Rely on Color Alone (All 7 Event Types)
Every event indicator—whether in a calendar month dot, agenda row, dashboard priority card, task list, or notification preview—must pair its **accent color** with a **Lucide React Native icon** and **explicit text or accessible badge semantics**:

| Event Type (`plan.md` Sec 5) | Default Semantic Accent | Lucide Icon | Visible Badge / Text Semantics |
| :--- | :--- | :--- | :--- |
| `medicine` | Mint `#76C9AE` | `Pill` | `Medicine` + dosage / intake status (`Taken`, `Skipped`, `Missed`) |
| `payment` | Amber `#F0B96F` | `CreditCard` / `Receipt` | `Payment` + formatted amount + status (`Paid`, `Upcoming`, `Overdue`) |
| `meeting` | Violet `#9B8AFB` | `Users` / `Video` | `Meeting` + time range / location or link indicator |
| `birthday` | Amber `#F0B96F` | `Cake` / `Gift` | `Birthday` (or Important Date) + `All day` / advance cue |
| `reminder` | Violet `#9B8AFB` | `CheckCircle2` / `Bell` | `Reminder` + priority / completion state |
| `personal` | Mint `#76C9AE` | `User` / `Sparkles` | `Personal` + schedule time |
| `work` | Violet `#9B8AFB` | `Briefcase` | `Work` + schedule time |

> **Calendar Month Indicator Rule:** On Month grid day cells, when multiple event types fall on the same date, render up to 3 distinct colored dots (plus a numeric `+N` overflow badge with `tabular-nums`) and expose the full breakdown in the day cell `accessibilityLabel` (e.g., `"December 15, 2 items: 1 Medicine, 1 Payment"`).

---

## 3. Cards, Spacing, Typography & Motion

### 3.1 Shapes, Borders & Elevation
- **Card Radius:** `rounded-2xl` (`16px`) for primary dashboard KPI cards, schedule cards, medication/payment summary cards, and modal sheets.
- **Inner Element Radius:** `rounded-xl` (`12px`) for nested list rows, input fields, and chart panels.
- **Pill & FAB Radius:** `rounded-full` for filter chips, status badges, segmented tab switches, and the floating `+` Quick-Add FAB.
- **Borders:** `1px` (`border`) subtle hairline border (`border-white/10` in Dark Mode, `border-[#171A24]/10` in Light Mode) to separate elevated surfaces without heavy drop shadows.
- **Minimal Gradients:** Do **not** use flashy multi-stop gradients on cards, headers, or buttons. Rely on clean tonal surface stepping (`#171A24` -> `#1E2230` -> `#262B3D`) and crisp accent contrast.

### 3.2 Spacing Rhythm
- **Screen Gutter:** `16px`–`20px` horizontal padding (`px-4` or `px-5`) across all screens.
- **Section Rhythm:** `20px`–`24px` vertical spacing between major dashboard/screen sections (`gap-5` / `gap-6`).
- **Card Padding:** `16px` (`p-4`) minimum internal padding inside cards; `12px` (`gap-3`) between stacked list cards.
- **Bottom Safe Area:** All scrollable tab screens must reserve bottom padding sufficient to keep the last row comfortably above the floating `+` FAB and bottom tab bar.

### 3.3 Typography & `tabular-nums`
- **Screen Greeting / Hero Title:** Bold, high-contrast display weight (`text-3xl font-bold tracking-tight`), e.g., `Good evening.` or `Your day ahead.`.
- **Section Headers:** Crisp semibold (`text-lg font-semibold`), e.g., `Today's schedule`, `Today's priorities`, `Monthly payment schedule`.
- **Uppercase Tracked Micro-Labels:** `11px`–`12px`, uppercase, `tracking-widest`, muted secondary color (`text-[11px] font-semibold uppercase tracking-widest`), e.g., `MONDAY · DAILY BRIEFING`, `TODAY`, `PAYMENTS`, `NOTIFICATION PREVIEW`.
- **Mandatory `tabular-nums`:** Every time value (`08:00 AM`, `02:00 PM`), KPI count (`04`, `2`, `1`, `0`), badge count, date grid number, and currency value (`₱2,450`, `₱1,499.00`) **must** set `fontVariant: ['tabular-nums']` (or NativeWind `tabular-nums`) so numbers never jitter during updates or vertical alignment.
- **Currency Formatting:** Format amounts using the user's configured currency preference in `settings` (defaulting cleanly, e.g., `₱2,450` / `₱1,499.00` as illustrated in `plan.md`) with consistent decimal precision in ledgers and payment cards.

### 3.4 Motion & Reduced-Motion Compliance
- **Engine:** Use **React Native Reanimated** and **React Native Gesture Handler** for all micro-interactions (FAB quick-add sheet expansion, checkmark completion spring, tactile press feedback, calendar mode crossfade).
- **Subtlety:** Keep transitions brisk (`150ms`–`250ms`) and purposeful—never theatrical or blocking.
- **Reduced Motion:** All animated components must respect `useReducedMotion()` from Reanimated; when reduced motion is enabled by the OS, replace spring/slide transitions with instant state changes or subtle opacity fades.

---

## 4. Navigation & Floating `+` Quick-Add Pattern

### 4.1 Five Bottom Tabs (Exact Order & Naming)
`app/(tabs)/_layout.tsx` must render exactly **five** bottom navigation tabs in this exact order and naming (`plan.md` Section 3 & 6):

| Order | Tab Label | Route File | Primary Purpose | Lucide Icon |
| :---: | :--- | :--- | :--- | :--- |
| 1 | `Home` | `app/(tabs)/index.tsx` | Daily Briefing, Smart Overview KPIs, Today's schedule & priorities | `Home` |
| 2 | `Calendar` | `app/(tabs)/calendar.tsx` | Month, Week, Day & Agenda views + inline combinable filters | `Calendar` |
| 3 | `Tasks` | `app/(tabs)/tasks.tsx` | General reminders, to-dos, deadlines, and daily medicine checklist | `CheckSquare` |
| 4 | `Payments` | `app/(tabs)/payments.tsx` | Upcoming bills, subscriptions, overdue cues, payment history & spending overview | `Wallet` |
| 5 | `Settings` | `app/(tabs)/settings.tsx` | Theme, timezone/currency, custom categories, notifications, backup/restore | `Settings` |

- Active tab state uses Violet `#9B8AFB` (or its accessible light-mode contrast variant `#6D5AE6` for label/icon); inactive tabs use muted text color.
- Tab labels must remain visible (no icon-only bottom tabs) and respect font scaling without clipping.

### 4.2 Persistent Floating `+` Quick-Add FAB
- **Presence:** Rendered persistently above the tab bar on the main tab screens (`Home`, `Calendar`, `Tasks`, `Payments`, and optionally `Settings` or consistently pinned across primary workspace tabs per `plan.md` Sec 3) using a solid Violet `#9B8AFB` circular pill (`rounded-full`, `min-w-[56px] min-h-[56px]`).
- **Accessibility:** `accessibilityRole="button"`, `accessibilityLabel="Quick add item"`, `accessibilityHint="Opens menu to create an event, reminder, medicine schedule, payment, meeting, or birthday"`.
- **Quick-Add Menu Options:** Tapping `+` opens a clean bottom sheet / floating menu presenting these **6 creation entry points** with paired Lucide icons and semantic accents:
  1. **Event** (General / Personal / Work event -> `/events/create`)
  2. **Reminder** (Task / follow-up / deadline -> `/events/create?type=reminder`)
  3. **Medicine Schedule** (Medication & dosage intake -> `/medications/` or `/events/create?type=medicine`)
  4. **Payment** (Bill, subscription, or installment -> `/events/create?type=payment`)
  5. **Meeting** (Appointment, location/link, participants -> `/meetings/` or `/events/create?type=meeting`)
  6. **Birthday** (Important date & advance reminders -> `/birthdays/` or `/events/create?type=birthday`)

---

## 5. Calendar & Filter Experience

### 5.1 View Modes
- **Primary Modes:** **Month view** (full month grid with color-coded event indicators + selected day preview) and **Agenda view** (chronological scrollable schedule list) must be immediately toggleable at the top of `Calendar`.
- **Secondary Modes:** **Week view** and **Day view** must be available in the same view-mode selector (`Month` · `Week` · `Day` · `Agenda`) without navigating to a separate screen.
- **All-Day vs. Timed Determinism:** Across Day, Week, and Agenda views, all-day events (`isAllDay = true`, e.g., birthdays, holidays, date-only bills) render in a dedicated top all-day strip or pinned above timed items in deterministic order.

### 5.2 Inline Combinable Filters
- **Placement:** Rendered as a horizontal scrollable pill strip directly inside `Calendar` (`app/(tabs)/calendar.tsx`) beneath the header/view switcher—never hidden behind a mandatory separate modal.
- **Exact Filter Chips (`plan.md` Section 3):**
  - `All`
  - `Medicine`
  - `Payments`
  - `Meetings`
  - `Birthdays`
  - `Reminders`
  - `Personal`
  - `Work`
- **Multi-Select Combination Rules:**
  - Users can toggle **multiple** type/category filters simultaneously (e.g., `Medicine` + `Meetings` active at the same time shows the union of matching items).
  - Tapping `All` clears individual filter selections and resets to showing all event types.
  - Deselecting the last active individual filter automatically falls back to `All` (never leaves the user stuck in an unexplained zero-state).
  - Active filter chips use a **solid filled pill** (Violet `#9B8AFB` or the type's semantic solid fill with high-contrast text); inactive filter chips use the secondary surface with a `1px` subtle border and explicit `accessibilityState={{ selected }}`.
- **Custom Categories Integration:** User-created categories (`categories` table) appear in an expandable or trailing filter chip group so custom categories integrate seamlessly without crowding the 8 primary chips.

---

## 6. Buttons, Controls & Accessibility Standards (React Native + NativeWind)

### 6.1 No Outline-Only Action Buttons
- **Prohibited Pattern:** **Never** create outline-only action buttons (no `.btn-outline-*`, no transparent background with a colored border + colored text) for primary actions, secondary actions, modal footer buttons, empty-state CTAs, or inline row actions (e.g., `Taken`, `Paid`, `Snooze`, `Edit`, `Delete`).
- **Required Pattern:**
  - **Primary Action Button:** Solid filled `#9B8AFB` (Violet) with high-contrast dark/white label, `rounded-xl` or `rounded-full`, minimum `44px` height.
  - **Semantic Action Button:** Solid `#76C9AE` (Mint) for `Mark Taken` / `Mark Paid` / `Complete`; Solid `#F0B96F` (Amber) for `Snooze` / `Review Due`; Solid Danger (`#E56B73` / `#C93B46`) for destructive confirmation (`Delete`).
  - **Secondary / Neutral Action Button:** Solid tonal filled surface (`#262B3D` in Dark Mode, `#E5E8F0` in Light Mode) with strong primary text—never a hollow bordered rectangle.
  - **Pill Badges / Status Tags:** Solid or soft-tonal filled pills (`rounded-full`) paired with icon + text.
  - **Where `1px` Borders Belong:** Subtle `1px` hairline borders are reserved exclusively for **card containers, text inputs, dividers, and unselected filter chips**.

### 6.2 Icon-Only Buttons & Tooltip / Labeling Rules
Every icon-only interactive control (`Pressable`, `+` FAB, header search icon, filter settings button, row edit/delete/snooze/check icon buttons) **must** satisfy all five requirements:
1. `accessibilityRole="button"`
2. Explicit `accessibilityLabel` describing the exact action (e.g., `"Search events, payments, medicine, and people"`).
3. `accessibilityHint` where the effect or sheet navigation is non-obvious.
4. Minimum `44x44` touch target (`min-w-[44px] min-h-[44px]` or `hitSlop` ensuring `>= 44pt` tappable area).
5. **Visible or Long-Press Tooltip / Helper Label:** Whenever an icon button has no adjacent visible text label (such as compact row icon actions or header utility icons), provide a long-press accessible tooltip popover or concise inline helper caption so users are never forced to guess icon meaning.

### 6.3 Dynamic & Virtualized Lists (`FlatList` / `FlashList`)
- Every row in virtualized or paginated lists (Agenda items, `Tasks` checklist, `Payments` ledger, `Medication` history, Search results) must bind **item-specific** `accessibilityLabel`s directly to the row's data (`occurrenceId`, `title`, formatted time/amount)—never generic labels like `"Mark complete"` or index-dependent closures.
  - *Good:* `accessibilityLabel="Mark Take Vitamin C at 08:00 AM as taken"`
  - *Good:* `accessibilityLabel="Mark Pay internet bill ₱1,499.00 for January 15 as paid"`
  - *Forbidden:* `accessibilityLabel="Complete"`
- Keep key extractors deterministic (`item.occurrenceId` or `item.id`) so recycled list cells never flash stale button states or wrong accessibility metadata.

---

## 7. Screen-by-Screen Consistency Rules

### 7.1 `Home` (`app/(tabs)/index.tsx`)
- **Top Identity & Greeting:** Compact `Shukuchi` brand mark or `MONDAY · DAILY BRIEFING` tracked micro-label, followed by contextual greeting (`Good morning.` / `Good afternoon.` / `Good evening.`) and formatted local date (`Sunday, December 6`).
- **Global Search Trigger:** Accessible search bar or `44x44` icon button near the header launching Global Search across events, payments, medicine, and contacts (`calendar.service.ts` aggregation).
- **Smart Overview / Daily Briefing KPI Grid:**
  - Concise 2-column or 4-metric KPI cards with `tabular-nums` large numerals and uppercase micro-labels:
    - `TODAY` / Upcoming events count (`04`)
    - `PAYMENTS` / Upcoming payments total (`₱2,450`)
    - Contextual briefing counts (`Appointments`, `Payment due`, `Medicine reminders`, `Overdue items` — highlighted in Amber `#F0B96F` when `> 0`).
- **Today's Schedule & Priorities:** Chronological cards showing time (`08:00 AM` in `tabular-nums`), title (`Take Vitamin C`), paired Lucide icon + type badge (`Medicine`), and quick-complete solid/tonal action where applicable.

### 7.2 `Calendar` (`app/(tabs)/calendar.tsx`)
- **Header Controls:** Current month/year selector, `Today` jump solid/tonal pill, and view-mode segmented control (`Month`, `Agenda`, `Week`, `Day`).
- **Filter Strip:** Inline 8-chip combinable filter bar (`All`, `Medicine`, `Payments`, `Meetings`, `Birthdays`, `Reminders`, `Personal`, `Work`).
- **Month View:** Clean 7-column day grid with generous cell height, subtle highlight ring or solid Violet `#9B8AFB` circle for selected/today date, and multi-type indicator dots. Tapping a date updates the inline Agenda drawer/list below without forcing navigation.
- **Agenda / Week / Day Views:** Chronological grouping by local calendar date (`YYYY-MM-DD`), all-day items pinned above timed items, clear overdue indicator (`Amber #F0B96F`) for past-due uncompleted obligations.

### 7.3 `Tasks` (`app/(tabs)/tasks.tsx`)
- **Unified Scope (`plan.md` Sec 3 & 6):** Combines **General Reminders** (to-dos, deadlines, follow-ups, priority levels, repeating tasks) and the **Daily Medicine Schedule** inside one calm, segmented or sectioned view.
- **Medicine Cards:** Display medicine name, dosage & instructions (`500 mg · After breakfast`), scheduled time (`tabular-nums`), and explicit solid/tonal action pills (`Taken` in Mint `#76C9AE`, `Skip` in neutral tonal surface). **Strictly non-prescriptive:** never display automated catch-up dosing prompts or clinical recommendations after a missed/skipped dose (`plan.md` Sec 9). Show optional refill reminder badge (`Amber #F0B96F`) when refill threshold is reached.
- **Reminder Cards:** Display priority pill, due date/time, completion check toggle (`44x44` hit target), and `Snooze` control. Completed items show clear strikethrough/muted styling + Mint check without erasing occurrence history.

### 7.4 `Payments` (`app/(tabs)/payments.tsx`)
- **Summary Header:** Total upcoming due and overdue count in `tabular-nums` (`₱2,450`), plus monthly recurring **Spending Overview** summary (with Victory Native chart adhering strictly to `#171A24`, `#9B8AFB`, `#76C9AE`, `#F0B96F` theme tokens).
- **Status Semantics:**
  - `Paid`: Mint `#76C9AE` solid/tonal badge + `CheckCircle2` icon + paid date.
  - `Upcoming`: Neutral or Violet `#9B8AFB` tonal badge + due date.
  - `Overdue`: Amber `#F0B96F` (or Danger solid for critical) badge + `AlertCircle` icon + overdue days.
- **Monthly Occurrence Ledger:** Display concrete occurrence instances (e.g., `December 15 · ₱1,499.00 · Paid`, `January 15 · ₱1,499.00 · Upcoming`) and allow marking an occurrence paid via a solid `Mark Paid` button that preserves historical `payment_logs`.
- **Non-Budgeting Guardrail:** Keep UI focused on bills, subscriptions, loans, installments, and payment status—do not add complex bank-sync or multi-account budgeting spreadsheets.

### 7.5 `Settings` (`app/(tabs)/settings.tsx`)
- **Grouped Preference Cards (`rounded-2xl`):**
  1. **Appearance:** Theme mode selector (`Dark` default, `Light`, `System`) with instant token switching.
  2. **Regional & Defaults:** Timezone display/selector (protecting timed vs. all-day date integrity), Currency symbol (`₱`, `$`, etc.), Notification scheduling horizon days.
  3. **Categories (`app/categories/`):** Navigation row to create/edit custom categories and color swatches.
  4. **Notifications & Device Reliability:** Permission status pill, test local notification button, and clear Android exact-alarm / battery-optimization guidance (`plan.md` Sec 4).
  5. **Data & Local Backup:** Local Backup & Restore triggers (JSON/encrypted export & import) with clear local-device privacy status. Cloud backup/sync (`Supabase`) must remain clearly labeled as unavailable/deferred in v1 (Phase 5) rather than showing broken login prompts.

### 7.6 Event Detail, Create/Edit & Specialized Screens
(`app/events/create.tsx`, `app/events/[id].tsx`, `app/medications/`, `app/meetings/`, `app/birthdays/`, `app/categories/`)
- **Form Architecture:** React Hook Form + Zod validation with clear field labels above `rounded-xl` inputs, inline field-level error messages in readable contrast (never raw alert-only validation), and a persistent solid primary `Save` button.
- **Notification Preview Alignment:** Reminder/medication previews and in-app notification history entries follow the crisp card style shown in `plan.md` Sec 4 (`NOTIFICATION PREVIEW` micro-label, dosage/context line, and solid `Taken` / `Remind me later` actions).

---

## 8. Recurring Mutation Prompt & Offline-First States

### 8.1 Standardized Single-Occurrence vs. Series Mutation Sheet
Whenever a user edits, reschedules, skips, or deletes a **recurring** event (`recurrenceRuleId != null`) from any screen (`Home`, `Calendar`, `Tasks`, `Payments`, or Event Detail):
1. Present a standardized modal / bottom sheet (`rounded-2xl`) explaining the scope clearly.
2. Provide explicit **solid** action choices:
   - **Primary / Safe Default:** **"This occurrence only"** (creates/updates an exception on that single `event_occurrences` row without altering past logs or other future dates).
   - **Series Action:** **"This and future"** or **"Entire series"** (updates the `recurrence_rules` template and future uncompleted occurrences while **never** overwriting historical `medication_logs`, `payment_logs`, or past completed occurrences).
   - **Cancel:** Solid neutral tonal `Cancel` button (never outline-only).

### 8.2 Consistent Empty, Error & Offline-First States Across All 5 Tabs
- **Calm Empty States:** Every tab (`Home`, `Calendar`, `Tasks`, `Payments`, and filtered/search zero-states) must render a calm centered card (`rounded-2xl`) with a muted Lucide icon, one clear sentence of guidance (e.g., *"Nothing scheduled for today. Take a breath or add an item."*), and a **solid Violet `#9B8AFB` Quick-Add CTA** (or solid `Reset Filters` button when filters produce zero results).
- **Non-Blocking Error States:** If a local SQLite query or notification permission check fails, render an inline non-blocking recovery card with a concise message and a **solid `Retry` button**—never an unhandled crash screen or silent failure.
- **Offline-First Guarantee (v1):**
  - All 5 tabs and all CRUD/completion/backup flows must operate instantaneously with zero network dependency.
  - **Never** display blocking `"No internet connection"` banners, disabled offline forms, or indefinite loading spinners waiting on remote servers in v1.

---

## 9. UI Consistency Gate Checklist (For `qa-ui-reviewer.md`)

Before closing any phase in `PROGRESS_CHECKLIST.md`, verify:
1. Dark Mode (`#171A24` canvas) and Light Mode parity pass contrast checks for `#9B8AFB`, `#76C9AE`, `#F0B96F`, and body text.
2. Zero outline-only action buttons (`.btn-outline-*` or hollow bordered buttons) exist anywhere in `src/` or `app/`.
3. All 7 event types pair color with Lucide icons and explicit text/badge labels.
4. All numeric times, counts, and currency figures use `tabular-nums`.
5. Bottom tabs match `Home`, `Calendar`, `Tasks`, `Payments`, `Settings` in exact order, with accessible floating `+` Quick-Add FAB.
6. Every icon-only button has `accessibilityRole="button"`, `accessibilityLabel`, `>= 44x44` hit target, and tooltip/helper support; virtualized list rows bind item-specific accessibility labels.
7. Recurring edits/deletes trigger the *"This occurrence only"* vs. *"This and future / entire series"* confirmation sheet without mutating historical logs.
8. All 5 tabs render calm empty states, inline error recovery, and 100% offline-first operation.
