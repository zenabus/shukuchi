import React from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { Repeat } from 'lucide-react-native';
import { Button } from '@/components/ui/Button';
import { useAppTheme } from '@/constants/theme';

export type RecurrenceMutationScope = 'single' | 'series';

interface RecurrenceScopeSheetProps {
  visible: boolean;
  actionTitle: string;
  description?: string;
  isDestructive?: boolean;
  onSelect: (scope: RecurrenceMutationScope) => void;
  onCancel: () => void;
}

/**
 * Standardized recurring mutation prompt ("This occurrence only" vs "This and future / entire series")
 * ensuring historical logs are never accidentally overwritten.
 */
export function RecurrenceScopeSheet({
  visible,
  actionTitle,
  description = 'Past completed logs are always preserved.',
  isDestructive = false,
  onSelect,
  onCancel,
}: RecurrenceScopeSheetProps) {
  const { colors } = useAppTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View className="flex-1 justify-end bg-black/60">
        <Pressable accessible={false} className="flex-1" onPress={onCancel} />
        <View
          className="rounded-t-3xl px-5 pb-8 pt-5"
          style={{
            backgroundColor: colors.surface,
            borderTopWidth: 1,
            borderColor: colors.border,
          }}
        >
          <View
            className="mb-4 h-1 w-10 self-center rounded-full"
            style={{ backgroundColor: colors.border }}
          />
          <View className="flex-row items-start gap-3">
            <View
              className="h-11 w-11 items-center justify-center rounded-2xl"
              style={{ backgroundColor: colors.primaryTint }}
            >
              <Repeat size={20} color={colors.primary} />
            </View>
            <View className="flex-1">
              <Text className="text-lg font-bold" style={{ color: colors.text }}>
                {actionTitle}
              </Text>
              <Text
                className="mt-1 text-sm leading-5"
                style={{ color: colors.textSecondary }}
              >
                {description}
              </Text>
            </View>
          </View>

          <View className="mt-6 gap-2.5">
            <Button
              label="This occurrence only"
              variant="primary"
              onPress={() => onSelect('single')}
            />
            <Button
              label="This and future occurrences"
              variant={isDestructive ? 'danger' : 'amber'}
              onPress={() => onSelect('series')}
            />
            <Button label="Cancel" variant="secondary" onPress={onCancel} />
          </View>
        </View>
      </View>
    </Modal>
  );
}
