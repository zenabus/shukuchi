import React from 'react';
import { Text, View } from 'react-native';
import { Sparkles } from 'lucide-react-native';
import { useAppTheme } from '@/constants/theme';

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}

export function EmptyState({ title, description, icon, action }: EmptyStateProps) {
  const { colors } = useAppTheme();

  return (
    <View
      className="items-center justify-center rounded-2xl px-6 py-8"
      style={{
        backgroundColor: colors.surface,
        borderColor: colors.border,
        borderWidth: 1,
      }}
    >
      <View
        className="mb-3 h-12 w-12 items-center justify-center rounded-2xl"
        style={{ backgroundColor: colors.primaryTint }}
      >
        {icon ?? <Sparkles size={22} color={colors.primary} />}
      </View>
      <Text
        className="text-center text-base font-semibold"
        style={{ color: colors.text }}
      >
        {title}
      </Text>
      <Text
        className="mt-1.5 max-w-[260px] text-center text-sm leading-5"
        style={{ color: colors.textSecondary }}
      >
        {description}
      </Text>
      {action ? <View className="mt-5">{action}</View> : null}
    </View>
  );
}
