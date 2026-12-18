import React, { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Plus, Sparkles, X, ArrowUpRight, Repeat } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';
import { useAppTheme } from '@/constants/theme';
import type { EventType } from '@/constants/eventTypes';
import { EventTypeIcon } from '@/components/ui/EventTypeIcon';
import { StatusPill } from '@/components/ui/StatusPill';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { useToast } from '@/components/ui/ToastProvider';
import { getDaysInMonth } from 'date-fns';
import { parseNaturalInput } from '@/services/nlp.service';
import { eventsRepository } from '@/database/repositories/events.repository';
import { settingsRepository } from '@/database/repositories/settings.repository';
import { useAppStore } from '@/stores/appStore';
import { toLocalDateString } from '@/utils/date';
import { invalidateEventQueries } from '@/utils/invalidateEventQueries';

const QUICK_ADD_TILES: readonly {
  eventType: EventType;
  label: string;
  caption: string;
}[] = [
  { eventType: 'personal', label: 'Event', caption: 'Personal or work' },
  { eventType: 'reminder', label: 'Reminder', caption: 'Task or deadline' },
  { eventType: 'medicine', label: 'Medicine', caption: 'Intake schedule' },
  { eventType: 'payment', label: 'Payment', caption: 'Bill or subscription' },
  { eventType: 'meeting', label: 'Meeting', caption: 'Call or appointment' },
  { eventType: 'birthday', label: 'Birthday', caption: 'Important date' },
];

export function FloatingQuickAdd() {
  const [open, setOpen] = useState(false);
  const [nlpText, setNlpText] = useState('');
  const [saving, setSaving] = useState(false);

  const router = useRouter();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const userId = useAppStore((s) => s.userId);
  const { colors, isDark, getEventTypeStyle } = useAppTheme();
  const { showToast } = useToast();
  const reducedMotion = useReducedMotion();

  const sheetTranslateY = useSharedValue(48);
  const sheetOpacity = useSharedValue(0);

  useEffect(() => {
    if (open) {
      if (reducedMotion) {
        sheetTranslateY.set(0);
        sheetOpacity.set(1);
      } else {
        sheetTranslateY.set(withSpring(0, { damping: 22, stiffness: 260, mass: 0.8 }));
        sheetOpacity.set(withTiming(1, { duration: 180 }));
      }
    } else {
      sheetTranslateY.set(48);
      sheetOpacity.set(0);
    }
  }, [open, reducedMotion, sheetOpacity, sheetTranslateY]);

  const sheetStyle = useAnimatedStyle(() => ({
    opacity: sheetOpacity.value,
    transform: [{ translateY: sheetTranslateY.value }],
  }));

  const parsed = useMemo(() => {
    if (!nlpText.trim()) return null;
    return parseNaturalInput(nlpText);
  }, [nlpText]);

  const parsedTypeStyle = parsed ? getEventTypeStyle(parsed.eventType) : null;

  const closeSheet = () => {
    setOpen(false);
    setNlpText('');
  };

  const handleSelectTile = (eventType: EventType) => {
    closeSheet();
    router.push({ pathname: '/events/create', params: { eventType } });
  };

  const handleCustomizeNlp = () => {
    if (!parsed) return;
    const params: Record<string, string> = {
      eventType: parsed.eventType,
      title: parsed.title,
      frequency: parsed.frequency,
    };
    if (parsed.dayOfMonth) {
      params.dayOfMonth = String(parsed.dayOfMonth);
    }
    closeSheet();
    router.push({ pathname: '/events/create', params });
  };

  const handleQuickSaveNlp = async () => {
    if (!parsed || saving) return;
    setSaving(true);
    try {
      const startDate = new Date();
      if (parsed.dayOfMonth) {
        const clampedCurrent = Math.min(parsed.dayOfMonth, getDaysInMonth(startDate));
        const target = new Date(
          startDate.getFullYear(),
          startDate.getMonth(),
          clampedCurrent,
          9,
          0,
          0,
          0
        );
        if (target < startDate) {
          const nextMonth = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 1);
          const clampedNext = Math.min(parsed.dayOfMonth, getDaysInMonth(nextMonth));
          target.setFullYear(nextMonth.getFullYear(), nextMonth.getMonth(), clampedNext);
        }
        startDate.setTime(target.getTime());
      }

      const isAllDay = parsed.eventType === 'birthday';
      if (isAllDay) {
        startDate.setHours(0, 0, 0, 0);
      }

      const appSettings = await settingsRepository.get().catch(() => null);
      const currency = appSettings?.currency ?? 'PHP';

      await eventsRepository.create({
        userId,
        title: parsed.title,
        eventType: parsed.eventType,
        startAt: startDate.toISOString(),
        isAllDay,
        recurrence: {
          frequency: parsed.frequency,
          interval: 1,
          dayOfMonth: parsed.dayOfMonth,
        },
        reminderOffsets: [15],
        medication:
          parsed.eventType === 'medicine'
            ? { name: parsed.title, dosage: '1 dose' }
            : undefined,
        payment:
          parsed.eventType === 'payment'
            ? { payee: parsed.title, amount: 0, currency, isAutoPay: false }
            : undefined,
        contact:
          parsed.eventType === 'birthday'
            ? { name: parsed.title, birthdayDate: toLocalDateString(startDate) }
            : undefined,
      });
      await invalidateEventQueries(queryClient);
      closeSheet();
      showToast({
        message: `Added "${parsed.title}"`,
        tone: 'success',
      });
    } catch {
      showToast({
        message: 'Could not save quick item. Try again.',
        tone: 'danger',
      });
    } finally {
      setSaving(false);
    }
  };

  const fabBottom = 84 + insets.bottom;

  return (
    <>
      <View pointerEvents="box-none" className="absolute inset-0 z-40">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Quick add item"
          accessibilityHint="Opens menu to create an event, reminder, medicine schedule, payment, meeting, or birthday"
          accessibilityState={{ expanded: open }}
          onPress={() => setOpen(true)}
          className="absolute right-5 h-14 w-14 items-center justify-center rounded-full active:opacity-85"
          style={{
            bottom: fabBottom,
            backgroundColor: colors.primary,
            shadowColor: isDark ? '#22D3EE' : '#0E7490',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: isDark ? 0.35 : 0.25,
            shadowRadius: 10,
            elevation: 6,
          }}
        >
          <Plus size={26} color={colors.primaryTextOnFill} strokeWidth={2.5} />
        </Pressable>
      </View>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={closeSheet}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          className="flex-1 justify-end bg-black/60"
        >
          <Pressable
            accessible={false}
            importantForAccessibility="no"
            className="flex-1"
            onPress={closeSheet}
          />
          <Animated.View
            style={[
              {
                backgroundColor: colors.surface,
                borderTopColor: colors.border,
                borderTopWidth: 1,
                paddingBottom: Math.max(insets.bottom, 16) + 8,
              },
              sheetStyle,
            ]}
            className="rounded-t-3xl px-5 pt-3"
          >
            {/* Drag Handle */}
            <View
              className="mb-3 h-1 w-10 self-center rounded-full"
              style={{ backgroundColor: colors.border }}
            />

            {/* Header */}
            <View className="flex-row items-center justify-between">
              <View>
                <Text
                  className="text-[11px] font-semibold uppercase tracking-widest"
                  style={{ color: colors.primary }}
                >
                  SHUKUCHI · QUICK ADD
                </Text>
                <Text className="mt-0.5 text-lg font-bold" style={{ color: colors.text }}>
                  What needs your attention?
                </Text>
              </View>
              <IconButton
                icon={<X size={18} color={colors.text} />}
                accessibilityLabel="Close quick add sheet"
                tooltip="Close"
                onPress={closeSheet}
              />
            </View>

            {/* Smart Natural Language Input */}
            <View
              className="mt-4 rounded-2xl p-3"
              style={{
                backgroundColor: colors.elevated,
                borderWidth: 1,
                borderColor: nlpText.trim() ? colors.primary : colors.border,
              }}
            >
              <View className="flex-row items-center gap-2.5">
                <Sparkles size={18} color={colors.primary} />
                <TextInput
                  value={nlpText}
                  onChangeText={setNlpText}
                  placeholder='Try "Pay internet bill every 15th"...'
                  placeholderTextColor={colors.textMuted}
                  returnKeyType="done"
                  onSubmitEditing={handleQuickSaveNlp}
                  className="min-h-[40px] flex-1 text-sm"
                  style={{ color: colors.text }}
                />
                {nlpText.length > 0 ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Clear quick add text"
                    onPress={() => setNlpText('')}
                    className="h-8 w-8 items-center justify-center rounded-full"
                    style={{ backgroundColor: colors.surface }}
                  >
                    <X size={14} color={colors.textSecondary} />
                  </Pressable>
                ) : null}
              </View>

              {parsed && parsedTypeStyle ? (
                <View className="mt-3 pt-2.5" style={{ borderTopWidth: 1, borderTopColor: colors.border }}>
                  <View className="flex-row flex-wrap items-center gap-2">
                    <StatusPill
                      label={parsedTypeStyle.label}
                      color={parsedTypeStyle.color}
                      tint={parsedTypeStyle.tint}
                    />
                    <StatusPill
                      label={
                        parsed.dayOfMonth
                          ? `Monthly · Day ${parsed.dayOfMonth}`
                          : parsed.frequency === 'once'
                            ? 'One-time'
                            : parsed.frequency.charAt(0).toUpperCase() + parsed.frequency.slice(1)
                      }
                      tone="neutral"
                      icon={<Repeat size={11} color={colors.textSecondary} />}
                      tabular
                    />
                  </View>
                  <View className="mt-3 flex-row gap-2">
                    <Button
                      label="Customize"
                      variant="secondary"
                      size="sm"
                      className="flex-1"
                      icon={<ArrowUpRight size={14} color={colors.text} />}
                      onPress={handleCustomizeNlp}
                    />
                    <Button
                      label={saving ? 'Saving...' : 'Quick Save'}
                      variant="primary"
                      size="sm"
                      className="flex-1"
                      loading={saving}
                      onPress={handleQuickSaveNlp}
                    />
                  </View>
                </View>
              ) : null}
            </View>

            {/* 2x3 Module Creation Grid */}
            <Text
              className="mb-2.5 mt-5 text-[11px] font-semibold uppercase tracking-widest"
              style={{ color: colors.textSecondary }}
            >
              Or choose a type
            </Text>
            <View className="flex-row flex-wrap justify-between gap-y-2.5">
              {QUICK_ADD_TILES.map((tile) => (
                <Pressable
                  key={tile.eventType}
                  accessibilityRole="button"
                  accessibilityLabel={`Create ${tile.label}`}
                  accessibilityHint={tile.caption}
                  onPress={() => handleSelectTile(tile.eventType)}
                  className="w-[48.5%] flex-row items-center gap-3 rounded-2xl p-3 active:opacity-80"
                  style={{
                    backgroundColor: colors.elevated,
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}
                >
                  <EventTypeIcon eventType={tile.eventType} size="sm" />
                  <View className="flex-1">
                    <Text
                      className="text-sm font-semibold"
                      style={{ color: colors.text }}
                      numberOfLines={1}
                    >
                      {tile.label}
                    </Text>
                    <Text
                      className="text-[11px]"
                      style={{ color: colors.textSecondary }}
                      numberOfLines={1}
                    >
                      {tile.caption}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </View>
          </Animated.View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}
