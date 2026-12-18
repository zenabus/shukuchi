import React from 'react';
import { ActivityIndicator, Pressable, Text, View, type PressableProps } from 'react-native';
import { useAppTheme } from '@/constants/theme';

export type ButtonVariant = 'primary' | 'secondary' | 'mint' | 'emerald' | 'amber' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends Omit<PressableProps, 'children'> {
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: React.ReactNode;
  loading?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[44px] px-3.5 py-2 rounded-xl',
  md: 'min-h-[46px] px-4 py-2.5 rounded-xl',
  lg: 'min-h-[52px] px-5 py-3 rounded-2xl',
};

const TEXT_SIZES: Record<ButtonSize, string> = {
  sm: 'text-xs',
  md: 'text-sm',
  lg: 'text-base',
};

/**
 * Solid action button with theme-aware WCAG AA contrast.
 * Outline-only action buttons are strictly prohibited by UI consistency rules.
 */
export function Button({
  label,
  variant = 'primary',
  size = 'md',
  icon,
  loading = false,
  className = '',
  disabled,
  style,
  ...props
}: ButtonProps) {
  const { colors } = useAppTheme();

  const palette = (() => {
    switch (variant) {
      case 'primary':
        return { bg: colors.primary, fg: colors.primaryTextOnFill };
      case 'mint':
      case 'emerald':
        return { bg: colors.emerald, fg: colors.emeraldTextOnFill };
      case 'amber':
        return { bg: colors.amber, fg: colors.amberTextOnFill };
      case 'danger':
        return { bg: colors.danger, fg: colors.dangerTextOnFill };
      case 'secondary':
      default:
        return { bg: colors.elevated, fg: colors.text };
    }
  })();

  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(isDisabled), busy: loading }}
      disabled={isDisabled}
      className={`flex-row items-center justify-center gap-2 ${SIZE_CLASSES[size]} ${
        isDisabled ? 'opacity-50' : 'active:opacity-85'
      } ${className}`}
      style={[{ backgroundColor: palette.bg }, typeof style === 'function' ? undefined : style]}
      {...props}
    >
      {loading ? (
        <ActivityIndicator size="small" color={palette.fg} />
      ) : icon ? (
        <View>{icon}</View>
      ) : null}
      <Text
        className={`font-semibold ${TEXT_SIZES[size]}`}
        style={{ color: palette.fg }}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
  );
}
