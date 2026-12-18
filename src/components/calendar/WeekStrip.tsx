import React, { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { addDays, format, startOfWeek } from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { Card } from '@/components/ui/Card';
import { IconButton } from '@/components/ui/IconButton';
import { useAppTheme } from '@/constants/theme';
import type { CalendarOccurrenceItem } from '@/services/calendar.service';
import { parseLocalDateString, toLocalDateString } from '@/utils/date';

interface WeekStripProps {
  selectedDate: string;
  occurrencesByDate: Record<string, CalendarOccurrenceItem[]>;
  onSelectDate: (localDate: string) => void;
}

export function WeekStrip({
  selectedDate,
  occurrencesByDate,
  onSelectDate,
}: WeekStripProps) {
  const { colors, getEventTypeStyle } = useAppTheme();
  const todayStr = toLocalDateString(new Date());

  const weekDays = useMemo(() => {
    const selectedObj = parseLocalDateString(selectedDate);
    const start = startOfWeek(selectedObj, { weekStartsOn: 0 });
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [selectedDate]);

  const handleShiftWeek = (deltaDays: number) => {
    const current = parseLocalDateString(selectedDate);
    onSelectDate(toLocalDateString(addDays(current, deltaDays)));
  };

  const firstDay = weekDays[0] ?? parseLocalDateString(selectedDate);
  const lastDay = weekDays[6] ?? firstDay;

  return (
    <Card padded={false} className="p-3">
      <View className="mb-2 flex-row items-center justify-between">
        <IconButton
          icon={<ChevronLeft size={18} color={colors.text} />}
          accessibilityLabel="Previous week"
          tooltip="Prev week"
          onPress={() => handleShiftWeek(-7)}
        />
        <Text className="text-sm font-semibold" style={{ color: colors.text }}>
          {format(firstDay, 'MMM d')} – {format(lastDay, 'MMM d, yyyy')}
        </Text>
        <IconButton
          icon={<ChevronRight size={18} color={colors.text} />}
          accessibilityLabel="Next week"
          tooltip="Next week"
          onPress={() => handleShiftWeek(7)}
        />
      </View>

      <View className="flex-row gap-1">
        {weekDays.map((day) => {
          const dateKey = toLocalDateString(day);
          const isSelected = dateKey === selectedDate;
          const isTodayDate = dateKey === todayStr;
          const items = occurrencesByDate[dateKey] ?? [];
          const dots = Array.from(new Set(items.map((i) => i.eventType))).slice(0, 3);

          return (
            <Pressable
              key={dateKey}
              accessibilityRole="button"
              accessibilityLabel={`${format(day, 'EEEE, MMMM d')}, ${items.length} items`}
              accessibilityState={{ selected: isSelected }}
              onPress={() => onSelectDate(dateKey)}
              className="min-h-[60px] flex-1 items-center justify-center rounded-xl py-2 active:opacity-80"
              style={{
                backgroundColor: isSelected
                  ? colors.primary
                  : isTodayDate
                    ? colors.primaryTint
                    : colors.elevated,
              }}
            >
              <Text
                className="text-[10px] font-semibold uppercase"
                style={{
                  color: isSelected
                    ? colors.primaryTextOnFill
                    : isTodayDate
                      ? colors.primary
                      : colors.textMuted,
                }}
              >
                {format(day, 'EEE')}
              </Text>
              <Text
                className="mt-1 text-sm font-bold"
                style={{
                  color: isSelected
                    ? colors.primaryTextOnFill
                    : isTodayDate
                      ? colors.primary
                      : colors.text,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {day.getDate()}
              </Text>
              <View className="mt-1 h-2 flex-row items-center gap-0.5">
                {dots.map((t) => (
                  <View
                    key={t}
                    className="h-1.5 w-1.5 rounded-full"
                    style={{
                      backgroundColor: isSelected
                        ? colors.primaryTextOnFill
                        : getEventTypeStyle(t).color,
                    }}
                  />
                ))}
              </View>
            </Pressable>
          );
        })}
      </View>
    </Card>
  );
}
