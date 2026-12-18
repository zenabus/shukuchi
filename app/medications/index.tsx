import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { format, isAfter, parseISO, subDays } from 'date-fns';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  History,
  PackagePlus,
  Pill,
  Plus,
  SkipForward,
} from 'lucide-react-native';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { StatusPill } from '@/components/ui/StatusPill';
import { EmptyState } from '@/components/ui/EmptyState';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SkeletonCard } from '@/components/ui/SkeletonCard';
import { useToast } from '@/components/ui/ToastProvider';
import { modulesRepository } from '@/database/repositories/modules.repository';
import { calendarService } from '@/services/calendar.service';
import { useAppTheme } from '@/constants/theme';
import { toLocalDateString } from '@/utils/date';
import { invalidateEventQueries } from '@/utils/invalidateEventQueries';
import { useAppStore } from '@/stores/appStore';

export default function MedicationsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const userId = useAppStore((s) => s.userId);
  const isDbReady = useAppStore((s) => s.isDbReady);
  const { colors } = useAppTheme();
  const { showToast } = useToast();

  const [historyOpen, setHistoryOpen] = useState(true);

  const { data: meds = [], isLoading } = useQuery({
    queryKey: ['medications'],
    queryFn: () => modulesRepository.listMedications(),
    enabled: isDbReady,
  });

  const today = toLocalDateString(new Date());

  const { data: logs = [] } = useQuery({
    queryKey: ['medication-logs'],
    queryFn: () => modulesRepository.listMedicationLogs(),
    enabled: isDbReady,
  });

  const { data: todayMedOccs = [] } = useQuery({
    queryKey: ['tasks-today', today, 'medicine'],
    queryFn: () => calendarService.getOccurrencesForDate(today, ['medicine']),
    enabled: isDbReady,
  });

  const { data: overdueAll = [] } = useQuery({
    queryKey: ['overdue-occurrences'],
    queryFn: () => calendarService.getOverdueOccurrences(),
    enabled: isDbReady,
  });

  const pendingOccByEventId = useMemo(() => {
    const map = new Map<string, string>();
    for (const occ of todayMedOccs) {
      if (occ.status === 'pending' && !map.has(occ.eventId)) {
        map.set(occ.eventId, occ.occurrenceId);
      }
    }
    for (const occ of overdueAll) {
      if (occ.eventType === 'medicine' && !map.has(occ.eventId)) {
        map.set(occ.eventId, occ.occurrenceId);
      }
    }
    return map;
  }, [overdueAll, todayMedOccs]);

  const medNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const m of meds) map.set(m.id, m.name);
    return map;
  }, [meds]);

  // 7-day non-prescriptive intake log summary
  const weeklySummary = useMemo(() => {
    const cutoff = subDays(new Date(), 7);
    const recent = logs.filter((l) => {
      const dt = parseISO(l.loggedAt);
      return !Number.isNaN(dt.getTime()) && isAfter(dt, cutoff);
    });
    const taken = recent.filter((l) => l.status === 'taken').length;
    const skipped = recent.filter((l) => l.status === 'skipped').length;
    const total = taken + skipped;
    const rate = total > 0 ? Math.round((taken / total) * 100) : 0;
    return { taken, skipped, total, rate };
  }, [logs]);

  const handleLog = async (
    medicationId: string,
    eventId: string,
    medName: string,
    status: 'taken' | 'skipped'
  ) => {
    const matchingOccId = pendingOccByEventId.get(eventId) ?? null;
    if (matchingOccId) {
      if (status === 'taken') {
        await calendarService.completeOccurrence(matchingOccId);
      } else {
        await calendarService.skipOccurrence(matchingOccId);
      }
    } else {
      await modulesRepository.logMedicationIntake({ userId, medicationId, status });
    }
    await invalidateEventQueries(queryClient);
    showToast({
      message: status === 'taken' ? `Logged "${medName}" as taken` : `Skipped "${medName}"`,
      tone: status === 'taken' ? 'success' : 'info',
    });
  };

  const handleRefill = async (medicationId: string, medName: string, currentQty: number) => {
    await modulesRepository.updateMedicationQuantity(medicationId, currentQty + 30);
    await invalidateEventQueries(queryClient);
    showToast({
      message: `Added +30 supply to "${medName}"`,
      tone: 'success',
    });
  };

  return (
    <SafeAreaView
      className="flex-1"
      style={{ backgroundColor: colors.background }}
      edges={['top', 'bottom']}
    >
      <ScreenHeader
        title="Medications"
        subtitle="Non-prescriptive intake tracking"
        rightSlot={
          <IconButton
            icon={<Plus size={18} color={colors.emeraldTextOnFill} />}
            variant="emerald"
            accessibilityLabel="Add new medication schedule"
            tooltip="Add Medicine"
            onPress={() =>
              router.push({ pathname: '/events/create', params: { eventType: 'medicine' } })
            }
          />
        }
      />

      <ScrollView
        className="flex-1 px-4 pt-4"
        contentContainerStyle={{ paddingBottom: 48 }}
      >
        {/* 7-Day Adherence Summary */}
        <Card accentColor={colors.emerald}>
          <View className="flex-row items-center justify-between">
            <Text
              className="text-[11px] font-semibold uppercase tracking-widest"
              style={{ color: colors.emerald }}
            >
              7-Day Intake Log
            </Text>
            <StatusPill
              label={weeklySummary.total > 0 ? `${weeklySummary.rate}% taken` : 'No logs yet'}
              tone="emerald"
              tabular
            />
          </View>
          <View className="mt-3 flex-row gap-4">
            <View>
              <Text
                className="text-2xl font-bold"
                style={{ color: colors.emerald, fontVariant: ['tabular-nums'] }}
              >
                {weeklySummary.taken}
              </Text>
              <Text className="text-xs" style={{ color: colors.textSecondary }}>
                Taken
              </Text>
            </View>
            <View>
              <Text
                className="text-2xl font-bold"
                style={{ color: colors.textSecondary, fontVariant: ['tabular-nums'] }}
              >
                {weeklySummary.skipped}
              </Text>
              <Text className="text-xs" style={{ color: colors.textSecondary }}>
                Skipped
              </Text>
            </View>
            <View>
              <Text
                className="text-2xl font-bold"
                style={{ color: colors.text, fontVariant: ['tabular-nums'] }}
              >
                {meds.length}
              </Text>
              <Text className="text-xs" style={{ color: colors.textSecondary }}>
                Active Schedules
              </Text>
            </View>
          </View>
          <View
            className="mt-3 h-2 w-full overflow-hidden rounded-full"
            style={{ backgroundColor: colors.elevated }}
          >
            <View
              className="h-full rounded-full"
              style={{ width: `${weeklySummary.rate}%`, backgroundColor: colors.emerald }}
            />
          </View>
        </Card>

        {/* Medications List */}
        <Text
          className="mb-3 mt-6 text-xs font-bold uppercase tracking-widest"
          style={{ color: colors.textSecondary }}
        >
          Your Schedules
        </Text>

        {!isDbReady || isLoading ? (
          <View className="gap-3">
            <SkeletonCard />
            <SkeletonCard />
          </View>
        ) : meds.length === 0 ? (
          <EmptyState
            icon={<Pill size={22} color={colors.emerald} />}
            title="No medications scheduled"
            description="Track dosages, intake instructions, and refill stock in one calm place."
            action={
              <Button
                label="Add Medicine"
                variant="emerald"
                onPress={() =>
                  router.push({ pathname: '/events/create', params: { eventType: 'medicine' } })
                }
              />
            }
          />
        ) : (
          <View className="gap-3">
            {meds.map((med) => {
              const hasStock = typeof med.remainingQuantity === 'number';
              const lowStock =
                hasStock &&
                typeof med.refillThreshold === 'number' &&
                med.remainingQuantity! <= med.refillThreshold;

              return (
                <Card
                  key={med.id}
                  accentColor={lowStock ? colors.amber : colors.emerald}
                  onPress={() => router.push(`/events/${med.eventId}`)}
                  accessibilityLabel={`Medication ${med.name}, dosage ${med.dosage}`}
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
                          className="text-base font-semibold"
                          style={{ color: colors.text }}
                          numberOfLines={1}
                        >
                          {med.name}
                        </Text>
                        {med.instructions ? (
                          <Text
                            className="mt-0.5 text-xs"
                            style={{ color: colors.textSecondary }}
                            numberOfLines={2}
                          >
                            {med.instructions}
                          </Text>
                        ) : null}
                      </View>
                    </View>
                    <StatusPill label={med.dosage} tone="emerald" />
                  </View>

                  {hasStock ? (
                    <View className="mt-3 flex-row items-center justify-between gap-2">
                      <StatusPill
                        label={
                          lowStock
                            ? `Low stock · ${med.remainingQuantity} left`
                            : `${med.remainingQuantity} remaining`
                        }
                        tone={lowStock ? 'amber' : 'neutral'}
                        icon={
                          lowStock ? (
                            <AlertTriangle size={11} color={colors.amber} />
                          ) : undefined
                        }
                        tabular
                      />
                      {lowStock ? (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`Refill ${med.name} supply by 30`}
                          onPress={(e) => {
                            e.stopPropagation();
                            handleRefill(med.id, med.name, med.remainingQuantity ?? 0);
                          }}
                          className="min-h-[34px] flex-row items-center gap-1 rounded-xl px-2.5 py-1.5 active:opacity-80"
                          style={{ backgroundColor: colors.amberTint }}
                        >
                          <PackagePlus size={13} color={colors.amber} />
                          <Text className="text-xs font-semibold" style={{ color: colors.amber }}>
                            +30 Refill
                          </Text>
                        </Pressable>
                      ) : null}
                    </View>
                  ) : null}

                  <View className="mt-3.5 flex-row gap-2">
                    <Button
                      label="Taken"
                      variant="emerald"
                      size="sm"
                      className="flex-1"
                      icon={<Check size={14} color={colors.emeraldTextOnFill} />}
                      accessibilityLabel={`Log ${med.name} as taken`}
                      onPress={() => handleLog(med.id, med.eventId, med.name, 'taken')}
                    />
                    <Button
                      label="Skip"
                      variant="secondary"
                      size="sm"
                      className="flex-1"
                      icon={<SkipForward size={14} color={colors.text} />}
                      accessibilityLabel={`Log ${med.name} as skipped`}
                      onPress={() => handleLog(med.id, med.eventId, med.name, 'skipped')}
                    />
                  </View>
                </Card>
              );
            })}
          </View>
        )}

        {/* Recent Intake History */}
        {logs.length > 0 ? (
          <View className="mt-6">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${historyOpen ? 'Collapse' : 'Expand'} recent intake history`}
              onPress={() => setHistoryOpen((p) => !p)}
              className="mb-3 flex-row items-center justify-between"
            >
              <View className="flex-row items-center gap-2">
                <History size={15} color={colors.textSecondary} />
                <Text
                  className="text-xs font-bold uppercase tracking-widest"
                  style={{ color: colors.textSecondary }}
                >
                  Recent Intake History ({logs.length})
                </Text>
              </View>
              {historyOpen ? (
                <ChevronUp size={18} color={colors.textSecondary} />
              ) : (
                <ChevronDown size={18} color={colors.textSecondary} />
              )}
            </Pressable>

            {historyOpen ? (
              <Card padded={false} className="overflow-hidden">
                {logs.slice(0, 12).map((log, idx) => {
                  const dt = parseISO(log.loggedAt);
                  const dateText = Number.isNaN(dt.getTime())
                    ? 'Logged'
                    : format(dt, 'MMM d · h:mm a');
                  return (
                    <View
                      key={log.id}
                      className="flex-row items-center justify-between px-4 py-3"
                      style={{
                        borderBottomWidth: idx === Math.min(logs.length, 12) - 1 ? 0 : 1,
                        borderBottomColor: colors.border,
                      }}
                    >
                      <View className="flex-1">
                        <Text
                          className="text-sm font-semibold"
                          style={{ color: colors.text }}
                          numberOfLines={1}
                        >
                          {medNameById.get(log.medicationId) ?? 'Medication Dose'}
                        </Text>
                        <Text
                          className="mt-0.5 text-xs"
                          style={{ color: colors.textSecondary, fontVariant: ['tabular-nums'] }}
                        >
                          {dateText}
                        </Text>
                      </View>
                      <StatusPill
                        label={log.status === 'taken' ? 'Taken' : 'Skipped'}
                        tone={log.status === 'taken' ? 'emerald' : 'neutral'}
                      />
                    </View>
                  );
                })}
              </Card>
            ) : null}
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
