import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { parseISO } from 'date-fns';
import { Card } from '@/components/ui/Card';
import { EventTypeIcon } from '@/components/ui/EventTypeIcon';
import { StatusPill } from '@/components/ui/StatusPill';
import { useAppTheme } from '@/constants/theme';
import type { CalendarOccurrenceItem } from '@/services/calendar.service';
import { formatEventTime, toLocalDateString } from '@/utils/date';

const TIMELINE_HOURS = Array.from({ length: 18 }, (_, i) => i + 6); // 6 AM to 11 PM

function formatHourLabel(hour: number): string {
  if (hour === 0) return '12 AM';
  if (hour === 12) return '12 PM';
  return hour > 12 ? `${hour - 12} PM` : `${hour} AM`;
}

interface DayTimelineProps {
  selectedDate: string;
  occurrences: CalendarOccurrenceItem[];
  onPressEvent: (eventId: string) => void;
}

export function DayTimeline({
  selectedDate,
  occurrences,
  onPressEvent,
}: DayTimelineProps) {
  const { colors, getEventTypeStyle } = useAppTheme();
  const isViewingToday = selectedDate === toLocalDateString(new Date());
  const currentHour = new Date().getHours();

  const allDayItems = occurrences.filter((o) => o.isAllDay);
  const timedItems = occurrences.filter((o) => !o.isAllDay);

  const itemsByHour = new Map<number, CalendarOccurrenceItem[]>();
  for (const item of timedItems) {
    const dt = parseISO(item.startAt);
    const hr = Number.isNaN(dt.getTime()) ? 9 : Math.max(6, Math.min(23, dt.getHours()));
    const list = itemsByHour.get(hr) ?? [];
    list.push(item);
    itemsByHour.set(hr, list);
  }

  return (
    <View className="gap-3">
      {/* Pinned All-Day Strip */}
      {allDayItems.length > 0 ? (
        <Card padded={false} className="p-3.5">
          <Text
            className="mb-2 text-[11px] font-semibold uppercase tracking-widest"
            style={{ color: colors.textSecondary }}
          >
            All-Day
          </Text>
          <View className="gap-2">
            {allDayItems.map((item) => {
              const style = getEventTypeStyle(item.eventType);
              return (
                <Pressable
                  key={item.occurrenceId}
                  accessibilityRole="button"
                  accessibilityLabel={`All day ${item.title}`}
                  onPress={() => onPressEvent(item.eventId)}
                  className="flex-row items-center gap-2.5 rounded-xl px-3 py-2.5 active:opacity-80"
                  style={{ backgroundColor: style.tint }}
                >
                  <EventTypeIcon eventType={item.eventType} size="sm" />
                  <Text
                    className="flex-1 text-sm font-semibold"
                    style={{ color: colors.text }}
                    numberOfLines={1}
                  >
                    {item.title}
                  </Text>
                  <StatusPill label={style.label} color={style.color} tint={colors.surface} />
                </Pressable>
              );
            })}
          </View>
        </Card>
      ) : null}

      {/* Hourly Timeline */}
      <Card padded={false} className="px-3.5 py-2">
        {TIMELINE_HOURS.map((hour) => {
          const slotItems = itemsByHour.get(hour) ?? [];
          const isCurrentHour = isViewingToday && currentHour === hour;

          return (
            <View
              key={hour}
              className="min-h-[48px] flex-row py-2"
              style={{
                borderBottomWidth: hour === 23 ? 0 : 1,
                borderBottomColor: colors.border,
              }}
            >
              <View className="w-14 pr-2 pt-0.5">
                <Text
                  className="text-[11px] font-semibold"
                  style={{
                    color: isCurrentHour ? colors.primary : colors.textMuted,
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {formatHourLabel(hour)}
                </Text>
              </View>

              <View className="flex-1">
                {isCurrentHour ? (
                  <View
                    className="mb-1.5 flex-row items-center"
                    pointerEvents="none"
                  >
                    <View
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: colors.primary }}
                    />
                    <View
                      className="h-[1.5px] flex-1"
                      style={{ backgroundColor: colors.primary }}
                    />
                  </View>
                ) : null}

                {slotItems.length > 0 ? (
                  <View className="gap-2">
                    {slotItems.map((item) => {
                      const style = getEventTypeStyle(item.eventType);
                      return (
                        <Pressable
                          key={item.occurrenceId}
                          accessibilityRole="button"
                          accessibilityLabel={`${item.title} at ${formatEventTime(item.startAt, false, item.endAt)}`}
                          onPress={() => onPressEvent(item.eventId)}
                          className="flex-row items-center gap-2.5 rounded-xl p-2.5 active:opacity-80"
                          style={{
                            backgroundColor: style.tint,
                            borderLeftWidth: 3,
                            borderLeftColor: style.color,
                          }}
                        >
                          <EventTypeIcon eventType={item.eventType} size="sm" />
                          <View className="flex-1">
                            <Text
                              className="text-sm font-semibold"
                              style={{ color: colors.text }}
                              numberOfLines={1}
                            >
                              {item.title}
                            </Text>
                            <Text
                              className="text-xs"
                              style={{
                                color: colors.textSecondary,
                                fontVariant: ['tabular-nums'],
                              }}
                            >
                              {formatEventTime(item.startAt, false, item.endAt)}
                            </Text>
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : null}
              </View>
            </View>
          );
        })}
      </Card>
    </View>
  );
}
