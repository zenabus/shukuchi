# **Shukuchi — Personal Life Management App**

PRODUCT PLAN · VERSION 1.0

I envision **Shukuchi** as a personal life management application that combines a calendar, task manager, medication tracker, payment tracker, and personal reminder system into one beautifully designed mobile app.

Rather than building separate modules that operate independently, I recommend building Shukuchi around one central concept:

**Everything that requires your attention becomes an event, schedule, or reminder.**

For example:

- Take medicine at 8:00 AM.
- Pay electricity bill on December 15.
- Meeting with a client on December 10.
- Girlfriend's birthday on January 20.
- Renew a subscription every month.
- Go to the dentist next Saturday.

All these items should appear in the same calendar and schedule system, but have different types, categories, behaviors, and tracking capabilities.

[Smart Productivity, Daily Task & Calendar Management App by Sheikh Elias on Dribbble](https://images.openai.com/static-rsc-4/KuLsBs1qIQkR2_I5r8-2ukRvTD-VxrJbdTNG-n-UxTRFZFUj7pzkQqPDNXZtV0fey4KGks6TQptEme7cjV0ERmxtEciLGpXb3W-VqtAWrzjdYDXEzA7-WmfsbM8iShyaQdDDAOkQy507JhrRdWCRjszZ3M0SpCn0bcZbtZhyWQw?purpose=inline)

[Medicine reminder mobile app - Digital health platform by Amplifyn on Dribbble](https://images.openai.com/static-rsc-4/Rubi2yiKEvLVSWW7d0tBuguRH8rNyJRfYlU3JkcYKZrL_YH0R5P-sqiTzl4xeDGL0ZN8crErSiR8fB7r_j8pqYzi4oeIwXXVffUmITgboXQM0_e7xNe2Gyo5SjKl2ikg0z1E28AUhH-McDCzuxGGCyQDtw9XszIyr2DRxE6Nx6s?purpose=inline)

[Calendar App UI – Light & Dark Mode by Newton Kolapo on Dribbble](https://images.openai.com/static-rsc-4/tUdYHTxau5-9oz_suciXJw8CYznCeRZJ02ATQClP1AuLn5-FieKOrajnUV_UYFitHVsbkcT37ksm8YpWbNmmMtN8HGr8DXdALC-YnMSiWSYUIOpu07po6h-tZeerkpn9rhkOiW_gfEp9Y7kJo-sW_z1hStqnTsTnFgtW4BnTBp4?purpose=inline)

20

My recommendation is to build this as an **offline-first React Native application**, with a local database and a backend that can be introduced when synchronization becomes necessary.

# **1. Recommended technology stack**

Since you prefer React Native Expo, I would use the following architecture.

[🚀 Setting Up Your React Native Development Environment - DEV Community](https://images.openai.com/static-rsc-4/M5DvOiRYzrvFOweDsyI8p7IdwSTGMaLIUQbsdSG559BWTyINw4bHbLVat9nVB0q0F8RHj27kPIESgX9p72yuOIf_AjUW2tI7r6sF3tDFVDHfPt-RTGRdO-_eyMsn6qFUyZpttZ_6UWL4_xhoUvev7ku2dzBNtciVgE6LHP7c-7Y?purpose=inline)

**Frontend**

Recommended

**React Native + Expo + TypeScript**

Main mobile application, navigation, UI, and business logic.

**Navigation**

Expo Router

File-based routing, nested layouts, and tab navigation.

**UI and styling**

NativeWind + custom component library

Tailwind-like styling with reusable design components.

**Local database**

Expo SQLite + Drizzle ORM

Persistent offline storage, relational data, migrations, and type-safe queries.

**State management**

Zustand + TanStack Query

Zustand for application state and TanStack Query for server synchronization.

**Notifications**

Expo Notifications

Local notifications, scheduled reminders, and notification actions where supported.

**Backend (future-ready)**

Supabase + PostgreSQL

Authentication, cloud backup, synchronization, and multi-device support.

### **Additional libraries**

| Purpose        | Recommended library                                  |
| -------------- | ---------------------------------------------------- |
| Forms          | React Hook Form                                      |
| Validation     | Zod                                                  |
| Icons          | Lucide React Native                                  |
| Animations     | React Native Reanimated                              |
| Gestures       | React Native Gesture Handler                         |
| Calendar       | Custom calendar components or React Native Calendars |
| Date handling  | date-fns                                             |
| Charts         | Victory Native                                       |
| Secure storage | Expo SecureStore                                     |
| Local database | Expo SQLite                                          |

**One important architectural decision:** Don't make Supabase a requirement for the first version. Shukuchi should work without an internet connection. You can introduce Supabase when you need cloud backup or synchronization.

## **2. Core application modules**

I recommend organizing Shukuchi into six main modules.

[Schedule App by Vitaly Belousov on Dribbble](https://images.openai.com/static-rsc-4/3R6Wr244zzLj04gbFZbuAexRpD-8pgqTaedei7eIPaNxGBmqRXpmSblLLhGq_rXMelzyDvSKtiYa7XUcdYPAoxQzEwkMUUwLb4R5tKTwEltSh-WkzPDnJX9LIxa3_OdgJiZkrCDMSAJWj1z0f_Py2WJptSlQPywXPlvElfcMHGk?purpose=inline)

**1. Calendar & Schedule**

The central module of Shukuchi.

- Monthly, weekly, and daily calendar.
- Agenda/list view.
- All-day and timed events.
- Recurring schedules.
- Color-coded event types.
- Drag-and-drop rescheduling (future enhancement).
- Filter by category and event type.

[Pill Reminder & Health Tracker App by Imran Jakir for Kites Design on Dribbble](https://images.openai.com/static-rsc-4/1z-kzWSA8mUUScu6d65TQAs2y3FtWBKHS7wifkJPjGeNPH431bTa7_Mo1waQdiOAeh-8Vc7pLnkvO2eO_Zj_5OPejIpnW1coAnLpbBHaKMgjW1zecERD-hEbdqPlQmY9Fcx3Vp25BdmOWcxo3WUypV4-0rCZG_730KLFPhzo5GU?purpose=inline)

**2. Medicine Tracker**

Dedicated medication management.

- Medicine name and description.
- Dosage and instructions.
- Scheduled intake times.
- Start and end dates.
- Daily, weekly, or custom recurrence.
- Taken, skipped, or missed status.
- Medication history.
- Refill reminders.

[Subscription Tracker App by Meet on Dribbble](https://images.openai.com/static-rsc-4/mei_gSx8DrOM9FEJF3IIkCIeMtK7-UGvo-ZgPM9STjiVYtg5w8OlyQc-nf-WMAXRfesa1z5VJ3X3Be18Uf1Ci2OWu-33f2P_f-lA2NWef8a7G051Vjtskln_JastW7SXQ85JfOEEyJunvEejpbvp4sg3iL25DT9pgf0IMOAOc3M?purpose=inline)

**3. Payments & Subscriptions**

Track financial obligations without becoming a full budgeting application.

- Electricity, water, internet, rent.
- Credit card payments.
- Loans and installments.
- Monthly subscriptions.
- One-time upcoming payments.
- Amount, due date, and payment status.
- Paid/unpaid/overdue tracking.
- Payment history.

[Task Management App Design :: Behance](https://images.openai.com/static-rsc-4/xxfmxlyuu4NbXTFhNBG35RwmeAajYO2-It2sobB586m6SSzgKYiW4qzYOW_jTYb7Y_REHUR8S9YREwb_UW0R1v8CUe58IXAosm8NIuSbeneMz_2YKS1wtAnM0n8B7urHnsCyIBelxvrKuvPt6ZlZM1zAaxv3_MzC3YfJWIOs1jc?purpose=inline)

**4. Meetings & Appointments**

Manage professional and personal commitments.

- Meeting title and description.
- Location or online meeting link.
- Participants and contact details.
- Start/end time.
- Preparation notes.
- Multiple reminders.
- Meeting history.

[Birthday reminder app :: Behance](https://images.openai.com/static-rsc-4/UNA3HMjgKMhMV6QdmzMoGSXS0wx5NYHR-xC6Wg72INlGfjLmG5OE3bB58y9ozyXT8oiNgrUqhXzJiVIThQ1Pb8uYxPdQDhAyWdSb1xj_XHWzkq0cs7mulpYqmcZXOCmp3PwjRNBFloH11zRaJVzSBxovsm3xEreHNrCKf7h_ve8?purpose=inline)

**5. Important Dates**

Keep track of personal occasions.

- Birthdays.
- Anniversaries.
- Holidays.
- Special occasions.
- Custom yearly recurring events.
- Advance reminders (7 days, 3 days, 1 day).
- Optional notes and gift ideas.

[My Buddy: Little Reminders: Remember life's little things | Unikorn.vn](https://images.openai.com/static-rsc-4/cDIFxBvadEDGz3OmMoCK742xFWHlXo0yU7YosZwGJ3g0GUUx1u5RBWJLZwyMgIql16zDgR1M7ONQCvDzTfOmHVrWVZbWc9rQ5Q2axahnxVQA-xEk26LNDxsktdAa0Xng87vOo2QYhlg2hhGx80QyKu5LtxBOLRnMhJOKOfr0gIM?purpose=inline)

**6. General Reminders**

For everything that doesn't belong in another module.

- Custom reminders.
- Follow-up reminders.
- To-do items.
- Important deadlines.
- Repeating tasks.
- Priority levels.
- Completion tracking.

### **A unified event system**

This is probably the most important architectural decision.

I would avoid building six completely separate scheduling systems.

Instead, create a shared `events` system that powers the calendar, agenda, and notification engine.

For example:

| Event           | Type     | Specialized data       |
| --------------- | -------- | ---------------------- |
| Take Vitamin C  | Medicine | Dosage, intake status  |
| Pay Meralco     | Payment  | Amount, due date       |
| Client meeting  | Meeting  | Location, participants |
| Euri's birthday | Birthday | Person, birth date     |
| Clean workspace | Reminder | Priority, completion   |

Every event has common fields:

- ID
- Title
- Description
- Event type
- Category
- Start date/time
- End date/time
- All-day flag
- Recurrence rule
- Reminder configuration
- Status
- Created/updated timestamps

Specialized tables store information that only applies to certain event types.

This prevents duplication and makes calendar filtering significantly easier.

# **3. UI/UX design direction**

My recommendation is a **premium minimalist design**, somewhere between Apple Calendar, Things 3, and modern personal finance applications.

I would avoid making it look like a traditional calendar application.

Instead, make it feel like a personal command center.

## **Proposed visual identity**

# **Shukuchi.**

YOUR LIFE, IN MOTION.

Midnight#171A24

Violet#9B8AFB

Mint#76C9AE

Amber#F0B96F

**Design principles**

- Dark mode as the primary theme.
- Light mode as an alternative.
- Rounded cards and subtle borders.
- Generous spacing and clean typography.
- Soft accent colors.
- Minimal gradients.
- Smooth transitions and micro-interactions.

## **Proposed navigation**

I recommend five bottom navigation items:

**Shukuchi**

# **Good evening.**

Sunday, December 6

TODAY

# **04**

Upcoming events

PAYMENTS

# **₱2,450**

Upcoming payments

**Today's schedule**

08:00 AM

**Take Vitamin C**

Medicine

10:00 AM

**Project meeting**

Meeting

02:00 PM

**Pay internet bill**

Payment

06:00 PM

**Buy groceries**

Reminder

Home

Calendar

Tasks

Payments

Settings

Conceptual dashboard mockup · Not a live application

The five navigation destinations:

1. **Home** – Daily overview and upcoming activities.
2. **Calendar** – Month, week, day, and agenda views.
3. **Tasks** – Reminders, to-dos, and medicine tracking.
4. **Payments** – Upcoming bills, subscriptions, and payment history.
5. **Settings** – Preferences, categories, notifications, backup.

I would also implement a floating `+` button accessible from the main screens. It opens a quick-add menu for creating an event, reminder, medicine schedule, payment, meeting, or birthday.

## **Calendar experience**

The calendar should have two major viewing modes.

[Color-Coded Calendar UI for Productivity (Rebound) by Diana Larussa on Dribbble](https://images.openai.com/static-rsc-4/sE0l3m95KbSs8zffu0WpuQ5AjMJq9TVG1xI7ooRjC2GK1qw7QEPI5t_JfWnN-T_peGvOD61woqx8ruGvLHiDGK69DUhKMsuBFkyM_YBblZfCKNRi3D9ZQ4ueDB7YPixlgqQPJAvypwoc9H3hXMfwYp-gkE7eSZsUYJUQPAjfIh4?purpose=inline)

**Month view**

See the entire month with color-coded event indicators.

[Daily Planner App For Smarter Time Management | Arcush](https://images.openai.com/static-rsc-4/5x4VP6RmpMBLpPKEuEXkuSicMIADyKCs6y8vk5Fko1oO5ilIvyltY9zOdufR94L29UDu_xyRcTzlHWmbALtHBpfETm2HLuI5aIAmPMzYtztRIJLxAQvnpiLxUIv2JkOWT_2WgEEDaqqHP_eFihWhxDuhpQib5Uz384x1kWaaHs8?purpose=inline)

**Agenda view**

A chronological list of everything scheduled.

Filters should be accessible without leaving the calendar.

Suggested filters:

- All
- Medicine
- Payments
- Meetings
- Birthdays
- Reminders
- Personal
- Work

Allow users to combine filters, for example, showing only Medicine and Meetings.

# **4. Recurring schedules and reminders**

This deserves special attention because recurring events are a major part of Shukuchi.

I recommend implementing a proper recurrence engine instead of simply repeating notifications.

### **Recurrence options**

| Frequency      | Example                            |
| -------------- | ---------------------------------- |
| Once           | Dentist appointment                |
| Daily          | Take medicine                      |
| Every X days   | Take medicine every 2 days         |
| Weekly         | Gym every Monday and Wednesday     |
| Monthly        | Pay internet bill every 15th       |
| Every X months | Vehicle maintenance every 3 months |
| Yearly         | Birthday                           |
| Custom         | Every Tuesday and Thursday         |

Also support:

- Start date.
- Optional end date.
- Repeat until a specific date.
- Repeat a specific number of times.
- Selected weekdays.
- Monthly rules such as the 15th or last Friday.
- Exceptions (skip or reschedule one occurrence).

### **Important: Separate recurrence definitions from occurrences**

For example, you create:

**Pay Internet Bill**

- Amount: ₱1,499
- Recurrence: Monthly
- Due date: Every 15th

The recurrence definition stays the same, but each month's payment gets its own occurrence and payment status.

**Monthly payment schedule**

**December 15**

₱1,499.00

Paid

**January 15**

₱1,499.00

Upcoming

**February 15**

₱1,499.00

Upcoming

**March 15**

₱1,499.00

Upcoming

This is essential for tracking historical payments, medicine adherence, and missed appointments.

### **Notification architecture**

I recommend using Expo Notifications for local notifications.

The notification engine should:

1. Read upcoming occurrences from SQLite.
2. Determine which reminders need to be scheduled.
3. Schedule notifications on the device.
4. Save notification identifiers in the database.
5. Cancel and reschedule notifications when an event changes.
6. Reconcile notifications whenever the app launches.

For example:

## **Medication reminder**

**Vitamin C**

500 mg · After breakfast

8:00 AM

NOTIFICATION PREVIEW

**Shukuchi**

Now

**Time to take your medicine 💊**

Vitamin C — 500 mg. Remember to take it after breakfast.

Taken

Remind me later

One technical consideration: Android's exact alarm permissions and operating-system battery restrictions can affect notification delivery. Expo Notifications supports scheduling and managing local notifications, but you should test on actual devices, not rely exclusively on Expo Go.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://docs.expo.dev\&sz=32)

Expo documentation



**My recommendation:** Implement local notifications first. You do not need Firebase Cloud Messaging or a push notification server for reminders that originate from the user's own device.

Also, notification scheduling should have a configurable scheduling horizon. Don't attempt to schedule thousands of future notifications. Keep a manageable window of upcoming reminders and replenish it as time passes.

# **5. Database architecture**

I would use SQLite as the primary database initially, with a schema that can eventually be synchronized to PostgreSQL.

Here is the proposed database structure.

| Table               | Responsibility                                  |
| ------------------- | ----------------------------------------------- |
| `events`            | Common calendar and schedule records            |
| `categories`        | Custom event categories                         |
| `recurrence_rules`  | Recurrence configurations                       |
| `event_occurrences` | Individual recurring instances                  |
| `reminders`         | Reminder configurations                         |
| `notification_logs` | Notification scheduling and delivery references |
| `medications`       | Medication information                          |
| `medication_logs`   | Taken, skipped, or missed records               |
| `payments`          | Payment definitions                             |
| `payment_logs`      | Individual payment records                      |
| `contacts`          | People associated with events                   |
| `event_contacts`    | Event participant relationships                 |
| `settings`          | User preferences                                |

### **Example event structure**

```
type Event = {
  id: string;
  title: string;
  description?: string;

  type:
    | "medicine"
    | "payment"
    | "meeting"
    | "birthday"
    | "reminder"
    | "personal"
    | "work";

  categoryId?: string;

  startAt: string;
  endAt?: string;
  isAllDay: boolean;

  recurrenceRuleId?: string;

  status:
    | "scheduled"
    | "completed"
    | "cancelled";

  createdAt: string;
  updatedAt: string;
};
```

### **Important database design decisions**

**1. Use UUIDs**

Even if the application starts offline, globally unique IDs will make future synchronization easier.

**2. Store timestamps consistently**

Store timestamps in UTC, and maintain the user's timezone separately. Handle all-day dates as calendar dates rather than UTC timestamps to avoid dates shifting unexpectedly.

**3. Don't overwrite historical records**

If a recurring payment is marked paid, retain that occurrence and its payment record.

**4. Support exceptions**

If a recurring meeting is moved from Wednesday to Thursday, only that occurrence should change unless the user explicitly chooses to change the entire series.

**5. Track notification identifiers**

This makes it possible to cancel outdated notifications when users modify their schedules.

**6. Protect personal data**

Medication information, financial records, and personal appointments should remain private. Consider database encryption, secure backups, and encrypted cloud synchronization. Expo SQLite supports SQLCipher configuration, subject to native build requirements and platform compatibility.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://docs.expo.dev\&sz=32)

Expo documentation



# **6. Suggested project structure**

I recommend a feature-based architecture rather than organizing everything around generic components.

```
shukuchi/
│
├── app/
│   ├── (tabs)/
│   │   ├── index.tsx
│   │   ├── calendar.tsx
│   │   ├── tasks.tsx
│   │   ├── payments.tsx
│   │   └── settings.tsx
│   │
│   ├── events/
│   │   ├── [id].tsx
│   │   └── create.tsx
│   │
│   ├── medications/
│   ├── meetings/
│   ├── birthdays/
│   └── categories/
│
├── src/
│   ├── components/
│   │   ├── ui/
│   │   ├── calendar/
│   │   ├── events/
│   │   └── forms/
│   │
│   ├── features/
│   │   ├── dashboard/
│   │   ├── calendar/
│   │   ├── events/
│   │   ├── medications/
│   │   ├── payments/
│   │   ├── meetings/
│   │   ├── birthdays/
│   │   └── reminders/
│   │
│   ├── database/
│   │   ├── schema/
│   │   ├── migrations/
│   │   ├── repositories/
│   │   └── database.ts
│   │
│   ├── services/
│   │   ├── notification.service.ts
│   │   ├── recurrence.service.ts
│   │   ├── calendar.service.ts
│   │   └── sync.service.ts
│   │
│   ├── stores/
│   ├── hooks/
│   ├── utils/
│   ├── constants/
│   └── types/
│
├── assets/
├── app.json
└── package.json
```

The key separation is:

- **Features:** UI and module-specific behavior.
- **Repositories:** Database access.
- **Services:** Business logic.
- **Stores:** Shared application state.
- **Components:** Reusable visual elements.

For example, the calendar shouldn't directly query SQLite. It should use a repository or service that retrieves and prepares the schedule data.

This will make the application much easier to maintain as you add features.

# **7. Development roadmap**

I would build Shukuchi in phases. Don't try to implement everything simultaneously.

Phase 1

**Foundation and design system**

- Expo project setup.
- Navigation and layouts.
- Dark/light themes.
- Reusable UI components.
- SQLite database setup.
- Categories and event types.
- Basic CRUD operations.

Deliverable: A functioning application foundation.

Phase 2

**Calendar and event management**

- Monthly calendar.
- Weekly and daily views.
- Agenda/list view.
- Event creation and editing.
- Filtering and search.
- Recurring events.
- Event completion and cancellation.

Deliverable: Fully functional scheduling application.

Phase 3

**Notification system**

- Local notifications.
- Multiple reminders per event.
- Recurring notifications.
- Notification actions.
- Notification rescheduling.
- Notification history.
- Permission management.

Deliverable: Reliable reminder system.

Phase 4

**Specialized modules**

- Medication tracking.
- Payment tracking.
- Meetings and appointments.
- Birthdays and anniversaries.
- Payment and medication history.

Deliverable: Complete personal management application.

Phase 5

**Advanced features**

- Supabase authentication.
- Cloud backup and synchronization.
- Data export and import.
- Calendar integrations.
- Home screen widgets.
- Statistics and insights.

Deliverable: Production-ready, multi-device application.

# **8. Additional features worth considering**

These are features I think would make Shukuchi particularly useful.

| Feature                | Description                                      | Priority |
| ---------------------- | ------------------------------------------------ | -------- |
| Quick Add              | Quickly create an event from anywhere            | High     |
| Global Search          | Search events, payments, medicine, and people    | High     |
| Smart Overview         | Show today's priorities and upcoming obligations | High     |
| Snooze                 | Postpone a reminder                              | High     |
| Overdue Detection      | Automatically identify missed payments and tasks | High     |
| Custom Categories      | Create your own categories and colors            | High     |
| Backup & Restore       | Export and restore application data              | High     |
| Calendar Integration   | Import Google Calendar events                    | Medium   |
| Home Screen Widgets    | Show upcoming schedules without opening the app  | Medium   |
| Natural Language Input | "Pay internet bill every 15th"                   | Medium   |
| Spending Overview      | Monthly recurring payment summary                | Medium   |
| Medication Insights    | Review medication adherence                      | Medium   |

### **A feature I particularly recommend: Daily Briefing**

Every morning, Shukuchi could display something like:

MONDAY · DAILY BRIEFING

# **Your day ahead.**

You have 5 scheduled activities today.

# **2**

Appointments

# **1**

Payment due

# **2**

Medicine reminders

# **0**

Overdue items

**Today's priorities**

- Take morning medication.
- Attend project meeting.
- Pay electricity bill.
- Prepare for tomorrow's appointment.

This gives you an immediate understanding of what needs attention without navigating through multiple screens.

# **9. Technical considerations**

A few things I would establish early:

**Offline-first architecture**

SQLite is the source of truth on the device. All creation, editing, and completion operations should work offline. Synchronization should be an additional capability, not a requirement.

**Recurring events**

Use recurrence rules inspired by the iCalendar RRULE standard. Don't implement recurrence using simple date increments because monthly and yearly schedules have edge cases.

**Notifications**

Use `expo-notifications` and maintain a notification scheduling service independent of the UI. Test Android exact-alarm behavior and device restart scenarios.

**Calendar integrations**

Treat external calendar events as a separate source. Avoid automatically duplicating events between Shukuchi and Google Calendar.

**Medication tracking**

Shukuchi should track reminders and user-reported intake, not prescribe medication or automatically determine whether a dose should be taken after a missed dose.

# **10. Final recommended stack**

Here is the stack I would actually commit to for the first release.

| Layer                | Technology               |
| -------------------- | ------------------------ |
| Framework            | React Native             |
| Development platform | Expo SDK 58              |
| Language             | TypeScript               |
| Navigation           | Expo Router              |
| Styling              | NativeWind               |
| UI components        | Custom component library |
| Icons                | Lucide React Native      |
| Animations           | Reanimated               |
| Database             | Expo SQLite              |
| ORM                  | Drizzle ORM              |
| State                | Zustand                  |
| Server state         | TanStack Query           |
| Forms                | React Hook Form          |
| Validation           | Zod                      |
| Dates                | date-fns                 |
| Notifications        | Expo Notifications       |
| Backend              | Supabase (later)         |
| Database server      | PostgreSQL (later)       |
| Builds               | EAS Build                |

Expo SDK 58 is the current documented SDK generation as of December 2026. Expo Router and SQLite have official support and documentation for this architecture.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://docs.expo.dev\&sz=32)

Expo documentation+2

&#x20;Supabase also provides an official Expo integration path.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://supabase.com\&sz=32)

Supabase Docs+1



Useful documentation:

- [Expo Documentation](https://docs.expo.dev/?utm_source=chatgpt.com)
- [Expo Router](https://docs.expo.dev/router/introduction/?utm_source=chatgpt.com)
- [Expo SQLite](https://docs.expo.dev/versions/latest/sdk/sqlite/?utm_source=chatgpt.com)
- [Expo Notifications](https://docs.expo.dev/versions/latest/sdk/notifications/?utm_source=chatgpt.com)
- [Drizzle ORM](https://orm.drizzle.team/?utm_source=chatgpt.com)
- [Supabase](https://supabase.com/docs?utm_source=chatgpt.com)

# **11. My recommendation before development**

I would establish three product decisions before writing code:

1. **Personal or multi-user:** Is Shukuchi strictly for your personal use, or should its architecture eventually support multiple users?
2. **Offline or cloud:** Should the first version store everything locally, with cloud backup introduced later?
3. **Visual direction:** Should we use a dark-first premium interface, or a light-first minimalist interface?

My own choices would be:

- Personal application initially, but user-account-ready architecture.
- Offline-first with SQLite.
- Dark-first premium minimalist design.
- Supabase integration later.

**One final architectural recommendation:** Keep the calendar as the heart of Shukuchi. Payments, medication, birthdays, and meetings should all feed into that same calendar. The dashboard, list view, and notification engine should simply be different ways of interacting with the same underlying schedule data.

That will make Shukuchi feel like one cohesive product rather than several unrelated applications bundled together.