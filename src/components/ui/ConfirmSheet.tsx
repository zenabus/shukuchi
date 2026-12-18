import React from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { AlertTriangle } from 'lucide-react-native';
import { Button, type ButtonVariant } from '@/components/ui/Button';
import { useAppTheme } from '@/constants/theme';

interface ConfirmSheetProps {
  visible: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmVariant?: ButtonVariant;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Standardized bottom confirmation sheet for destructive or significant actions.
 * Strictly uses solid action buttons (no outline-only buttons).
 */
export function ConfirmSheet({
  visible,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  confirmVariant = 'danger',
  onConfirm,
  onCancel,
}: ConfirmSheetProps) {
  const { colors } = useAppTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View className="flex-1 justify-end bg-black/60">
        <Pressable
          accessible={false}
          className="flex-1"
          onPress={onCancel}
        />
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
              style={{
                backgroundColor:
                  confirmVariant === 'danger' ? colors.dangerTint : colors.primaryTint,
              }}
            >
              <AlertTriangle
                size={20}
                color={confirmVariant === 'danger' ? colors.danger : colors.primary}
              />
            </View>
            <View className="flex-1">
              <Text className="text-lg font-bold" style={{ color: colors.text }}>
                {title}
              </Text>
              <Text
                className="mt-1 text-sm leading-5"
                style={{ color: colors.textSecondary }}
              >
                {description}
              </Text>
            </View>
          </View>

          <View className="mt-6 flex-row gap-3">
            <Button
              label={cancelLabel}
              variant="secondary"
              className="flex-1"
              onPress={onCancel}
            />
            <Button
              label={confirmLabel}
              variant={confirmVariant}
              className="flex-1"
              onPress={onConfirm}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}
