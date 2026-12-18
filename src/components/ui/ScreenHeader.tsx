import React from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { IconButton } from '@/components/ui/IconButton';
import { useAppTheme } from '@/constants/theme';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  onBackPress?: () => void;
  rightSlot?: React.ReactNode;
}

/**
 * Standardized top header for stack and modal screens, providing consistent
 * accessible back navigation and trailing action placement.
 */
export function ScreenHeader({
  title,
  subtitle,
  showBack = true,
  onBackPress,
  rightSlot,
}: ScreenHeaderProps) {
  const router = useRouter();
  const { colors } = useAppTheme();

  const handleBack = () => {
    if (onBackPress) {
      onBackPress();
      return;
    }
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  return (
    <View
      className="flex-row items-center justify-between px-4 pb-3 pt-2"
      style={{
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        backgroundColor: colors.background,
      }}
    >
      <View className="flex-1 flex-row items-center gap-3">
        {showBack ? (
          <IconButton
            icon={<ArrowLeft size={20} color={colors.text} />}
            accessibilityLabel="Go back"
            accessibilityHint="Returns to the previous screen"
            tooltip="Back"
            onPress={handleBack}
          />
        ) : null}
        <View className="flex-1">
          <Text
            className="text-xl font-bold tracking-tight"
            style={{ color: colors.text }}
            numberOfLines={1}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text
              className="mt-0.5 text-xs"
              style={{ color: colors.textSecondary }}
              numberOfLines={1}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>
      {rightSlot ? <View className="ml-2 flex-row items-center gap-2">{rightSlot}</View> : null}
    </View>
  );
}
