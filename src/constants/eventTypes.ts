export const EVENT_TYPES = [
  'medicine',
  'payment',
  'meeting',
  'birthday',
  'reminder',
  'personal',
  'work',
] as const;

export type EventType = (typeof EVENT_TYPES)[number];

export interface EventTypeMeta {
  type: EventType;
  label: string;
  /** Default color (dark-mode canonical; prefer darkColor / lightColor via useAppTheme) */
  color: string;
  darkColor: string;
  lightColor: string;
  darkTint: string;
  lightTint: string;
  icon: string;
}

export const EVENT_TYPE_META: Record<EventType, EventTypeMeta> = {
  medicine: {
    type: 'medicine',
    label: 'Medicine',
    color: '#34D399',
    darkColor: '#34D399',
    lightColor: '#047857',
    darkTint: 'rgba(52, 211, 153, 0.15)',
    lightTint: 'rgba(4, 120, 87, 0.12)',
    icon: 'Pill',
  },
  payment: {
    type: 'payment',
    label: 'Payments',
    color: '#F5B952',
    darkColor: '#F5B952',
    lightColor: '#B45309',
    darkTint: 'rgba(245, 185, 82, 0.16)',
    lightTint: 'rgba(180, 83, 9, 0.12)',
    icon: 'Wallet',
  },
  meeting: {
    type: 'meeting',
    label: 'Meetings',
    color: '#818CF8',
    darkColor: '#818CF8',
    lightColor: '#4F46E5',
    darkTint: 'rgba(129, 140, 248, 0.16)',
    lightTint: 'rgba(79, 70, 229, 0.12)',
    icon: 'Users',
  },
  birthday: {
    type: 'birthday',
    label: 'Birthdays',
    color: '#FB7185',
    darkColor: '#FB7185',
    lightColor: '#BE123C',
    darkTint: 'rgba(251, 113, 133, 0.16)',
    lightTint: 'rgba(190, 18, 60, 0.12)',
    icon: 'Cake',
  },
  reminder: {
    type: 'reminder',
    label: 'Reminders',
    color: '#38BDF8',
    darkColor: '#38BDF8',
    lightColor: '#0369A1',
    darkTint: 'rgba(56, 189, 248, 0.16)',
    lightTint: 'rgba(3, 105, 161, 0.12)',
    icon: 'Bell',
  },
  personal: {
    type: 'personal',
    label: 'Personal',
    color: '#22D3EE',
    darkColor: '#22D3EE',
    lightColor: '#0E7490',
    darkTint: 'rgba(34, 211, 238, 0.15)',
    lightTint: 'rgba(14, 116, 144, 0.12)',
    icon: 'User',
  },
  work: {
    type: 'work',
    label: 'Work',
    color: '#A78BFA',
    darkColor: '#A78BFA',
    lightColor: '#6D28D9',
    darkTint: 'rgba(167, 139, 250, 0.16)',
    lightTint: 'rgba(109, 40, 217, 0.12)',
    icon: 'Briefcase',
  },
};
