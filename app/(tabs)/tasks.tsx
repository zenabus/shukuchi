import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Pill,
  Plus,
  RotateCcw,
  SkipForward,
} from 'lucide-react-native';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusPill } from '@/components/ui/StatusPill';
import { EmptyState } from '@/components/ui/EmptyState';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { SkeletonCard } from '@/components/ui/SkeletonCard';
import { useToast } from '@/components/ui/ToastProvider';
import { calendarService, type CalendarOccurrenceItem } from '@/services/calendar.service';
import { modulesRepository } from '@/database/repositories/modules.repository';
import { notificationService } from '@/services/notification.service';
import { useAppTheme } from '@/constants/theme';
import { formatDateHeader, formatEventTime, formatRelativeDate, toLocalDateString } from '@/utils/date';
import { invalidateEventQueries } from '@/utils/invalidateEventQueries';
import { useAppStore } from '@/stores/appStore';

type TaskSegment = 'today' | 'overdue' | 'upcoming' | 'completed';

export default function TasksScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const isDbReady = useAppStore((s) => s.isDbReady);
  const userId = useAppStore((s) => s.userId);
  const { colors } = useAppTheme();
  const { showToast } = useToast();

  const [segment, setSegment] = useState<TaskSegment>('today');
  const today = toLocalDateString(new Date());

  const { data: todayItems = [], isLoading: loadingToday } = useQuery({
    queryKey: ['tasks-today', today],
    queryFn: () => calendarService.getOccurrencesForDate(today, ['reminder', 'medicine']),
    enabled: isDbReady,
  });

  const { data: overdueAll = [] } = useQuery({
    queryKey: ['overdue-occurrences'],
    queryFn: () => calendarService.getOverdueOccurrences(),
    enabled: isDbReady,
  });

  const { data: upcomingItems = [] } = useQuery({
    queryKey: ['tasks-upcoming'],
    queryFn: () => calendarService.getUpcomingOccurrences(14, ['reminder', 'medicine']),
    enabled: isDbReady,
  });

  const { data: completedItems = [] } = useQuery({
    queryKey: ['tasks-completed'],
    queryFn: () => calendarService.getCompletedOccurrences(['reminder', 'medicine'], 40),
    enabled: isDbReady,
  });

  const { data: medications = [] } = useQuery({
    queryKey: ['medications'],
    queryFn: () => modulesRepository.listMedications(),
    enabled: isDbReady,
  });

  const medByEventId = useMemo(() => {
    const map = new Map<string, (typeof medications)[number]>();
    for (const m of medications) {
      map.set(m.eventId, m);
    }
    return map;
  }, [medications]);

  const overdueTasks = useMemo(
    () => overdueAll.filter((i) => i.eventType === 'reminder' || i.eventType === 'medicine'),
    [overdueAll]
  );

  const todayMedicines = useMemo(
    () => todayItems.filter((i) => i.eventType === 'medicine'),
    [todayItems]
  );
  const todayReminders = useMemo(
    () => todayItems.filter((i) => i.eventType === 'reminder'),
    [todayItems]
  );

  const todayCompletedCount = todayItems.filter((i) => i.status === 'completed').length;
  const todayPendingCount = todayItems.filter((i) => i.status === 'pending').length;
  const progressPct =
    todayItems.length > 0 ? Math.round((todayCompletedCount / todayItems.length) * 100) : 0;

  const segments = [
    { value: 'today' as const, label: 'Today', badge: todayPendingCount },
    { value: 'overdue' as const, label: 'Overdue', badge: overdueTasks.length },
    { value: 'upcoming' as const, label: 'Upcoming' },
    { value: 'completed' as const, label: 'Done' },
  ];

  const handleCompleteReminder = async (item: CalendarOccurrenceItem) => {
    await calendarService.completeOccurrence(item.occurrenceId);
    await invalidateEventQueries(queryClient);
    showToast({
      message: `Completed "${item.title}"`,
      tone: 'success',
      actionLabel: 'Undo',
      onAction: async () => {
        await calendarService.reopenOccurrence(item.occurrenceId);
        await invalidateEventQueries(queryClient);
      },
    });
  };

  const handleReopen = async (item: CalendarOccurrenceItem) => {
    await calendarService.reopenOccurrence(item.occurrenceId);
    await invalidateEventQueries(queryClient);
    showToast({ message: `Moved "${item.title}" back to pending`, tone: 'info' });
  };

  const handleSnooze = async (item: CalendarOccurrenceItem) => {
    await notificationService.snoozeOccurrence({
      userId,
      occurrenceId: item.occurrenceId,
      title: item.title,
      body: item.description ?? 'Reminder snoozed for 15 minutes',
      minutes: 15,
    });
    showToast({ message: `Snoozed "${item.title}" for 15m`, tone: 'info' });
  };

  const handleMoveOverdueToday = async (item: CalendarOccurrenceItem) => {
    const target = new Date();
    target.setHours(9, 0, 0, 0);
    await calendarService.rescheduleOccurrence(item.occurrenceId, today, target.toISOString());
    await invalidateEventQueries(queryClient);
    showToast({ message: `Moved "${item.title}" to today`, tone: 'info' });
  };

  const handleMedicationAction = async (
    item: CalendarOccurrenceItem,
    action: 'taken' | 'skipped'
  ) => {
    const linkedMed = medByEventId.get(item.eventId);
    if (linkedMed) {
      await modulesRepository.logMedicationIntake({
        userId,
        medicationId: linkedMed.id,
        occurrenceId: item.occurrenceId,
        status: action,
      });
    }
    if (action === 'taken') {
      await calendarService.completeOccurrence(item.occurrenceId);
      showToast({ message: `Logged "${item.title}" as taken`, tone: 'success' });
    } else {
      await calendarService.skipOccurrence(item.occurrenceId);
      showToast({ message: `Skipped "${item.title}"`, tone: 'info' });
    }
    await invalidateEventQueries(queryClient);
  };

  const renderMedicineCard = (item: CalendarOccurrenceItem, showDate = false) => {
    const linkedMed = medByEventId.get(item.eventId);
    const isCompleted = item.status === 'completed';
    const isSkipped = item.status === 'skipped';
    const lowStock =
      linkedMed &&
      typeof linkedMed.remainingQuantity === 'number' &&
      typeof linkedMed.refillThreshold === 'number' &&
      linkedMed.remainingQuantity <= linkedMed.refillThreshold;

    const timeLabel = formatEventTime(item.startAt, item.isAllDay, item.endAt);

    return (
      <Card
        key={item.occurrenceId}
        accentColor={colors.emerald}
        onPress={() => router.push(`/events/${item.eventId}`)}
        accessibilityLabel={`Medicine ${item.title} at ${timeLabel}, status ${item.status}`}
      >
        <View className="flex-row items-start justify-between gap-2">
          <View className="flex-1 flex-row items-center gap-3">
            <View
              className="h-10 w-10 items-center justify-center rounded-xl"
              style={{ backgroundColor: colors.emeraldTint }}
            >
              <Pill size={18} color={colors.emerald} />
            </View>
            <View className="flex-1">
              <Text
                className={`text-sm font-semibold ${isCompleted ? 'line-through' : ''}`}
                style={{ color: isCompleted || isSkipped ? colors.textMuted : colors.text }}
                numberOfLines={1}
              >
                {item.title}
              </Text>
              <View className="mt-0.5 flex-row flex-wrap items-center gap-1.5">
                <Clock size={12} color={colors.textSecondary} />
                <Text
                  className="text-xs font-medium"
                  style={{ color: colors.textSecondary, fontVariant: ['tabular-nums'] }}
                >
                  {showDate
                    ? `${formatDateHeader(item.occurrenceDate)} · ${timeLabel}`
                    : timeLabel}
                </Text>
                {linkedMed ? (
                  <Text className="text-xs" style={{ color: colors.textMuted }}>
                    · {linkedMed.dosage}
                  </Text>
                ) : null}
              </View>
            </View>
          </View>

          <StatusPill
            label={isCompleted ? 'Taken' : isSkipped ? 'Skipped' : 'Medicine'}
            tone={isCompleted ? 'emerald' : isSkipped ? 'neutral' : 'emerald'}
          />
        </View>

        {linkedMed?.instructions ? (
          <Text className="mt-2 text-xs" style={{ color: colors.textSecondary }}>
            {linkedMed.instructions}
          </Text>
        ) : null}

        {lowStock ? (
          <View className="mt-2">
            <StatusPill
              label={`Refill soon · ${linkedMed.remainingQuantity} left`}
              tone="amber"
              icon={<AlertTriangle size={11} color={colors.amber} />}
              tabular
            />
          </View>
        ) : null}

        {item.status === 'pending' ? (
          <View className="mt-3 flex-row gap-2">
            <Button
              label="Taken"
              variant="emerald"
              size="sm"
              className="flex-1"
              icon={<Check size={14} color={colors.emeraldTextOnFill} />}
              accessibilityLabel={`Mark ${item.title} at ${timeLabel} as taken`}
              onPress={() => handleMedicationAction(item, 'taken')}
            />
            <Button
              label="Skip"
              variant="secondary"
              size="sm"
              className="flex-1"
              icon={<SkipForward size={14} color={colors.text} />}
              accessibilityLabel={`Skip ${item.title} at ${timeLabel}`}
              onPress={() => handleMedicationAction(item, 'skipped')}
            />
          </View>
        ) : null}
      </Card>
    );
  };

  const renderReminderCard = (
    item: CalendarOccurrenceItem,
    opts?: { showDate?: boolean; isOverdue?: boolean; isCompletedView?: boolean }
  ) => {
    const isCompleted = item.status === 'completed';
    const timeLabel = formatEventTime(item.startAt, item.isAllDay, item.endAt);
    const priorityTone =
      item.priority === 'high' ? 'danger' : item.priority === 'low' ? 'emerald' : 'sky';

    return (
      <Card
        key={item.occurrenceId}
        accentColor={
          opts?.isOverdue
            ? colors.danger
            : item.priority === 'high'
              ? colors.danger
              : colors.sky
        }
        onPress={() => router.push(`/events/${item.eventId}`)}
        accessibilityLabel={`Reminder ${item.title}, ${timeLabel}, priority ${item.priority}`}
      >
        <View className="flex-row items-center gap-3">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              isCompleted
                ? `Reopen ${item.title}`
                : `Mark ${item.title} at ${timeLabel} as complete`
            }
            onPress={(e) => {
              e.stopPropagation();
              if (isCompleted) {
                handleReopen(item);
              } else {
                handleCompleteReminder(item);
              }
            }}
            className="h-11 w-11 items-center justify-center rounded-xl active:opacity-80"
            style={{
              backgroundColor: isCompleted ? colors.emerald : colors.elevated,
            }}
          >
            {isCompleted ? (
              <Check size={18} color={colors.emeraldTextOnFill} />
            ) : (
              <Bell size={16} color={colors.sky} />
            )}
          </Pressable>

          <View className="flex-1">
            <View className="flex-row items-center justify-between gap-2">
              <Text
                className={`flex-1 text-sm font-semibold ${isCompleted ? 'line-through' : ''}`}
                style={{ color: isCompleted ? colors.textMuted : colors.text }}
                numberOfLines={1}
              >
                {item.title}
              </Text>
              <StatusPill label={item.priority.toUpperCase()} tone={priorityTone} />
            </View>
            <Text
              className="mt-1 text-xs font-medium"
              style={{
                color: opts?.isOverdue ? colors.danger : colors.textSecondary,
                fontVariant: ['tabular-nums'],
              }}
            >
              {opts?.isOverdue
                ? `${formatRelativeDate(item.occurrenceDate)} · ${timeLabel}`
                : opts?.showDate
                  ? `${formatDateHeader(item.occurrenceDate)} · ${timeLabel}`
                  : timeLabel}
            </Text>
          </View>
        </View>

        {item.status === 'pending' && opts?.isOverdue ? (
          <View className="mt-3 flex-row gap-2">
            <Button
              label="Move to Today"
              variant="secondary"
              size="sm"
              className="flex-1"
              icon={<CalendarClock size={14} color={colors.text} />}
              onPress={() => handleMoveOverdueToday(item)}
            />
            <Button
              label="Complete"
              variant="emerald"
              size="sm"
              className="flex-1"
              icon={<Check size={14} color={colors.emeraldTextOnFill} />}
              onPress={() => handleCompleteReminder(item)}
            />
          </View>
        ) : item.status === 'pending' && !opts?.showDate ? (
          <View className="mt-3 flex-row gap-2">
            <Button
              label="Snooze 15m"
              variant="secondary"
              size="sm"
              className="flex-1"
              icon={<Clock size={14} color={colors.text} />}
              onPress={() => handleSnooze(item)}
            />
            <Button
              label="Done"
              variant="emerald"
              size="sm"
              className="flex-1"
              icon={<Check size={14} color={colors.emeraldTextOnFill} />}
              onPress={() => handleCompleteReminder(item)}
            />
          </View>
        ) : opts?.isCompletedView ? (
          <View className="mt-3">
            <Button
              label="Reopen"
              variant="secondary"
              size="sm"
              icon={<RotateCcw size={14} color={colors.text} />}
              onPress={() => handleReopen(item)}
            />
          </View>
        ) : null}
      </Card>
    );
  };

  return (
    <SafeAreaView
      className="flex-1"
      style={{ backgroundColor: colors.background }}
      edges={['top']}
    >
      <ScrollView
        className="flex-1 px-4 pt-3"
        contentContainerStyle={{ paddingBottom: 120 }}
      >
        {/* Header */}
        <View className="flex-row items-center justify-between">
          <View>
            <Text
              className="text-[11px] font-semibold uppercase tracking-widest"
              style={{ color: colors.primary }}
            >
              DAILY CHECKLIST
            </Text>
            <Text
              className="mt-0.5 text-2xl font-bold tracking-tight"
              style={{ color: colors.text }}
            >
              Tasks &amp; Meds
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add new reminder"
            onPress={() =>
              router.push({ pathname: '/events/create', params: { eventType: 'reminder' } })
            }
            className="min-h-[40px] flex-row items-center gap-1.5 rounded-xl px-3.5 py-2 active:opacity-80"
            style={{ backgroundColor: colors.primary }}
          >
            <Plus size={15} color={colors.primaryTextOnFill} />
            <Text className="text-xs font-semibold" style={{ color: colors.primaryTextOnFill }}>
              Add
            </Text>
          </Pressable>
        </View>

        {/* Daily Progress Bar */}
        <Card className="mt-4">
          <View className="flex-row items-center justify-between">
            <Text className="text-xs font-semibold" style={{ color: colors.text }}>
              Today&apos;s Completion
            </Text>
            <Text
              className="text-xs font-bold"
              style={{
                color: progressPct === 100 && todayItems.length > 0 ? colors.emerald : colors.primary,
                fontVariant: ['tabular-nums'],
              }}
            >
              {todayCompletedCount} / {todayItems.length} ({progressPct}%)
            </Text>
          </View>
          <View
            className="mt-2.5 h-2 w-full overflow-hidden rounded-full"
            style={{ backgroundColor: colors.elevated }}
          >
            <View
              className="h-full rounded-full"
              style={{
                width: `${progressPct}%`,
                backgroundColor: progressPct === 100 ? colors.emerald : colors.primary,
              }}
            />
          </View>
        </Card>

        {/* Segmented Filter */}
        <SegmentedControl
          options={segments}
          value={segment}
          onChange={setSegment}
          className="mt-4"
        />

        {/* Segment Content */}
        <View className="mt-5">
          {!isDbReady || loadingToday ? (
            <View className="gap-3">
              <SkeletonCard />
              <SkeletonCard />
            </View>
          ) : segment === 'today' ? (
            todayItems.length === 0 ? (
              <EmptyState
                icon={<CheckCircle2 size={22} color={colors.emerald} />}
                title="No tasks or medicines due today"
                description="Add a reminder or medication schedule to keep your day on track."
                action={
                  <View className="flex-row gap-2.5">
                    <Button
                      label="Add Reminder"
                      variant="primary"
                      size="sm"
                      onPress={() =>
                        router.push({
                          pathname: '/events/create',
                          params: { eventType: 'reminder' },
                        })
                      }
                    />
                    <Button
                      label="Add Medicine"
                      variant="emerald"
                      size="sm"
                      onPress={() =>
                        router.push({
                          pathname: '/events/create',
                          params: { eventType: 'medicine' },
                        })
                      }
                    />
                  </View>
                }
              />
            ) : (
              <View className="gap-5">
                {todayMedicines.length > 0 ? (
                  <View>
                    <View className="mb-2.5 flex-row items-center justify-between">
                      <Text
                        className="text-xs font-bold uppercase tracking-widest"
                        style={{ color: colors.emerald }}
                      >
                        Daily Medicine Schedule
                      </Text>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Open Medications screen"
                        onPress={() => router.push('/medications')}
                      >
                        <Text className="text-xs font-semibold" style={{ color: colors.primary }}>
                          Manage
                        </Text>
                      </Pressable>
                    </View>
                    <View className="gap-3">
                      {todayMedicines.map((item) => renderMedicineCard(item))}
                    </View>
                  </View>
                ) : null}

                {todayReminders.length > 0 ? (
                  <View>
                    <Text
                      className="mb-2.5 text-xs font-bold uppercase tracking-widest"
                      style={{ color: colors.sky }}
                    >
                      General Reminders
                    </Text>
                    <View className="gap-3">
                      {todayReminders.map((item) => renderReminderCard(item))}
                    </View>
                  </View>
                ) : null}
              </View>
            )
          ) : segment === 'overdue' ? (
            overdueTasks.length === 0 ? (
              <EmptyState
                icon={<CheckCircle2 size={22} color={colors.emerald} />}
                title="Zero overdue items"
                description="Everything from past days is caught up."
              />
            ) : (
              <View className="gap-3">
                {overdueTasks.map((item) =>
                  item.eventType === 'medicine'
                    ? renderMedicineCard(item, true)
                    : renderReminderCard(item, { isOverdue: true })
                )}
              </View>
            )
          ) : segment === 'upcoming' ? (
            upcomingItems.length === 0 ? (
              <EmptyState
                icon={<CalendarClock size={22} color={colors.primary} />}
                title="No upcoming tasks in the next 14 days"
                description="Schedule future reminders or repeating medicines anytime."
                action={
                  <Button
                    label="Schedule Reminder"
                    variant="primary"
                    onPress={() =>
                      router.push({
                        pathname: '/events/create',
                        params: { eventType: 'reminder' },
                      })
                    }
                  />
                }
              />
            ) : (
              <View className="gap-3">
                {upcomingItems.map((item) =>
                  item.eventType === 'medicine'
                    ? renderMedicineCard(item, true)
                    : renderReminderCard(item, { showDate: true })
                )}
              </View>
            )
          ) : completedItems.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 size={22} color={colors.textMuted} />}
              title="No completed tasks yet"
              description="Checked-off reminders and taken doses will appear here."
            />
          ) : (
            <View className="gap-3">
              {completedItems.map((item) =>
                renderReminderCard(item, { showDate: true, isCompletedView: true })
              )}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
