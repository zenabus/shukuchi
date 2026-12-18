import React from 'react';
import { Text, View } from 'react-native';
import { useAppTheme } from '@/constants/theme';

export type PillTone = 'primary' | 'emerald' | 'amber' | 'indigo' | 'rose' | 'sky' | 'danger' | 'neutral';

interface StatusPillProps {
  label: string;
  /** Semantic tone automatically resolving WCAG AA dark/light colors */
  tone?: PillTone;
  /** Custom hex color fallback (used when tone is omitted) */
  color?: string;
  /** Optional custom tinted background */
  tint?: string;
  icon?: React.ReactNode;
  tabular?: boolean;
}

export function StatusPill({
  label,
  tone,
  color,
  tint,
  icon,
  tabular = false,
}: StatusPillProps) {
  const { colors, isDark } = useAppTheme();

  const resolved = (() => {
    if (tone) {
      switch (tone) {
        case 'emerald':
          return { fg: colors.emerald, bg: colors.emeraldTint };
        case 'amber':
          return { fg: colors.amber, bg: colors.amberTint };
        case 'indigo':
          return { fg: colors.indigo, bg: colors.indigoTint };
        case 'rose':
          return { fg: colors.rose, bg: colors.roseTint };
        case 'sky':
          return { fg: colors.sky, bg: colors.skyTint };
        case 'danger':
          return { fg: colors.danger, bg: colors.dangerTint };
        case 'neutral':
          return { fg: colors.textSecondary, bg: colors.elevated };
        case 'primary':
        default:
          return { fg: colors.primary, bg: colors.primaryTint };
      }
    }

    const fgColor = color ?? colors.primary;
    const bgColor = tint ?? `${fgColor}${isDark ? '24' : '1C'}`;
    return { fg: fgColor, bg: bgColor };
  })();

  return (
    <View
      className="flex-row items-center gap-1 self-start rounded-full px-2.5 py-1"
      style={{ backgroundColor: resolved.bg }}
    >
      {icon ? <View>{icon}</View> : null}
      <Text
        className="text-xs font-semibold"
        style={[
          { color: resolved.fg },
          tabular ? { fontVariant: ['tabular-nums'] } : undefined,
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
}
