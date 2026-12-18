import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Check, Clock, MapPin, Plus, Users } from 'lucide-react-native';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { StatusPill } from '@/components/ui/StatusPill';
import { EmptyState } from '@/components/ui/EmptyState';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { SkeletonCard } from '@/components/ui/SkeletonCard';
import { useToast } from '@/components/ui/ToastProvider';
import { calendarService } from '@/services/calendar.service';
import { useAppTheme } from '@/constants/theme';
import { formatDateHeader, formatEventTime, toLocalDateString } from '@/utils/date';
import { invalidateEventQueries } from '@/utils/invalidateEventQueries';
import { useAppStore } from '@/stores/appStore';

type MeetingSegment = 'today' | 'upcoming';

export default function MeetingsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const isDbReady = useAppStore((s) => s.isDbReady);
  const { colors } = useAppTheme();
  const { showToast } = useToast();

  const [segment, setSegment] = useState<MeetingSegment>('today');
  const today = toLocalDateString(new Date());

  const { data: todayMeetings = [], isLoading: loadingToday } = useQuery({
    queryKey: ['meetings-today', today],
    queryFn: () => calendarService.getOccurrencesForDate(today, ['meeting']),
    enabled: isDbReady,
  });

  const { data: upcomingMeetings = [], isLoading: loadingUpcoming } = useQuery({
    queryKey: ['meetings-upcoming'],
    queryFn: () => calendarService.getUpcomingOccurrences(14, ['meeting']),
    enabled: isDbReady,
  });

  const activeList = segment === 'today' ? todayMeetings : upcomingMeetings;
  const isLoading = segment === 'today' ? loadingToday : loadingUpcoming;

  const handleComplete = async (occurrenceId: string, title: string) => {
    await calendarService.completeOccurrence(occurrenceId);
    await invalidateEventQueries(queryClient);
    showToast({ message: `Completed "${title}"`, tone: 'success' });
  };

  return (
    <SafeAreaView
      className="flex-1"
      style={{ backgroundColor: colors.background }}
      edges={['top', 'bottom']}
    >
      <ScreenHeader
        title="Meetings"
        subtitle="Appointments & calls"
        rightSlot={
          <IconButton
            icon={<Plus size={18} color={colors.primaryTextOnFill} />}
            variant="primary"
            accessibilityLabel="Schedule new meeting"
            tooltip="New Meeting"
            onPress={() =>
              router.push({ pathname: '/events/create', params: { eventType: 'meeting' } })
            }
          />
        }
      />

      <ScrollView
        className="flex-1 px-4 pt-4"
        contentContainerStyle={{ paddingBottom: 48 }}
      >
        <SegmentedControl
          options={[
            { value: 'today' as const, label: 'Today', badge: todayMeetings.length },
            { value: 'upcoming' as const, label: 'Next 14 Days', badge: upcomingMeetings.length },
          ]}
          value={segment}
          onChange={setSegment}
        />

        <View className="mt-4">
          {!isDbReady || isLoading ? (
            <View className="gap-3">
              <SkeletonCard />
              <SkeletonCard />
            </View>
          ) : activeList.length === 0 ? (
            <EmptyState
              icon={<Users size={22} color={colors.indigo} />}
              title={segment === 'today' ? 'No meetings today' : 'No upcoming meetings'}
              description="Schedule a client call, appointment, or sync with location and prep notes."
              action={
                <Button
                  label="Schedule Meeting"
                  variant="primary"
                  onPress={() =>
                    router.push({ pathname: '/events/create', params: { eventType: 'meeting' } })
                  }
                />
              }
            />
          ) : (
            <View className="gap-3">
              {activeList.map((m) => {
                const timeRange = formatEventTime(m.startAt, m.isAllDay, m.endAt);
                const isDone = m.status === 'completed';

                return (
                  <Card
                    key={m.occurrenceId}
                    accentColor={colors.indigo}
                    onPress={() => router.push(`/events/${m.eventId}`)}
                    accessibilityLabel={`Meeting ${m.title}, ${timeRange}`}
                  >
                    <View className="flex-row items-start justify-between gap-2">
                      <View className="flex-1 flex-row items-center gap-3">
                        <View
                          className="h-10 w-10 items-center justify-center rounded-xl"
                          style={{ backgroundColor: colors.indigoTint }}
                        >
                          <Users size={18} color={colors.indigo} />
                        </View>
                        <View className="flex-1">
                          <Text
                            className={`text-base font-semibold ${isDone ? 'line-through' : ''}`}
                            style={{ color: isDone ? colors.textMuted : colors.text }}
                            numberOfLines={1}
                          >
                            {m.title}
                          </Text>
                          <View className="mt-1 flex-row items-center gap-1.5">
                            <Clock size={12} color={colors.textSecondary} />
                            <Text
                              className="text-xs font-medium"
                              style={{ color: colors.textSecondary, fontVariant: ['tabular-nums'] }}
                            >
                              {segment === 'upcoming'
                                ? `${formatDateHeader(m.occurrenceDate)} · ${timeRange}`
                                : timeRange}
                            </Text>
                          </View>
                        </View>
                      </View>
                      <StatusPill
                        label={isDone ? 'Done' : 'Scheduled'}
                        tone={isDone ? 'emerald' : 'indigo'}
                      />
                    </View>

                    {m.location ? (
                      <View className="mt-2.5">
                        <StatusPill
                          label={m.location}
                          tone="neutral"
                          icon={<MapPin size={11} color={colors.textSecondary} />}
                        />
                      </View>
                    ) : null}

                    {m.description ? (
                      <Text
                        className="mt-2 text-xs leading-4"
                        style={{ color: colors.textSecondary }}
                        numberOfLines={2}
                      >
                        {m.description}
                      </Text>
                    ) : null}

                    {m.status === 'pending' ? (
                      <View className="mt-3">
                        <Button
                          label="Mark Completed"
                          variant="emerald"
                          size="sm"
                          icon={<Check size={14} color={colors.emeraldTextOnFill} />}
                          accessibilityLabel={`Mark meeting ${m.title} completed`}
                          onPress={() => handleComplete(m.occurrenceId, m.title)}
                        />
                      </View>
                    ) : null}
                  </Card>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
