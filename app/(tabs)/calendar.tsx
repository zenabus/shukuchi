import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import {
  addDays,
  addMonths,
  endOfMonth,
  endOfWeek,
  format,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import { Calendar as CalendarIcon, Plus } from 'lucide-react-native';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { EventRowCard } from '@/components/ui/EventRowCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { Button } from '@/components/ui/Button';
import { StatusPill } from '@/components/ui/StatusPill';
import { SkeletonCard } from '@/components/ui/SkeletonCard';
import { useToast } from '@/components/ui/ToastProvider';
import { MonthGrid } from '@/components/calendar/MonthGrid';
import { WeekStrip } from '@/components/calendar/WeekStrip';
import { DayTimeline } from '@/components/calendar/DayTimeline';
import { CalendarFilterBar } from '@/components/calendar/CalendarFilterBar';
import { calendarService, type CalendarOccurrenceItem } from '@/services/calendar.service';
import { categoriesRepository } from '@/database/repositories/categories.repository';
import type { EventType } from '@/constants/eventTypes';
import { useAppTheme } from '@/constants/theme';
import { formatDateHeader, parseLocalDateString, toLocalDateString } from '@/utils/date';
import { invalidateEventQueries } from '@/utils/invalidateEventQueries';
import { useAppStore } from '@/stores/appStore';

type CalendarViewMode = 'month' | 'week' | 'day' | 'agenda';

const VIEW_MODES: readonly { value: CalendarViewMode; label: string }[] = [
  { value: 'month', label: 'Month' },
  { value: 'week', label: 'Week' },
  { value: 'day', label: 'Day' },
  { value: 'agenda', label: 'Agenda' },
];

export default function CalendarScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const isDbReady = useAppStore((s) => s.isDbReady);
  const { colors } = useAppTheme();
  const { showToast } = useToast();

  const todayStr = toLocalDateString(new Date());
  const [viewMode, setViewMode] = useState<CalendarViewMode>('month');
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [displayedMonth, setDisplayedMonth] = useState<Date>(() => new Date());
  const [selectedTypes, setSelectedTypes] = useState<EventType[]>([]);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesRepository.listAll(),
    enabled: isDbReady,
  });

  // Compute the query window for the active view mode
  const rangeWindow = useMemo(() => {
    if (viewMode === 'month') {
      const gridStart = startOfWeek(startOfMonth(displayedMonth), { weekStartsOn: 0 });
      const gridEnd = endOfWeek(endOfMonth(displayedMonth), { weekStartsOn: 0 });
      return {
        start: toLocalDateString(gridStart),
        end: toLocalDateString(gridEnd),
      };
    }
    if (viewMode === 'agenda') {
      const base = parseLocalDateString(selectedDate);
      return {
        start: selectedDate,
        end: toLocalDateString(addDays(base, 30)),
      };
    }
    const base = parseLocalDateString(selectedDate);
    const weekStart = startOfWeek(base, { weekStartsOn: 0 });
    const weekEnd = endOfWeek(base, { weekStartsOn: 0 });
    return {
      start: toLocalDateString(weekStart),
      end: toLocalDateString(weekEnd),
    };
  }, [displayedMonth, selectedDate, viewMode]);

  const { data: rangeOccurrences = [], isLoading } = useQuery({
    queryKey: [
      'calendar-range',
      rangeWindow.start,
      rangeWindow.end,
      selectedTypes,
      selectedCategoryIds,
    ],
    queryFn: () =>
      calendarService.getOccurrencesForDateRange(
        rangeWindow.start,
        rangeWindow.end,
        selectedTypes,
        selectedCategoryIds
      ),
    enabled: isDbReady,
  });

  const occurrencesByDate = useMemo(() => {
    const map: Record<string, CalendarOccurrenceItem[]> = {};
    for (const occ of rangeOccurrences) {
      const bucket = map[occ.occurrenceDate] ?? [];
      bucket.push(occ);
      map[occ.occurrenceDate] = bucket;
    }
    return map;
  }, [rangeOccurrences]);

  const selectedDayItems = occurrencesByDate[selectedDate] ?? [];

  const agendaGroups = useMemo(() => {
    const dates = Object.keys(occurrencesByDate).sort();
    return dates.map((d) => ({
      date: d,
      items: occurrencesByDate[d] ?? [],
    }));
  }, [occurrencesByDate]);

  const hasActiveFilters = selectedTypes.length > 0 || selectedCategoryIds.length > 0;

  const toggleType = (type: EventType) => {
    setSelectedTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  };

  const toggleCategory = (catId: string) => {
    setSelectedCategoryIds((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  };

  const resetFilters = () => {
    setSelectedTypes([]);
    setSelectedCategoryIds([]);
  };

  const handleSelectDate = (dateStr: string) => {
    setSelectedDate(dateStr);
    const parsed = parseLocalDateString(dateStr);
    if (
      parsed.getMonth() !== displayedMonth.getMonth() ||
      parsed.getFullYear() !== displayedMonth.getFullYear()
    ) {
      setDisplayedMonth(parsed);
    }
  };

  const handleJumpToday = () => {
    const now = new Date();
    setSelectedDate(toLocalDateString(now));
    setDisplayedMonth(now);
  };

  const handleComplete = async (occurrenceId: string, title: string) => {
    await calendarService.completeOccurrence(occurrenceId);
    await invalidateEventQueries(queryClient);
    showToast({
      message: `Completed "${title}"`,
      tone: 'success',
    });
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
              {format(parseLocalDateString(selectedDate), 'MMMM yyyy').toUpperCase()}
            </Text>
            <Text
              className="mt-0.5 text-2xl font-bold tracking-tight"
              style={{ color: colors.text }}
            >
              Calendar
            </Text>
          </View>

          <View className="flex-row items-center gap-2">
            {selectedDate !== todayStr ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Jump to today"
                onPress={handleJumpToday}
                className="min-h-[40px] items-center justify-center rounded-xl px-3.5 py-2 active:opacity-80"
                style={{ backgroundColor: colors.primaryTint }}
              >
                <Text className="text-xs font-semibold" style={{ color: colors.primary }}>
                  Today
                </Text>
              </Pressable>
            ) : (
              <StatusPill label="Today" tone="primary" />
            )}
          </View>
        </View>

        {/* View Mode Segmented Control */}
        <SegmentedControl
          options={VIEW_MODES}
          value={viewMode}
          onChange={setViewMode}
          className="mt-4"
        />

        {/* Inline Combinable 8-Chip Filter Bar + Custom Categories */}
        <View className="mt-3.5">
          <CalendarFilterBar
            selectedTypes={selectedTypes}
            selectedCategoryIds={selectedCategoryIds}
            customCategories={categories}
            onToggleType={toggleType}
            onToggleCategory={toggleCategory}
            onResetAll={resetFilters}
          />
        </View>

        {/* Calendar Interactive Control Area */}
        <View className="mt-4">
          {viewMode === 'month' ? (
            <MonthGrid
              displayedMonth={displayedMonth}
              selectedDate={selectedDate}
              occurrencesByDate={occurrencesByDate}
              onSelectDate={handleSelectDate}
              onPrevMonth={() => setDisplayedMonth((m) => subMonths(m, 1))}
              onNextMonth={() => setDisplayedMonth((m) => addMonths(m, 1))}
              onJumpToday={handleJumpToday}
            />
          ) : viewMode === 'week' || viewMode === 'day' ? (
            <WeekStrip
              selectedDate={selectedDate}
              occurrencesByDate={occurrencesByDate}
              onSelectDate={handleSelectDate}
            />
          ) : null}
        </View>

        {/* Schedule Content */}
        <View className="mt-5">
          {!isDbReady || isLoading ? (
            <View className="gap-3">
              <SkeletonCard />
              <SkeletonCard />
            </View>
          ) : viewMode === 'day' ? (
            <DayTimeline
              selectedDate={selectedDate}
              occurrences={selectedDayItems}
              onPressEvent={(eventId) => router.push(`/events/${eventId}`)}
            />
          ) : viewMode === 'agenda' ? (
            agendaGroups.length === 0 ? (
              <EmptyState
                icon={<CalendarIcon size={22} color={colors.primary} />}
                title={
                  hasActiveFilters
                    ? 'No matching items in the next 30 days'
                    : 'Your upcoming agenda is clear'
                }
                description={
                  hasActiveFilters
                    ? 'Try resetting your active filters or adding a new schedule item.'
                    : 'Tap + to add an event, reminder, payment, or medication schedule.'
                }
                action={
                  hasActiveFilters ? (
                    <Button label="Reset Filters" variant="primary" onPress={resetFilters} />
                  ) : (
                    <Button
                      label="Add Event"
                      variant="primary"
                      icon={<Plus size={16} color={colors.primaryTextOnFill} />}
                      onPress={() =>
                        router.push({ pathname: '/events/create', params: { date: selectedDate } })
                      }
                    />
                  )
                }
              />
            ) : (
              <View className="gap-5">
                {agendaGroups.map((group) => (
                  <View key={group.date}>
                    <View className="mb-2.5 flex-row items-center justify-between">
                      <Text
                        className="text-xs font-bold uppercase tracking-widest"
                        style={{
                          color: group.date === todayStr ? colors.primary : colors.textSecondary,
                        }}
                      >
                        {formatDateHeader(group.date)}
                      </Text>
                      <StatusPill
                        label={`${group.items.length} ${group.items.length === 1 ? 'item' : 'items'}`}
                        tone="neutral"
                        tabular
                      />
                    </View>
                    <View className="gap-2.5">
                      {group.items.map((item) => (
                        <EventRowCard
                          key={item.occurrenceId}
                          title={item.title}
                          eventType={item.eventType}
                          startAt={item.startAt}
                          endAt={item.endAt}
                          isAllDay={item.isAllDay}
                          occurrenceDate={item.occurrenceDate}
                          status={item.status}
                          priority={item.priority}
                          subtitle={item.location ?? item.description}
                          onPress={() => router.push(`/events/${item.eventId}`)}
                          onComplete={() => handleComplete(item.occurrenceId, item.title)}
                        />
                      ))}
                    </View>
                  </View>
                ))}
              </View>
            )
          ) : (
            /* Month or Week selected-day preview list */
            <View>
              <View className="mb-3 flex-row items-center justify-between">
                <Text className="text-base font-bold" style={{ color: colors.text }}>
                  {formatDateHeader(selectedDate)}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Add event on ${formatDateHeader(selectedDate)}`}
                  onPress={() =>
                    router.push({ pathname: '/events/create', params: { date: selectedDate } })
                  }
                  className="min-h-[36px] flex-row items-center gap-1 rounded-xl px-3 py-1.5 active:opacity-80"
                  style={{ backgroundColor: colors.primaryTint }}
                >
                  <Plus size={14} color={colors.primary} />
                  <Text className="text-xs font-semibold" style={{ color: colors.primary }}>
                    Add
                  </Text>
                </Pressable>
              </View>

              {selectedDayItems.length === 0 ? (
                <EmptyState
                  icon={<CalendarIcon size={22} color={colors.primary} />}
                  title={
                    hasActiveFilters
                      ? 'No matching items for this day'
                      : `Nothing on ${formatDateHeader(selectedDate)}`
                  }
                  description={
                    hasActiveFilters
                      ? 'Reset your filters to view other event types on this date.'
                      : 'Schedule an event, reminder, payment, or medication for this day.'
                  }
                  action={
                    hasActiveFilters ? (
                      <Button label="Reset Filters" variant="primary" onPress={resetFilters} />
                    ) : (
                      <Button
                        label="Add Event"
                        variant="primary"
                        onPress={() =>
                          router.push({
                            pathname: '/events/create',
                            params: { date: selectedDate },
                          })
                        }
                      />
                    )
                  }
                />
              ) : (
                <View className="gap-2.5">
                  {selectedDayItems.map((item) => (
                    <EventRowCard
                      key={item.occurrenceId}
                      title={item.title}
                      eventType={item.eventType}
                      startAt={item.startAt}
                      endAt={item.endAt}
                      isAllDay={item.isAllDay}
                      occurrenceDate={item.occurrenceDate}
                      status={item.status}
                      priority={item.priority}
                      subtitle={item.location ?? item.description}
                      onPress={() => router.push(`/events/${item.eventId}`)}
                      onComplete={() => handleComplete(item.occurrenceId, item.title)}
                    />
                  ))}
                </View>
              )}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
