import React from 'react';
import { Pressable, View, type ViewProps } from 'react-native';
import { useAppTheme } from '@/constants/theme';

interface CardProps extends ViewProps {
  children: React.ReactNode;
  className?: string;
  /** Optional 3px semantic accent bar along the leading edge */
  accentColor?: string;
  /** Makes the entire card interactive with press feedback */
  onPress?: () => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  padded?: boolean;
}

export function Card({
  children,
  className = '',
  accentColor,
  onPress,
  accessibilityLabel,
  accessibilityHint,
  padded = true,
  style,
  ...props
}: CardProps) {
  const { colors, isDark } = useAppTheme();

  const containerStyle = [
    {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderWidth: 1,
      ...(isDark
        ? {}
        : {
            shadowColor: '#0A161F',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.04,
            shadowRadius: 8,
            elevation: 1,
          }),
    },
    style,
  ];

  const innerContent = (
    <>
      {accentColor ? (
        <View
          className="absolute bottom-3 left-0 top-3 w-1 rounded-r-full"
          style={{ backgroundColor: accentColor }}
        />
      ) : null}
      {children}
    </>
  );

  const paddingClass = padded ? (accentColor ? 'py-4 pl-4 pr-4' : 'p-4') : '';

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        onPress={onPress}
        className={`overflow-hidden rounded-2xl active:opacity-85 ${paddingClass} ${className}`}
        style={containerStyle}
      >
        {innerContent}
      </Pressable>
    );
  }

  return (
    <View
      className={`overflow-hidden rounded-2xl ${paddingClass} ${className}`}
      style={containerStyle}
      {...props}
    >
      {innerContent}
    </View>
  );
}
