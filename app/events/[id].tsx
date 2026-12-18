import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { addDays, parseISO } from 'date-fns';
import {
  Bell,
  CalendarClock,
  Check,
  Clock,
  MapPin,
  Pencil,
  Repeat,
  SkipForward,
  Trash2,
} from 'lucide-react-native';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { StatusPill } from '@/components/ui/StatusPill';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { EventTypeIcon } from '@/components/ui/EventTypeIcon';
import { SkeletonCard } from '@/components/ui/SkeletonCard';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import {
  RecurrenceScopeSheet,
  type RecurrenceMutationScope,
} from '@/components/ui/RecurrenceScopeSheet';
import { useToast } from '@/components/ui/ToastProvider';
import { eventsRepository } from '@/database/repositories/events.repository';
import { calendarService } from '@/services/calendar.service';
import type { EventType } from '@/constants/eventTypes';
import { useAppTheme } from '@/constants/theme';
import { formatDateHeader, formatEventDateTime, toLocalDateString } from '@/utils/date';
import { formatCurrency } from '@/utils/format';
import { invalidateEventQueries } from '@/utils/invalidateEventQueries';

function formatFrequencyLabel(freq?: string | null): string {
  if (!freq || freq === 'once') return 'One-time';
  return freq.charAt(0).toUpperCase() + freq.slice(1).replace(/_/g, ' ');
}

function formatOffsetLabel(minutes: number): string {
  if (minutes === 0) return 'At event time';
  if (minutes < 60) return `${minutes} min before`;
  if (minutes < 1440) return `${Math.round(minutes / 60)} hr before`;
  return `${Math.round(minutes / 1440)} day before`;
}

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { colors, getEventTypeStyle } = useAppTheme();
  const { showToast } = useToast();

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [recurrenceDeleteOpen, setRecurrenceDeleteOpen] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['event', id],
    queryFn: () => eventsRepository.getById(id),
    enabled: Boolean(id),
  });

  if (isLoading) {
    return (
      <SafeAreaView
        className="flex-1"
        style={{ backgroundColor: colors.background }}
        edges={['top', 'bottom']}
      >
        <ScreenHeader title="Event Details" />
        <View className="gap-3 p-4">
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
        </View>
      </SafeAreaView>
    );
  }

  if (!data) {
    return (
      <SafeAreaView
        className="flex-1"
        style={{ backgroundColor: colors.background }}
        edges={['top', 'bottom']}
      >
        <ScreenHeader title="Event Details" />
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-sm" style={{ color: colors.textSecondary }}>
            Event not found or was removed.
          </Text>
          <Button
            label="Go Back"
            variant="secondary"
            className="mt-4"
            onPress={() => router.back()}
          />
        </View>
      </SafeAreaView>
    );
  }

  const { event, occurrences, recurrenceRule, reminders, medication, payment, contact } = data;
  const eventType = (event.eventType as EventType) ?? 'personal';
  const typeStyle = getEventTypeStyle(eventType);
  const isRecurring = Boolean(recurrenceRule && recurrenceRule.frequency !== 'once');

  const todayStr = toLocalDateString(new Date());
  const activeOccurrence =
    occurrences.find((o) => o.status === 'pending' && o.occurrenceDate >= todayStr) ??
    occurrences.find((o) => o.status === 'pending') ??
    occurrences[0];

  const handleComplete = async () => {
    if (!activeOccurrence) return;
    await calendarService.completeOccurrence(activeOccurrence.id);
    await invalidateEventQueries(queryClient);
    showToast({ message: `Completed "${event.title}"`, tone: 'success' });
  };

  const handleSkip = async () => {
    if (!activeOccurrence) return;
    await calendarService.skipOccurrence(activeOccurrence.id);
    await invalidateEventQueries(queryClient);
    showToast({ message: `Skipped occurrence of "${event.title}"`, tone: 'info' });
  };

  const handleRescheduleTomorrow = async () => {
    if (!activeOccurrence) return;
    const base = parseISO(activeOccurrence.startAt);
    const nextStart = addDays(Number.isNaN(base.getTime()) ? new Date() : base, 1);
    await calendarService.rescheduleOccurrence(
      activeOccurrence.id,
      toLocalDateString(nextStart),
      nextStart.toISOString()
    );
    await invalidateEventQueries(queryClient);
    showToast({ message: 'Moved occurrence +1 day', tone: 'info' });
  };

  const handleDeletePress = () => {
    if (isRecurring && activeOccurrence) {
      setRecurrenceDeleteOpen(true);
    } else {
      setConfirmDeleteOpen(true);
    }
  };

  const handleConfirmSingleOrSeriesDelete = async (scope: RecurrenceMutationScope) => {
    setRecurrenceDeleteOpen(false);
    if (scope === 'single' && activeOccurrence) {
      await eventsRepository.softDeleteOccurrence(activeOccurrence.id);
      await invalidateEventQueries(queryClient);
      showToast({ message: 'Removed this occurrence', tone: 'info' });
      return;
    }
    await eventsRepository.softDelete(event.id);
    await invalidateEventQueries(queryClient);
    showToast({ message: `Deleted "${event.title}"`, tone: 'warning' });
    router.back();
  };

  const handleConfirmDeleteEvent = async () => {
    setConfirmDeleteOpen(false);
    await eventsRepository.softDelete(event.id);
    await invalidateEventQueries(queryClient);
    showToast({ message: `Deleted "${event.title}"`, tone: 'warning' });
    router.back();
  };

  const visibleOccurrences = occurrences.slice(0, 8);

  return (
    <SafeAreaView
      className="flex-1"
      style={{ backgroundColor: colors.background }}
      edges={['top', 'bottom']}
    >
      <ScreenHeader
        title="Event Details"
        subtitle={typeStyle.label}
        rightSlot={
          <IconButton
            icon={<Pencil size={18} color={colors.text} />}
            accessibilityLabel={`Edit ${event.title}`}
            tooltip="Edit"
            onPress={() =>
              router.push({ pathname: '/events/create', params: { editId: event.id } })
            }
          />
        }
      />

      <ScrollView
        className="flex-1 px-4 pt-4"
        contentContainerStyle={{ paddingBottom: 48 }}
      >
        {/* Hero Card */}
        <Card accentColor={typeStyle.color}>
          <View className="flex-row items-start gap-3.5">
            <EventTypeIcon eventType={eventType} size="lg" />
            <View className="flex-1">
              <View className="flex-row flex-wrap items-center gap-1.5">
                <StatusPill
                  label={typeStyle.label}
                  color={typeStyle.color}
                  tint={typeStyle.tint}
                />
                <StatusPill
                  label={formatFrequencyLabel(recurrenceRule?.frequency)}
                  tone="neutral"
                  icon={<Repeat size={11} color={colors.textSecondary} />}
                />
                {event.priority === 'high' ? (
                  <StatusPill label="High Priority" tone="danger" />
                ) : null}
              </View>
              <Text
                className="mt-2.5 text-2xl font-bold tracking-tight"
                style={{ color: colors.text }}
              >
                {event.title}
              </Text>
            </View>
          </View>

          {event.description ? (
            <Text
              className="mt-3 text-sm leading-5"
              style={{ color: colors.textSecondary }}
            >
              {event.description}
            </Text>
          ) : null}

          <View
            className="mt-4 gap-2.5 pt-3.5"
            style={{ borderTopWidth: 1, borderTopColor: colors.border }}
          >
            <View className="flex-row items-center gap-2.5">
              <Clock size={15} color={colors.primary} />
              <Text
                className="text-sm font-medium"
                style={{ color: colors.text, fontVariant: ['tabular-nums'] }}
              >
                {formatEventDateTime(event.startAt, event.isAllDay, event.endAt)}
              </Text>
            </View>

            {event.location ? (
              <View className="flex-row items-center gap-2.5">
                <MapPin size={15} color={colors.primary} />
                <Text className="flex-1 text-sm" style={{ color: colors.textSecondary }}>
                  {event.location}
                </Text>
              </View>
            ) : null}

            {reminders.length > 0 ? (
              <View className="flex-row items-center gap-2.5">
                <Bell size={15} color={colors.primary} />
                <Text className="flex-1 text-xs" style={{ color: colors.textSecondary }}>
                  Reminders: {reminders.map((r) => formatOffsetLabel(r.offsetMinutes)).join(', ')}
                </Text>
              </View>
            ) : null}
          </View>
        </Card>

        {/* Linked Module Details Card */}
        {medication ? (
          <Card className="mt-3.5" accentColor={colors.emerald}>
            <Text
              className="text-[11px] font-semibold uppercase tracking-widest"
              style={{ color: colors.emerald }}
            >
              Medication Details
            </Text>
            <View className="mt-2 gap-1.5">
              <Text className="text-sm font-semibold" style={{ color: colors.text }}>
                Dosage: {medication.dosage}
              </Text>
              {medication.instructions ? (
                <Text className="text-xs" style={{ color: colors.textSecondary }}>
                  {medication.instructions}
                </Text>
              ) : null}
              {typeof medication.remainingQuantity === 'number' ? (
                <Text
                  className="text-xs font-medium"
                  style={{ color: colors.textSecondary, fontVariant: ['tabular-nums'] }}
                >
                  Remaining stock: {medication.remainingQuantity}
                  {typeof medication.refillThreshold === 'number'
                    ? ` (Alert at ${medication.refillThreshold})`
                    : ''}
                </Text>
              ) : null}
            </View>
          </Card>
        ) : null}

        {payment ? (
          <Card className="mt-3.5" accentColor={colors.amber}>
            <View className="flex-row items-center justify-between">
              <Text
                className="text-[11px] font-semibold uppercase tracking-widest"
                style={{ color: colors.amber }}
              >
                Payment Details
              </Text>
              {payment.isAutoPay ? <StatusPill label="Auto-Pay" tone="emerald" /> : null}
            </View>
            <View className="mt-2 flex-row items-baseline justify-between">
              <Text className="text-sm font-semibold" style={{ color: colors.text }}>
                {payment.payee}
              </Text>
              <Text
                className="text-lg font-bold"
                style={{ color: colors.amber, fontVariant: ['tabular-nums'] }}
              >
                {formatCurrency(payment.amount, payment.currency)}
              </Text>
            </View>
          </Card>
        ) : null}

        {contact ? (
          <Card className="mt-3.5" accentColor={colors.rose}>
            <Text
              className="text-[11px] font-semibold uppercase tracking-widest"
              style={{ color: colors.rose }}
            >
              Contact
            </Text>
            <Text className="mt-1.5 text-sm font-semibold" style={{ color: colors.text }}>
              {contact.name}
            </Text>
            {contact.relationship ? (
              <Text className="mt-0.5 text-xs" style={{ color: colors.textSecondary }}>
                {contact.relationship}
              </Text>
            ) : null}
          </Card>
        ) : null}

        {/* Active Occurrence Quick Actions */}
        {activeOccurrence && activeOccurrence.status === 'pending' ? (
          <Card className="mt-3.5">
            <View className="mb-3 flex-row items-center justify-between">
              <Text
                className="text-[11px] font-semibold uppercase tracking-widest"
                style={{ color: colors.textSecondary }}
              >
                Next Scheduled Occurrence
              </Text>
              <StatusPill label={formatDateHeader(activeOccurrence.occurrenceDate)} tone="primary" />
            </View>
            <View className="flex-row gap-2">
              <Button
                label="Complete"
                variant="emerald"
                size="sm"
                className="flex-1"
                icon={<Check size={14} color={colors.emeraldTextOnFill} />}
                onPress={handleComplete}
              />
              <Button
                label="+1 Day"
                variant="secondary"
                size="sm"
                className="flex-1"
                icon={<CalendarClock size={14} color={colors.text} />}
                onPress={handleRescheduleTomorrow}
              />
              <Button
                label="Skip"
                variant="secondary"
                size="sm"
                icon={<SkipForward size={14} color={colors.text} />}
                onPress={handleSkip}
              />
            </View>
          </Card>
        ) : null}

        {/* Schedule & Occurrence History */}
        <Card className="mt-3.5">
          <View className="mb-3 flex-row items-center justify-between">
            <Text
              className="text-[11px] font-semibold uppercase tracking-widest"
              style={{ color: colors.textSecondary }}
            >
              Schedule &amp; History
            </Text>
            <StatusPill
              label={`${occurrences.length} ${occurrences.length === 1 ? 'date' : 'dates'}`}
              tone="neutral"
              tabular
            />
          </View>
          <View className="gap-2">
            {visibleOccurrences.map((occ) => (
              <View
                key={occ.id}
                className="flex-row items-center justify-between rounded-xl px-3 py-2.5"
                style={{ backgroundColor: colors.elevated }}
              >
                <Text
                  className="text-xs font-semibold"
                  style={{ color: colors.text, fontVariant: ['tabular-nums'] }}
                >
                  {formatDateHeader(occ.occurrenceDate)}
                </Text>
                <StatusPill
                  label={occ.status.charAt(0).toUpperCase() + occ.status.slice(1)}
                  tone={
                    occ.status === 'completed'
                      ? 'emerald'
                      : occ.status === 'skipped' || occ.status === 'cancelled'
                        ? 'neutral'
                        : 'primary'
                  }
                />
              </View>
            ))}
          </View>
        </Card>

        {/* Destructive Action */}
        <View className="mt-5">
          <Button
            label={isRecurring ? 'Delete Event or Series' : 'Delete Event'}
            variant="danger"
            icon={<Trash2 size={16} color={colors.dangerTextOnFill} />}
            onPress={handleDeletePress}
          />
        </View>
      </ScrollView>

      <ConfirmSheet
        visible={confirmDeleteOpen}
        title={`Delete "${event.title}"?`}
        description="This removes the event and its pending schedule. Completed history logs are kept safely."
        confirmLabel="Delete"
        confirmVariant="danger"
        onConfirm={handleConfirmDeleteEvent}
        onCancel={() => setConfirmDeleteOpen(false)}
      />

      <RecurrenceScopeSheet
        visible={recurrenceDeleteOpen}
        actionTitle={`Delete "${event.title}"?`}
        description="Choose whether to remove only the next occurrence or the entire recurring series. Past logs are preserved."
        isDestructive
        onSelect={handleConfirmSingleOrSeriesDelete}
        onCancel={() => setRecurrenceDeleteOpen(false)}
      />
    </SafeAreaView>
  );
}
