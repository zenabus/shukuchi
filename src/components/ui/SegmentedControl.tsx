import React, { useEffect, useState } from 'react';
import { LayoutChangeEvent, Pressable, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useAppTheme } from '@/constants/theme';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  badge?: number;
}

interface SegmentedControlProps<T extends string> {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (next: T) => void;
  className?: string;
}

/**
 * Animated pill segmented control respecting OS reduced-motion preferences.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  className = '',
}: SegmentedControlProps<T>) {
  const { colors } = useAppTheme();
  const reducedMotion = useReducedMotion();
  const [containerWidth, setContainerWidth] = useState(0);

  const activeIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value)
  );
  const padding = 4;
  const segmentWidth =
    containerWidth > 0 ? (containerWidth - padding * 2) / Math.max(1, options.length) : 0;

  const translateX = useSharedValue(0);

  useEffect(() => {
    const target = activeIndex * segmentWidth;
    if (reducedMotion || segmentWidth === 0) {
      translateX.set(withTiming(target, { duration: 0 }));
    } else {
      translateX.set(
        withSpring(target, {
          damping: 22,
          stiffness: 260,
          mass: 0.7,
        })
      );
    }
  }, [activeIndex, segmentWidth, reducedMotion, translateX]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const handleLayout = (e: LayoutChangeEvent) => {
    setContainerWidth(e.nativeEvent.layout.width);
  };

  return (
    <View
      onLayout={handleLayout}
      accessibilityRole="tablist"
      className={`relative flex-row items-center rounded-2xl p-1 ${className}`}
      style={{
        backgroundColor: colors.elevated,
        borderWidth: 1,
        borderColor: colors.border,
      }}
    >
      {segmentWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          className="absolute bottom-1 left-1 top-1 rounded-xl"
          style={[
            {
              width: segmentWidth,
              backgroundColor: colors.primary,
            },
            indicatorStyle,
          ]}
        />
      ) : null}

      {options.map((opt) => {
        const selected = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={opt.label}
            onPress={() => onChange(opt.value)}
            className="min-h-[40px] flex-1 flex-row items-center justify-center gap-1.5 rounded-xl px-2 py-2"
          >
            <Text
              className="text-xs font-semibold"
              style={{
                color: selected ? colors.primaryTextOnFill : colors.textSecondary,
              }}
              numberOfLines={1}
            >
              {opt.label}
            </Text>
            {typeof opt.badge === 'number' && opt.badge > 0 ? (
              <View
                className="rounded-full px-1.5 py-0.5"
                style={{
                  backgroundColor: selected
                    ? 'rgba(7, 16, 22, 0.2)'
                    : colors.surface,
                }}
              >
                <Text
                  className="text-[10px] font-bold"
                  style={{
                    color: selected ? colors.primaryTextOnFill : colors.text,
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {opt.badge}
                </Text>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}
