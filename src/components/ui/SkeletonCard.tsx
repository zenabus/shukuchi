import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useAppTheme } from '@/constants/theme';

interface SkeletonCardProps {
  lines?: number;
  className?: string;
}

/**
 * Calm pulsing placeholder shown while local SQLite queries initialize,
 * preventing empty-state flicker on app launch.
 */
export function SkeletonCard({ lines = 2, className = '' }: SkeletonCardProps) {
  const { colors } = useAppTheme();
  const reducedMotion = useReducedMotion();
  const opacity = useSharedValue(0.45);

  useEffect(() => {
    if (reducedMotion) return;
    opacity.set(
      withRepeat(
        withSequence(
          withTiming(0.85, { duration: 750 }),
          withTiming(0.45, { duration: 750 })
        ),
        -1,
        false
      )
    );
  }, [opacity, reducedMotion]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderWidth: 1,
        },
        animatedStyle,
      ]}
      className={`rounded-2xl p-4 ${className}`}
    >
      <View className="flex-row items-center gap-3">
        <View
          className="h-10 w-10 rounded-xl"
          style={{ backgroundColor: colors.elevated }}
        />
        <View className="flex-1 gap-2">
          <View
            className="h-3.5 w-3/5 rounded-full"
            style={{ backgroundColor: colors.elevated }}
          />
          {lines > 1 ? (
            <View
              className="h-2.5 w-2/5 rounded-full"
              style={{ backgroundColor: colors.elevated }}
            />
          ) : null}
        </View>
      </View>
    </Animated.View>
  );
}
