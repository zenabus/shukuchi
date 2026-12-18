import React, { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import {
  addDays,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { Card } from '@/components/ui/Card';
import { IconButton } from '@/components/ui/IconButton';
import { useAppTheme } from '@/constants/theme';
import { EVENT_TYPE_META, type EventType } from '@/constants/eventTypes';
import type { CalendarOccurrenceItem } from '@/services/calendar.service';
import { toLocalDateString } from '@/utils/date';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

interface MonthGridProps {
  displayedMonth: Date;
  selectedDate: string;
  occurrencesByDate: Record<string, CalendarOccurrenceItem[]>;
  onSelectDate: (localDate: string) => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onJumpToday: () => void;
}

export function MonthGrid({
  displayedMonth,
  selectedDate,
  occurrencesByDate,
  onSelectDate,
  onPrevMonth,
  onNextMonth,
  onJumpToday,
}: MonthGridProps) {
  const { colors, getEventTypeStyle } = useAppTheme();
  const todayStr = toLocalDateString(new Date());

  const calendarDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(displayedMonth), { weekStartsOn: 0 });
    const end = endOfWeek(endOfMonth(displayedMonth), { weekStartsOn: 0 });
    const days: Date[] = [];
    let cursor = start;
    while (cursor <= end) {
      days.push(cursor);
      cursor = addDays(cursor, 1);
    }
    return days;
  }, [displayedMonth]);

  const weeks = useMemo(() => {
    const rows: Date[][] = [];
    for (let i = 0; i < calendarDays.length; i += 7) {
      rows.push(calendarDays.slice(i, i + 7));
    }
    return rows;
  }, [calendarDays]);

  return (
    <Card padded={false} className="p-3.5">
      {/* Month Header */}
      <View className="mb-3 flex-row items-center justify-between">
        <IconButton
          icon={<ChevronLeft size={18} color={colors.text} />}
          accessibilityLabel="Previous month"
          tooltip="Prev month"
          onPress={onPrevMonth}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${format(displayedMonth, 'MMMM yyyy')}. Tap to jump to today`}
          onPress={onJumpToday}
          className="items-center px-3 py-1"
        >
          <Text className="text-base font-bold" style={{ color: colors.text }}>
            {format(displayedMonth, 'MMMM yyyy')}
          </Text>
        </Pressable>
        <IconButton
          icon={<ChevronRight size={18} color={colors.text} />}
          accessibilityLabel="Next month"
          tooltip="Next month"
          onPress={onNextMonth}
        />
      </View>

      {/* Weekday Labels */}
      <View className="mb-1.5 flex-row">
        {WEEKDAYS.map((day) => (
          <View key={day} className="flex-1 items-center py-1">
            <Text
              className="text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: colors.textMuted }}
            >
              {day}
            </Text>
          </View>
        ))}
      </View>

      {/* Day Grid */}
      <View className="gap-1">
        {weeks.map((week, rowIdx) => (
          <View key={rowIdx} className="flex-row">
            {week.map((day) => {
              const dateKey = toLocalDateString(day);
              const inMonth = isSameMonth(day, displayedMonth);
              const isSelected = dateKey === selectedDate;
              const isTodayDate = dateKey === todayStr;
              const dayItems = occurrencesByDate[dateKey] ?? [];

              const distinctTypes: EventType[] = [];
              for (const item of dayItems) {
                if (!distinctTypes.includes(item.eventType)) {
                  distinctTypes.push(item.eventType);
                }
              }
              const visibleDots = distinctTypes.slice(0, 3);
              const overflowCount = Math.max(0, dayItems.length - visibleDots.length);

              const typeBreakdown = distinctTypes
                .map((t) => {
                  const cnt = dayItems.filter((i) => i.eventType === t).length;
                  return `${cnt} ${EVENT_TYPE_META[t].label}`;
                })
                .join(', ');

              const a11yLabel =
                dayItems.length > 0
                  ? `${format(day, 'MMMM d, yyyy')}, ${dayItems.length} ${
                      dayItems.length === 1 ? 'item' : 'items'
                    }: ${typeBreakdown}`
                  : `${format(day, 'MMMM d, yyyy')}, no scheduled items`;

              return (
                <Pressable
                  key={dateKey}
                  accessibilityRole="button"
                  accessibilityLabel={a11yLabel}
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => onSelectDate(dateKey)}
                  className="min-h-[48px] flex-1 items-center justify-center rounded-xl py-1 active:opacity-80"
                  style={{
                    backgroundColor: isSelected
                      ? colors.primary
                      : isTodayDate
                        ? colors.primaryTint
                        : 'transparent',
                  }}
                >
                  <Text
                    className="text-sm font-semibold"
                    style={{
                      color: isSelected
                        ? colors.primaryTextOnFill
                        : !inMonth
                          ? colors.textMuted
                          : isTodayDate
                            ? colors.primary
                            : colors.text,
                      opacity: inMonth || isSelected ? 1 : 0.45,
                      fontVariant: ['tabular-nums'],
                    }}
                  >
                    {day.getDate()}
                  </Text>

                  {/* Multi-type semantic dots + optional +N overflow */}
                  <View className="mt-1 h-3 flex-row items-center justify-center gap-0.5">
                    {visibleDots.map((t) => {
                      const dotStyle = getEventTypeStyle(t);
                      return (
                        <View
                          key={t}
                          className="h-1.5 w-1.5 rounded-full"
                          style={{
                            backgroundColor: isSelected
                              ? colors.primaryTextOnFill
                              : dotStyle.color,
                          }}
                        />
                      );
                    })}
                    {overflowCount > 0 ? (
                      <Text
                        className="ml-0.5 text-[9px] font-bold"
                        style={{
                          color: isSelected ? colors.primaryTextOnFill : colors.textSecondary,
                          fontVariant: ['tabular-nums'],
                        }}
                      >
                        +{overflowCount}
                      </Text>
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </Card>
  );
}
