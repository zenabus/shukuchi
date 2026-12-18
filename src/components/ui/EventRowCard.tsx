import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Check, ChevronRight, Clock } from 'lucide-react-native';
import { Card } from '@/components/ui/Card';
import { EventTypeIcon } from '@/components/ui/EventTypeIcon';
import { StatusPill } from '@/components/ui/StatusPill';
import { useAppTheme } from '@/constants/theme';
import type { EventType } from '@/constants/eventTypes';
import { formatEventTime, formatRelativeDate } from '@/utils/date';

interface EventRowCardProps {
  title: string;
  eventType: EventType;
  startAt: string;
  endAt?: string | null;
  isAllDay?: boolean;
  occurrenceDate?: string;
  status: string;
  priority?: string;
  subtitle?: string | null;
  showRelativeDate?: boolean;
  onPress?: () => void;
  onComplete?: () => void;
}

/**
 * Unified schedule/event row used across Home, Calendar, Tasks, and Meetings.
 * Pairs semantic accent color + Lucide icon + formatted tabular time + accessible quick check.
 */
export function EventRowCard({
  title,
  eventType,
  startAt,
  endAt,
  isAllDay = false,
  occurrenceDate,
  status,
  priority,
  subtitle,
  showRelativeDate = false,
  onPress,
  onComplete,
}: EventRowCardProps) {
  const { colors, getEventTypeStyle } = useAppTheme();
  const typeStyle = getEventTypeStyle(eventType);

  const isCompleted = status === 'completed';
  const isSkipped = status === 'skipped' || status === 'cancelled';
  const formattedTime = formatEventTime(startAt, isAllDay, endAt);
  const relativeDate = showRelativeDate && occurrenceDate ? formatRelativeDate(occurrenceDate) : null;
  const isOverdue = Boolean(relativeDate && relativeDate.includes('overdue') && status === 'pending');

  return (
    <Card
      accentColor={isOverdue ? colors.danger : typeStyle.color}
      onPress={onPress}
      accessibilityLabel={`${title}, ${typeStyle.label}, ${formattedTime}, ${status}`}
      accessibilityHint={onPress ? 'Opens event details' : undefined}
    >
      <View className="flex-row items-center gap-3">
        <EventTypeIcon eventType={eventType} size="md" />

        <View className="flex-1">
          <View className="flex-row items-center gap-2">
            <Text
              className={`flex-1 text-sm font-semibold ${
                isCompleted ? 'line-through' : ''
              }`}
              style={{
                color: isCompleted || isSkipped ? colors.textMuted : colors.text,
              }}
              numberOfLines={1}
            >
              {title}
            </Text>
            {priority === 'high' && status === 'pending' ? (
              <StatusPill label="High" tone="danger" />
            ) : null}
          </View>

          <View className="mt-1 flex-row flex-wrap items-center gap-2">
            <View className="flex-row items-center gap-1">
              <Clock size={12} color={isOverdue ? colors.danger : colors.textSecondary} />
              <Text
                className="text-xs font-medium"
                style={{
                  color: isOverdue ? colors.danger : colors.textSecondary,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {relativeDate ? `${relativeDate} · ${formattedTime}` : formattedTime}
              </Text>
            </View>
            <StatusPill
              label={
                isCompleted
                  ? 'Done'
                  : isSkipped
                    ? 'Skipped'
                    : typeStyle.label
              }
              color={isCompleted ? colors.emerald : isSkipped ? colors.textMuted : typeStyle.color}
              tint={isCompleted ? colors.emeraldTint : isSkipped ? colors.elevated : typeStyle.tint}
            />
          </View>

          {subtitle ? (
            <Text
              className="mt-1 text-xs"
              style={{ color: colors.textMuted }}
              numberOfLines={1}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>

        {onComplete && status === 'pending' ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Mark ${title} at ${formattedTime} as complete`}
            onPress={(e) => {
              e.stopPropagation();
              onComplete();
            }}
            className="h-11 w-11 items-center justify-center rounded-xl active:opacity-80"
            style={{ backgroundColor: colors.emeraldTint }}
          >
            <Check size={18} color={colors.emerald} />
          </Pressable>
        ) : onPress ? (
          <View className="h-8 w-8 items-center justify-center">
            <ChevronRight size={16} color={colors.textMuted} />
          </View>
        ) : null}
      </View>
    </Card>
  );
}
