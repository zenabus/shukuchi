import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { CheckCircle2, Info, AlertTriangle } from 'lucide-react-native';
import { useAppTheme } from '@/constants/theme';

export type ToastTone = 'success' | 'info' | 'warning' | 'danger';

export interface ToastOptions {
  message: string;
  tone?: ToastTone;
  durationMs?: number;
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastContextValue {
  showToast: (options: ToastOptions) => void;
  hideToast: () => void;
}

const ToastContext = createContext<ToastContextValue>({
  showToast: () => undefined,
  hideToast: () => undefined,
});

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const [toast, setToast] = useState<ToastOptions | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const progress = useSharedValue(0);

  const hideToast = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (clearTimerRef.current) {
      clearTimeout(clearTimerRef.current);
      clearTimerRef.current = null;
    }
    progress.set(withTiming(0, { duration: reducedMotion ? 0 : 160 }));
    clearTimerRef.current = setTimeout(() => {
      setToast(null);
      clearTimerRef.current = null;
    }, reducedMotion ? 0 : 170);
  }, [progress, reducedMotion]);

  const showToast = useCallback(
    (options: ToastOptions) => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      if (clearTimerRef.current) {
        clearTimeout(clearTimerRef.current);
        clearTimerRef.current = null;
      }
      setToast(options);
      progress.set(withTiming(1, { duration: reducedMotion ? 0 : 180 }));
      timerRef.current = setTimeout(() => {
        hideToast();
      }, options.durationMs ?? 3200);
    },
    [hideToast, progress, reducedMotion]
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
    };
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: reducedMotion ? 0 : 12 * (1 - progress.value) }],
  }));

  const toneColor = (() => {
    switch (toast?.tone) {
      case 'success':
        return colors.emerald;
      case 'warning':
        return colors.amber;
      case 'danger':
        return colors.danger;
      case 'info':
      default:
        return colors.primary;
    }
  })();

  const ToneIcon =
    toast?.tone === 'success'
      ? CheckCircle2
      : toast?.tone === 'warning' || toast?.tone === 'danger'
        ? AlertTriangle
        : Info;

  return (
    <ToastContext.Provider value={{ showToast, hideToast }}>
      {children}
      {toast ? (
        <View
          pointerEvents="box-none"
          className="absolute inset-x-4 z-50"
          style={{ bottom: insets.bottom + 88 }}
        >
          <Animated.View
            accessibilityLiveRegion="polite"
            className="flex-row items-center justify-between gap-3 rounded-2xl px-4 py-3 shadow-lg"
            style={[
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderWidth: 1,
              },
              animatedStyle,
            ]}
          >
            <View className="flex-1 flex-row items-center gap-2.5">
              <ToneIcon size={18} color={toneColor} />
              <Text
                className="flex-1 text-sm font-medium"
                style={{ color: colors.text }}
                numberOfLines={2}
              >
                {toast.message}
              </Text>
            </View>
            {toast.actionLabel && toast.onAction ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={toast.actionLabel}
                onPress={() => {
                  toast.onAction?.();
                  hideToast();
                }}
                className="min-h-[36px] justify-center rounded-xl px-3 py-1.5 active:opacity-80"
                style={{ backgroundColor: colors.primary }}
              >
                <Text
                  className="text-xs font-semibold"
                  style={{ color: colors.primaryTextOnFill }}
                >
                  {toast.actionLabel}
                </Text>
              </Pressable>
            ) : null}
          </Animated.View>
        </View>
      ) : null}
    </ToastContext.Provider>
  );
}
