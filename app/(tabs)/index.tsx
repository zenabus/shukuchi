import React, { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { format } from 'date-fns';
import {
  AlertTriangle,
  Cake,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Pill,
  Search,
  Tag,
  Users,
  Wallet,
  X,
} from 'lucide-react-native';
import { Card } from '@/components/ui/Card';
import { StatusPill } from '@/components/ui/StatusPill';
import { EmptyState } from '@/components/ui/EmptyState';
import { Button } from '@/components/ui/Button';
import { EventRowCard } from '@/components/ui/EventRowCard';
import { EventTypeIcon } from '@/components/ui/EventTypeIcon';
import { SkeletonCard } from '@/components/ui/SkeletonCard';
import { useToast } from '@/components/ui/ToastProvider';
import { calendarService } from '@/services/calendar.service';
import { modulesRepository } from '@/database/repositories/modules.repository';
import { settingsRepository } from '@/database/repositories/settings.repository';
import { useAppTheme } from '@/constants/theme';
import type { EventType } from '@/constants/eventTypes';
import {
  formatEventTime,
  formatRelativeDate,
  getTimeOfDayGreeting,
  toLocalDateString,
} from '@/utils/date';
import { formatCurrency } from '@/utils/format';
import { invalidateEventQueries } from '@/utils/invalidateEventQueries';
import { useAppStore } from '@/stores/appStore';

export default function HomeScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const isDbReady = useAppStore((s) => s.isDbReady);
  const { colors } = useAppTheme();
  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [overdueExpanded, setOverdueExpanded] = useState(true);

  const now = new Date();
  const today = toLocalDateString(now);
  const dayHeader = format(now, 'EEEE').toUpperCase();
  const formattedToday = format(now, 'EEEE, MMMM d');
  const greeting = getTimeOfDayGreeting(now);

  const { data: appSettings } = useQuery({
    queryKey: ['settings'],
    queryFn: () => settingsRepository.get(),
    enabled: isDbReady,
  });

  const { data: todayItems = [], isLoading: loadingToday } = useQuery({
    queryKey: ['calendar-occurrences', today],
    queryFn: () => calendarService.getOccurrencesForDate(today),
    enabled: isDbReady,
  });

  const { data: overdueItems = [] } = useQuery({
    queryKey: ['overdue-occurrences'],
    queryFn: () => calendarService.getOverdueOccurrences(),
    enabled: isDbReady,
  });

  const { data: paymentItems = [] } = useQuery({
    queryKey: ['payments'],
    queryFn: () => modulesRepository.listPayments(),
    enabled: isDbReady,
  });

  const trimmedQuery = searchQuery.trim();
  const { data: searchResults, isFetching: searching } = useQuery({
    queryKey: ['global-search', trimmedQuery],
    queryFn: () => calendarService.globalSearch(trimmedQuery),
    enabled: isDbReady && trimmedQuery.length > 0,
  });

  const currency = appSettings?.currency ?? 'PHP';

  const meetingsCount = todayItems.filter((i) => i.eventType === 'meeting').length;
  const medsCount = todayItems.filter((i) => i.eventType === 'medicine').length;
  const completedTodayCount = todayItems.filter((i) => i.status === 'completed').length;
  const completionPct =
    todayItems.length > 0 ? Math.round((completedTodayCount / todayItems.length) * 100) : 0;

  const totalPaymentsDue = useMemo(
    () => paymentItems.reduce((sum, p) => sum + p.amount, 0),
    [paymentItems]
  );

  const totalSearchMatches = searchResults
    ? searchResults.events.length +
      searchResults.medications.length +
      searchResults.payments.length +
      searchResults.contacts.length
    : 0;

  const handleCompleteOccurrence = async (occurrenceId: string, title: string) => {
    await calendarService.completeOccurrence(occurrenceId);
    await invalidateEventQueries(queryClient);
    showToast({
      message: `Completed "${title}"`,
      tone: 'success',
    });
  };

  const handleMoveToToday = async (occurrenceId: string, title: string) => {
    const targetStart = new Date();
    targetStart.setHours(9, 0, 0, 0);
    await calendarService.rescheduleOccurrence(occurrenceId, today, targetStart.toISOString());
    await invalidateEventQueries(queryClient);
    showToast({
      message: `Moved "${title}" to today`,
      tone: 'info',
    });
  };

  const quickModules = [
    {
      label: 'Medications',
      route: '/medications' as const,
      icon: <Pill size={16} color={colors.emerald} />,
      tint: colors.emeraldTint,
    },
    {
      label: 'Meetings',
      route: '/meetings' as const,
      icon: <Users size={16} color={colors.indigo} />,
      tint: colors.indigoTint,
    },
    {
      label: 'Birthdays',
      route: '/birthdays' as const,
      icon: <Cake size={16} color={colors.rose} />,
      tint: colors.roseTint,
    },
    {
      label: 'Categories',
      route: '/categories' as const,
      icon: <Tag size={16} color={colors.primary} />,
      tint: colors.primaryTint,
    },
  ];

  return (
    <SafeAreaView
      className="flex-1"
      style={{ backgroundColor: colors.background }}
      edges={['top']}
    >
      <ScrollView
        className="flex-1 px-4 pt-3"
        contentContainerStyle={{ paddingBottom: 120 }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Daily Briefing Hero */}
        <View className="flex-row items-start justify-between">
          <View className="flex-1">
            <Text
              className="text-[11px] font-semibold uppercase tracking-widest"
              style={{ color: colors.primary }}
            >
              {dayHeader} · DAILY BRIEFING
            </Text>
            <Text
              className="mt-1 text-3xl font-bold tracking-tight"
              style={{ color: colors.text }}
            >
              {greeting}
            </Text>
            <Text className="mt-0.5 text-sm" style={{ color: colors.textSecondary }}>
              {formattedToday}
            </Text>
          </View>
          <StatusPill
            label="Shukuchi"
            tone="primary"
            icon={
              <Image
                source={require('../../weaver_shukuchi.png')}
                style={{ width: 16, height: 16, borderRadius: 4 }}
                accessibilityLabel="Shukuchi app icon"
              />
            }
          />
        </View>

        {/* Daily Progress Summary */}
        {todayItems.length > 0 ? (
          <Card className="mt-4" padded>
            <View className="flex-row items-center justify-between">
              <Text className="text-xs font-semibold" style={{ color: colors.text }}>
                Today&apos;s Progress
              </Text>
              <Text
                className="text-xs font-semibold"
                style={{ color: colors.primary, fontVariant: ['tabular-nums'] }}
              >
                {completedTodayCount} / {todayItems.length} done ({completionPct}%)
              </Text>
            </View>
            <View
              className="mt-2.5 h-2 w-full overflow-hidden rounded-full"
              style={{ backgroundColor: colors.elevated }}
            >
              <View
                className="h-full rounded-full"
                style={{
                  width: `${completionPct}%`,
                  backgroundColor: completionPct === 100 ? colors.emerald : colors.primary,
                }}
              />
            </View>
          </Card>
        ) : null}

        {/* Global Search Bar */}
        <View
          className="mt-4 flex-row items-center rounded-2xl px-3.5"
          style={{
            backgroundColor: colors.surface,
            borderColor: searchFocused ? colors.primary : colors.border,
            borderWidth: searchFocused ? 1.5 : 1,
          }}
        >
          <Search size={18} color={searchFocused ? colors.primary : colors.textMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            placeholder="Search events, medicines, payments, contacts..."
            placeholderTextColor={colors.textMuted}
            accessibilityLabel="Global search across events, medicines, payments, and contacts"
            className="ml-2.5 min-h-[46px] flex-1 text-sm"
            style={{ color: colors.text }}
          />
          {searchQuery.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear search query"
              onPress={() => setSearchQuery('')}
              className="h-9 w-9 items-center justify-center rounded-xl"
              style={{ backgroundColor: colors.elevated }}
            >
              <X size={15} color={colors.textSecondary} />
            </Pressable>
          ) : null}
        </View>

        {/* Actionable Global Search Results */}
        {trimmedQuery.length > 0 ? (
          <Card className="mt-3">
            <View className="flex-row items-center justify-between">
              <Text
                className="text-[11px] font-semibold uppercase tracking-widest"
                style={{ color: colors.primary }}
              >
                Search Results
              </Text>
              <StatusPill
                label={searching ? 'Searching...' : `${totalSearchMatches} found`}
                tone="neutral"
                tabular
              />
            </View>

            {!searching && totalSearchMatches === 0 ? (
              <Text className="mt-3 text-sm" style={{ color: colors.textSecondary }}>
                No matches for &ldquo;{trimmedQuery}&rdquo;. Try another keyword.
              </Text>
            ) : null}

            {searchResults && searchResults.events.length > 0 ? (
              <View className="mt-3">
                <Text
                  className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: colors.textMuted }}
                >
                  Events ({searchResults.events.length})
                </Text>
                <View className="gap-1.5">
                  {searchResults.events.slice(0, 5).map((ev) => (
                    <Pressable
                      key={ev.id}
                      accessibilityRole="button"
                      accessibilityLabel={`Open event ${ev.title}`}
                      onPress={() => router.push(`/events/${ev.id}`)}
                      className="flex-row items-center gap-3 rounded-xl p-2.5 active:opacity-80"
                      style={{ backgroundColor: colors.elevated }}
                    >
                      <EventTypeIcon eventType={ev.eventType as EventType} size="sm" />
                      <View className="flex-1">
                        <Text
                          className="text-sm font-semibold"
                          style={{ color: colors.text }}
                          numberOfLines={1}
                        >
                          {ev.title}
                        </Text>
                        <Text
                          className="text-xs"
                          style={{ color: colors.textSecondary, fontVariant: ['tabular-nums'] }}
                        >
                          {formatEventTime(ev.startAt)}
                        </Text>
                      </View>
                      <ChevronRight size={16} color={colors.textMuted} />
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : null}

            {searchResults && searchResults.medications.length > 0 ? (
              <View className="mt-3">
                <Text
                  className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: colors.textMuted }}
                >
                  Medications ({searchResults.medications.length})
                </Text>
                <View className="gap-1.5">
                  {searchResults.medications.slice(0, 4).map((med) => (
                    <Pressable
                      key={med.id}
                      accessibilityRole="button"
                      accessibilityLabel={`Open medication ${med.name}`}
                      onPress={() => router.push('/medications')}
                      className="flex-row items-center gap-3 rounded-xl p-2.5 active:opacity-80"
                      style={{ backgroundColor: colors.elevated }}
                    >
                      <EventTypeIcon eventType="medicine" size="sm" />
                      <View className="flex-1">
                        <Text className="text-sm font-semibold" style={{ color: colors.text }}>
                          {med.name}
                        </Text>
                        <Text className="text-xs" style={{ color: colors.textSecondary }}>
                          {med.dosage}
                        </Text>
                      </View>
                      <ChevronRight size={16} color={colors.textMuted} />
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : null}

            {searchResults && searchResults.payments.length > 0 ? (
              <View className="mt-3">
                <Text
                  className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: colors.textMuted }}
                >
                  Payments ({searchResults.payments.length})
                </Text>
                <View className="gap-1.5">
                  {searchResults.payments.slice(0, 4).map((pay) => (
                    <Pressable
                      key={pay.id}
                      accessibilityRole="button"
                      accessibilityLabel={`Open payment ${pay.payee}`}
                      onPress={() => router.push('/(tabs)/payments')}
                      className="flex-row items-center gap-3 rounded-xl p-2.5 active:opacity-80"
                      style={{ backgroundColor: colors.elevated }}
                    >
                      <EventTypeIcon eventType="payment" size="sm" />
                      <View className="flex-1">
                        <Text className="text-sm font-semibold" style={{ color: colors.text }}>
                          {pay.payee}
                        </Text>
                        <Text
                          className="text-xs"
                          style={{ color: colors.amber, fontVariant: ['tabular-nums'] }}
                        >
                          {formatCurrency(pay.amount, pay.currency)}
                        </Text>
                      </View>
                      <ChevronRight size={16} color={colors.textMuted} />
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : null}

            {searchResults && searchResults.contacts.length > 0 ? (
              <View className="mt-3">
                <Text
                  className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: colors.textMuted }}
                >
                  Contacts ({searchResults.contacts.length})
                </Text>
                <View className="gap-1.5">
                  {searchResults.contacts.slice(0, 4).map((c) => (
                    <Pressable
                      key={c.id}
                      accessibilityRole="button"
                      accessibilityLabel={`Open contact ${c.name}`}
                      onPress={() => router.push('/birthdays')}
                      className="flex-row items-center gap-3 rounded-xl p-2.5 active:opacity-80"
                      style={{ backgroundColor: colors.elevated }}
                    >
                      <EventTypeIcon eventType="birthday" size="sm" />
                      <View className="flex-1">
                        <Text className="text-sm font-semibold" style={{ color: colors.text }}>
                          {c.name}
                        </Text>
                        {c.relationship ? (
                          <Text className="text-xs" style={{ color: colors.textSecondary }}>
                            {c.relationship}
                          </Text>
                        ) : null}
                      </View>
                      <ChevronRight size={16} color={colors.textMuted} />
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : null}
          </Card>
        ) : null}

        {/* Smart Overview Tappable KPI Grid (2x2) */}
        <View className="mt-5 flex-row gap-3">
          <Card
            className="flex-1"
            onPress={() => router.push('/meetings')}
            accessibilityLabel={`Meetings today: ${meetingsCount}. Opens Meetings screen`}
          >
            <View className="flex-row items-center justify-between">
              <Text
                className="text-[11px] font-semibold uppercase tracking-wider"
                style={{ color: colors.textSecondary }}
              >
                Meetings
              </Text>
              <View
                className="h-8 w-8 items-center justify-center rounded-xl"
                style={{ backgroundColor: colors.indigoTint }}
              >
                <Users size={15} color={colors.indigo} />
              </View>
            </View>
            <Text
              className="mt-2 text-2xl font-bold"
              style={{ color: colors.indigo, fontVariant: ['tabular-nums'] }}
            >
              {meetingsCount}
            </Text>
            <Text className="mt-0.5 text-[11px]" style={{ color: colors.textMuted }}>
              Scheduled today
            </Text>
          </Card>

          <Card
            className="flex-1"
            onPress={() => router.push('/(tabs)/payments')}
            accessibilityLabel={`Tracked bills total ${formatCurrency(totalPaymentsDue, currency)}. Opens Payments tab`}
          >
            <View className="flex-row items-center justify-between">
              <Text
                className="text-[11px] font-semibold uppercase tracking-wider"
                style={{ color: colors.textSecondary }}
              >
                Payments
              </Text>
              <View
                className="h-8 w-8 items-center justify-center rounded-xl"
                style={{ backgroundColor: colors.amberTint }}
              >
                <Wallet size={15} color={colors.amber} />
              </View>
            </View>
            <Text
              className="mt-2 text-xl font-bold"
              style={{ color: colors.amber, fontVariant: ['tabular-nums'] }}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {formatCurrency(totalPaymentsDue, currency)}
            </Text>
            <Text className="mt-0.5 text-[11px]" style={{ color: colors.textMuted }}>
              {paymentItems.length} tracked {paymentItems.length === 1 ? 'bill' : 'bills'}
            </Text>
          </Card>
        </View>

        <View className="mt-3 flex-row gap-3">
          <Card
            className="flex-1"
            onPress={() => router.push('/medications')}
            accessibilityLabel={`Medicines due today: ${medsCount}. Opens Medications screen`}
          >
            <View className="flex-row items-center justify-between">
              <Text
                className="text-[11px] font-semibold uppercase tracking-wider"
                style={{ color: colors.textSecondary }}
              >
                Medicines
              </Text>
              <View
                className="h-8 w-8 items-center justify-center rounded-xl"
                style={{ backgroundColor: colors.emeraldTint }}
              >
                <Pill size={15} color={colors.emerald} />
              </View>
            </View>
            <Text
              className="mt-2 text-2xl font-bold"
              style={{ color: colors.emerald, fontVariant: ['tabular-nums'] }}
            >
              {medsCount}
            </Text>
            <Text className="mt-0.5 text-[11px]" style={{ color: colors.textMuted }}>
              Doses today
            </Text>
          </Card>

          <Card
            className="flex-1"
            accentColor={overdueItems.length > 0 ? colors.danger : undefined}
            onPress={() => {
              if (overdueItems.length > 0) {
                setOverdueExpanded((prev) => !prev);
              } else {
                router.push('/(tabs)/tasks');
              }
            }}
            accessibilityLabel={`Overdue items: ${overdueItems.length}`}
          >
            <View className="flex-row items-center justify-between">
              <Text
                className="text-[11px] font-semibold uppercase tracking-wider"
                style={{ color: colors.textSecondary }}
              >
                Overdue
              </Text>
              <View
                className="h-8 w-8 items-center justify-center rounded-xl"
                style={{
                  backgroundColor:
                    overdueItems.length > 0 ? colors.dangerTint : colors.elevated,
                }}
              >
                <AlertTriangle
                  size={15}
                  color={overdueItems.length > 0 ? colors.danger : colors.textMuted}
                />
              </View>
            </View>
            <Text
              className="mt-2 text-2xl font-bold"
              style={{
                color: overdueItems.length > 0 ? colors.danger : colors.textMuted,
                fontVariant: ['tabular-nums'],
              }}
            >
              {overdueItems.length}
            </Text>
            <Text className="mt-0.5 text-[11px]" style={{ color: colors.textMuted }}>
              {overdueItems.length > 0 ? 'Needs attention' : 'All caught up'}
            </Text>
          </Card>
        </View>

        {/* Quick Modules Strip */}
        <View className="mt-5">
          <Text
            className="mb-2.5 text-[11px] font-semibold uppercase tracking-widest"
            style={{ color: colors.textSecondary }}
          >
            Modules
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8 }}
          >
            {quickModules.map((mod) => (
              <Pressable
                key={mod.label}
                accessibilityRole="button"
                accessibilityLabel={`Open ${mod.label}`}
                onPress={() => router.push(mod.route)}
                className="min-h-[44px] flex-row items-center gap-2 rounded-2xl px-3.5 py-2 active:opacity-80"
                style={{
                  backgroundColor: colors.surface,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <View
                  className="h-7 w-7 items-center justify-center rounded-lg"
                  style={{ backgroundColor: mod.tint }}
                >
                  {mod.icon}
                </View>
                <Text className="text-xs font-semibold" style={{ color: colors.text }}>
                  {mod.label}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* Actionable Overdue Center */}
        {overdueItems.length > 0 ? (
          <View className="mt-6">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${overdueExpanded ? 'Collapse' : 'Expand'} overdue items`}
              onPress={() => setOverdueExpanded((prev) => !prev)}
              className="mb-3 flex-row items-center justify-between"
            >
              <View className="flex-row items-center gap-2">
                <AlertTriangle size={16} color={colors.danger} />
                <Text className="text-base font-bold" style={{ color: colors.text }}>
                  Attention Required
                </Text>
                <StatusPill label={String(overdueItems.length)} tone="danger" tabular />
              </View>
              {overdueExpanded ? (
                <ChevronUp size={18} color={colors.textSecondary} />
              ) : (
                <ChevronDown size={18} color={colors.textSecondary} />
              )}
            </Pressable>

            {overdueExpanded ? (
              <View className="gap-2.5">
                {overdueItems.map((item) => (
                  <Card
                    key={item.occurrenceId}
                    accentColor={colors.danger}
                    onPress={() => router.push(`/events/${item.eventId}`)}
                    accessibilityLabel={`Overdue item ${item.title}`}
                  >
                    <View className="flex-row items-center gap-3">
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
                          className="mt-0.5 text-xs font-medium"
                          style={{ color: colors.danger, fontVariant: ['tabular-nums'] }}
                        >
                          {formatRelativeDate(item.occurrenceDate)}
                        </Text>
                      </View>
                    </View>
                    <View className="mt-3 flex-row gap-2">
                      <Button
                        label="Move to Today"
                        variant="secondary"
                        size="sm"
                        className="flex-1"
                        icon={<CalendarClock size={14} color={colors.text} />}
                        onPress={() => handleMoveToToday(item.occurrenceId, item.title)}
                      />
                      <Button
                        label="Complete"
                        variant="emerald"
                        size="sm"
                        className="flex-1"
                        icon={<Check size={14} color={colors.emeraldTextOnFill} />}
                        onPress={() => handleCompleteOccurrence(item.occurrenceId, item.title)}
                      />
                    </View>
                  </Card>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}

        {/* Today's Priorities */}
        <View className="mb-3 mt-6 flex-row items-center justify-between">
          <Text className="text-base font-bold" style={{ color: colors.text }}>
            Today&apos;s Priorities
          </Text>
          {todayItems.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open Calendar view"
              onPress={() => router.push('/(tabs)/calendar')}
              className="flex-row items-center gap-1 py-1"
            >
              <Text className="text-xs font-semibold" style={{ color: colors.primary }}>
                Full calendar
              </Text>
              <ChevronRight size={14} color={colors.primary} />
            </Pressable>
          ) : null}
        </View>

        {!isDbReady || loadingToday ? (
          <View className="gap-3">
            <SkeletonCard />
            <SkeletonCard />
          </View>
        ) : todayItems.length === 0 ? (
          <EmptyState
            title="Clear schedule today"
            description="Nothing scheduled for today. Take a breath or add a reminder, meeting, payment, or medicine."
            action={
              <Button
                label="Create Event"
                variant="primary"
                onPress={() => router.push('/events/create')}
              />
            }
          />
        ) : (
          <View className="gap-3">
            {todayItems.map((item) => (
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
                subtitle={item.description}
                onPress={() => router.push(`/events/${item.eventId}`)}
                onComplete={() => handleCompleteOccurrence(item.occurrenceId, item.title)}
              />
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
