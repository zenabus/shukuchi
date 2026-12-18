import React, { useState } from 'react';
import { Text, TextInput, View, type TextInputProps } from 'react-native';
import { useAppTheme } from '@/constants/theme';

interface FormFieldProps extends TextInputProps {
  label: string;
  error?: string;
  helperText?: string;
  leadingIcon?: React.ReactNode;
  trailingSlot?: React.ReactNode;
}

export function FormField({
  label,
  error,
  helperText,
  leadingIcon,
  trailingSlot,
  className = '',
  onFocus,
  onBlur,
  ...props
}: FormFieldProps) {
  const { colors } = useAppTheme();
  const [focused, setFocused] = useState(false);

  const borderColor = error
    ? colors.danger
    : focused
      ? colors.primary
      : colors.border;

  return (
    <View className="mb-4">
      <Text
        className="mb-1.5 text-[11px] font-semibold uppercase tracking-widest"
        style={{ color: colors.textSecondary }}
      >
        {label}
      </Text>
      <View
        className="flex-row items-center rounded-xl px-3.5"
        style={{
          backgroundColor: colors.elevated,
          borderColor,
          borderWidth: focused || error ? 1.5 : 1,
          minHeight: props.multiline ? 84 : 46,
        }}
      >
        {leadingIcon ? <View className="mr-2.5">{leadingIcon}</View> : null}
        <TextInput
          placeholderTextColor={colors.textMuted}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          className={`flex-1 py-2.5 text-sm ${className}`}
          style={{
            color: colors.text,
            textAlignVertical: props.multiline ? 'top' : 'center',
          }}
          {...props}
        />
        {trailingSlot ? <View className="ml-2">{trailingSlot}</View> : null}
      </View>
      {error ? (
        <Text className="mt-1 text-xs font-medium" style={{ color: colors.danger }}>
          {error}
        </Text>
      ) : helperText ? (
        <Text className="mt-1 text-xs" style={{ color: colors.textMuted }}>
          {helperText}
        </Text>
      ) : null}
    </View>
  );
}
