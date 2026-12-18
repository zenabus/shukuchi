import React, { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View, type PressableProps } from 'react-native';
import { useAppTheme } from '@/constants/theme';

interface IconButtonProps extends Omit<PressableProps, 'children'> {
  icon: React.ReactNode;
  accessibilityLabel: string;
  accessibilityHint?: string;
  /** Short caption shown on long-press tooltip (defaults to accessibilityLabel) */
  tooltip?: string;
  variant?: 'elevated' | 'primary' | 'emerald' | 'danger' | 'ghost';
  className?: string;
}

/**
 * Accessible icon-only button enforcing a minimum 44x44 hit target
 * and a long-press tooltip popover for discoverability.
 */
export function IconButton({
  icon,
  accessibilityLabel,
  accessibilityHint,
  tooltip,
  variant = 'elevated',
  className = '',
  onLongPress,
  ...props
}: IconButtonProps) {
  const { colors } = useAppTheme();
  const [showTooltip, setShowTooltip] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const backgroundColor = (() => {
    switch (variant) {
      case 'primary':
        return colors.primary;
      case 'emerald':
        return colors.emerald;
      case 'danger':
        return colors.danger;
      case 'ghost':
        return 'transparent';
      case 'elevated':
      default:
        return colors.elevated;
    }
  })();

  const handleLongPress = (event: Parameters<NonNullable<PressableProps['onLongPress']>>[0]) => {
    setShowTooltip(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setShowTooltip(false), 1800);
    onLongPress?.(event);
  };

  return (
    <View className="relative">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        onLongPress={handleLongPress}
        className={`h-11 w-11 items-center justify-center rounded-xl active:opacity-80 ${className}`}
        style={{ backgroundColor }}
        {...props}
      >
        {icon}
      </Pressable>
      {showTooltip ? (
        <View
          pointerEvents="none"
          className="absolute -bottom-9 right-0 z-50 rounded-lg px-2.5 py-1 shadow-md"
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderWidth: 1,
          }}
        >
          <Text
            className="text-[11px] font-semibold"
            style={{ color: colors.text }}
            numberOfLines={1}
          >
            {tooltip ?? accessibilityLabel}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
