import { useColorScheme } from 'nativewind';
import { EVENT_TYPE_META, type EventType } from '@/constants/eventTypes';

export const THEME_COLORS = {
  dark: {
    background: '#071016',
    surface: '#0E1A24',
    elevated: '#162634',
    border: '#213647',
    text: '#F0F7FA',
    textSecondary: '#8EA8B8',
    textMuted: '#5B7586',
    primary: '#22D3EE',
    primaryTextOnFill: '#071016',
    primaryTint: 'rgba(34, 211, 238, 0.15)',
    emerald: '#34D399',
    emeraldTextOnFill: '#071016',
    emeraldTint: 'rgba(52, 211, 153, 0.15)',
    amber: '#F5B952',
    amberTextOnFill: '#071016',
    amberTint: 'rgba(245, 185, 82, 0.16)',
    indigo: '#818CF8',
    indigoTextOnFill: '#071016',
    indigoTint: 'rgba(129, 140, 248, 0.16)',
    rose: '#FB7185',
    roseTextOnFill: '#071016',
    roseTint: 'rgba(251, 113, 133, 0.16)',
    sky: '#38BDF8',
    skyTextOnFill: '#071016',
    skyTint: 'rgba(56, 189, 248, 0.16)',
    danger: '#F87171',
    dangerTextOnFill: '#071016',
    dangerTint: 'rgba(248, 113, 113, 0.16)',
    // Legacy alias kept for compatibility
    mint: '#34D399',
  },
  light: {
    background: '#F4F8FA',
    surface: '#FFFFFF',
    elevated: '#E8F0F5',
    border: '#D4E1EA',
    text: '#0A161F',
    textSecondary: '#476070',
    textMuted: '#748D9D',
    primary: '#0E7490',
    primaryTextOnFill: '#FFFFFF',
    primaryTint: 'rgba(14, 116, 144, 0.12)',
    emerald: '#047857',
    emeraldTextOnFill: '#FFFFFF',
    emeraldTint: 'rgba(4, 120, 87, 0.12)',
    amber: '#B45309',
    amberTextOnFill: '#FFFFFF',
    amberTint: 'rgba(180, 83, 9, 0.12)',
    indigo: '#4F46E5',
    indigoTextOnFill: '#FFFFFF',
    indigoTint: 'rgba(79, 70, 229, 0.12)',
    rose: '#BE123C',
    roseTextOnFill: '#FFFFFF',
    roseTint: 'rgba(190, 18, 60, 0.12)',
    sky: '#0369A1',
    skyTextOnFill: '#FFFFFF',
    skyTint: 'rgba(3, 105, 161, 0.12)',
    danger: '#DC2626',
    dangerTextOnFill: '#FFFFFF',
    dangerTint: 'rgba(220, 38, 38, 0.12)',
    // Legacy alias kept for compatibility
    mint: '#047857',
  },
} as const;

export type AppThemePalette = (typeof THEME_COLORS)['dark'] | (typeof THEME_COLORS)['light'];

export interface ResolvedEventTypeStyle {
  color: string;
  tint: string;
  textOnFill: string;
  label: string;
  icon: string;
}

/**
 * Returns the active Shukuchi Abyssal (dark) or Glacier (light) theme palette
 * along with WCAG AA contrast helpers for event types and badges.
 */
export function useAppTheme() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme !== 'light';
  const colors = isDark ? THEME_COLORS.dark : THEME_COLORS.light;

  const getEventTypeStyle = (eventType: EventType): ResolvedEventTypeStyle => {
    const meta = EVENT_TYPE_META[eventType] ?? EVENT_TYPE_META.personal;
    return {
      color: isDark ? meta.darkColor : meta.lightColor,
      tint: isDark ? meta.darkTint : meta.lightTint,
      textOnFill: isDark ? '#071016' : '#FFFFFF',
      label: meta.label,
      icon: meta.icon,
    };
  };

  return { isDark, colors, getEventTypeStyle };
}
