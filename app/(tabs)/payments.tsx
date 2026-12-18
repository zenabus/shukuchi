import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { addDays, format, isSameMonth, parseISO } from 'date-fns';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Plus,
  Receipt,
  Repeat,
  Wallet,
} from 'lucide-react-native';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusPill } from '@/components/ui/StatusPill';
import { EmptyState } from '@/components/ui/EmptyState';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { SkeletonCard } from '@/components/ui/SkeletonCard';
import { useToast } from '@/components/ui/ToastProvider';
import { PaymentOverviewChart } from '@/components/payments/PaymentOverviewChart';
import { modulesRepository } from '@/database/repositories/modules.repository';
import { settingsRepository } from '@/database/repositories/settings.repository';
import { calendarService } from '@/services/calendar.service';
import { useAppTheme } from '@/constants/theme';
import { formatCurrency } from '@/utils/format';
import { formatRelativeDate, toLocalDateString } from '@/utils/date';
import { invalidateEventQueries } from '@/utils/invalidateEventQueries';
import { useAppStore } from '@/stores/appStore';

type PaymentTab = 'bills' | 'history';

export default function PaymentsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const userId = useAppStore((s) => s.userId);
  const isDbReady = useAppStore((s) => s.isDbReady);
  const { colors } = useAppTheme();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<PaymentTab>('bills');
  const now = useMemo(() => new Date(), []);

  const { data: appSettings } = useQuery({
    queryKey: ['settings'],
    queryFn: () => settingsRepository.get(),
    enabled: isDbReady,
  });

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['payments'],
    queryFn: () => modulesRepository.listPayments(),
    enabled: isDbReady,
  });

  const { data: logs = [] } = useQuery({
    queryKey: ['payment-logs'],
    queryFn: () => modulesRepository.listPaymentLogs(),
    enabled: isDbReady,
  });

  const { data: overdueAll = [] } = useQuery({
    queryKey: ['overdue-occurrences'],
    queryFn: () => calendarService.getOverdueOccurrences(),
    enabled: isDbReady,
  });

  const todayStr = toLocalDateString(now);
  const windowEndStr = toLocalDateString(addDays(now, 31));

  const { data: upcomingPaymentOccurrences = [] } = useQuery({
    queryKey: ['tasks-upcoming', 'payment', todayStr],
    queryFn: async () => {
      const all = await calendarService.getOccurrencesForDateRange(todayStr, windowEndStr, [
        'payment',
      ]);
      return all.filter((o) => o.status === 'pending');
    },
    enabled: isDbReady,
  });

  const currency = appSettings?.currency ?? 'PHP';

  const paymentById = useMemo(() => {
    const map = new Map<string, (typeof items)[number]>();
    for (const p of items) map.set(p.id, p);
    return map;
  }, [items]);

  const paidThisMonthByPaymentId = useMemo(() => {
    const map = new Map<string, (typeof logs)[number]>();
    for (const log of logs) {
      if (log.status !== 'paid') continue;
      const dt = parseISO(log.paidAt);
      if (!Number.isNaN(dt.getTime()) && isSameMonth(dt, now) && !map.has(log.paymentId)) {
        map.set(log.paymentId, log);
      }
    }
    return map;
  }, [logs, now]);

  const overduePaymentByEventId = useMemo(() => {
    const map = new Map<string, (typeof overdueAll)[number]>();
    for (const occ of overdueAll) {
      if (occ.eventType === 'payment' && !map.has(occ.eventId)) {
        map.set(occ.eventId, occ);
      }
    }
    return map;
  }, [overdueAll]);

  const nextOccByEventId = useMemo(() => {
    const map = new Map<string, (typeof upcomingPaymentOccurrences)[number]>();
    for (const occ of upcomingPaymentOccurrences) {
      if (!map.has(occ.eventId)) map.set(occ.eventId, occ);
    }
    return map;
  }, [upcomingPaymentOccurrences]);

  const paidThisMonthTotal = useMemo(
    () =>
      logs
        .filter((l) => {
          if (l.status !== 'paid') return false;
          const dt = parseISO(l.paidAt);
          return !Number.isNaN(dt.getTime()) && isSameMonth(dt, now);
        })
        .reduce((sum, l) => sum + l.amountPaid, 0),
    [logs, now]
  );

  const { upcomingTotal, overdueTotal } = useMemo(() => {
    let upcoming = 0;
    let overdue = 0;
    for (const p of items) {
      if (paidThisMonthByPaymentId.has(p.id)) continue;
      if (overduePaymentByEventId.has(p.eventId)) {
        overdue += p.amount;
      } else {
        upcoming += p.amount;
      }
    }
    return { upcomingTotal: upcoming, overdueTotal: overdue };
  }, [items, overduePaymentByEventId, paidThisMonthByPaymentId]);

  const topBills = useMemo(
    () =>
      [...items]
        .sort((a, b) => b.amount - a.amount)
        .map((p) => ({
          id: p.id,
          label: p.payee,
          amount: p.amount,
          paid: paidThisMonthByPaymentId.has(p.id),
        })),
    [items, paidThisMonthByPaymentId]
  );

  const handleMarkPaid = async (
    paymentId: string,
    eventId: string,
    payee: string,
    amount: number,
    payCurrency: string
  ) => {
    const matchingOcc =
      overduePaymentByEventId.get(eventId) ?? nextOccByEventId.get(eventId) ?? null;

    await modulesRepository.logPayment({
      userId,
      paymentId,
      occurrenceId: matchingOcc?.occurrenceId ?? null,
      amountPaid: amount,
      status: 'paid',
    });

    if (matchingOcc) {
      await calendarService.completeOccurrence(matchingOcc.occurrenceId);
    }

    await invalidateEventQueries(queryClient);
    showToast({
      message: `Marked ${payee} (${formatCurrency(amount, payCurrency)}) paid`,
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
              style={{ color: colors.amber }}
            >
              {format(now, 'MMMM yyyy').toUpperCase()} · BILLS &amp; SUBSCRIPTIONS
            </Text>
            <Text
              className="mt-0.5 text-2xl font-bold tracking-tight"
              style={{ color: colors.text }}
            >
              Payments
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add new payment or subscription"
            onPress={() =>
              router.push({ pathname: '/events/create', params: { eventType: 'payment' } })
            }
            className="min-h-[40px] flex-row items-center gap-1.5 rounded-xl px-3.5 py-2 active:opacity-80"
            style={{ backgroundColor: colors.amber }}
          >
            <Plus size={15} color={colors.amberTextOnFill} />
            <Text className="text-xs font-semibold" style={{ color: colors.amberTextOnFill }}>
              Add
            </Text>
          </Pressable>
        </View>

        {/* Financial Summary KPI Row */}
        <View className="mt-4 flex-row gap-3">
          <Card className="flex-1">
            <Text
              className="text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: colors.textSecondary }}
            >
              Due Remaining
            </Text>
            <Text
              className="mt-1.5 text-xl font-bold"
              style={{ color: colors.amber, fontVariant: ['tabular-nums'] }}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {formatCurrency(upcomingTotal + overdueTotal, currency)}
            </Text>
          </Card>

          <Card className="flex-1">
            <Text
              className="text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: colors.textSecondary }}
            >
              Paid This Month
            </Text>
            <Text
              className="mt-1.5 text-xl font-bold"
              style={{ color: colors.emerald, fontVariant: ['tabular-nums'] }}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {formatCurrency(paidThisMonthTotal, currency)}
            </Text>
          </Card>
        </View>

        {/* SVG Spending Overview Chart */}
        {items.length > 0 || paidThisMonthTotal > 0 ? (
          <View className="mt-3.5">
            <PaymentOverviewChart
              paidTotal={paidThisMonthTotal}
              upcomingTotal={upcomingTotal}
              overdueTotal={overdueTotal}
              currency={currency}
              topBills={topBills}
            />
          </View>
        ) : null}

        {/* Bills vs History Switcher */}
        <SegmentedControl
          options={[
            { value: 'bills' as const, label: 'Bills', badge: items.length },
            { value: 'history' as const, label: 'History', badge: logs.length },
          ]}
          value={activeTab}
          onChange={setActiveTab}
          className="mt-4"
        />

        {/* Tab Content */}
        <View className="mt-4">
          {!isDbReady || isLoading ? (
            <View className="gap-3">
              <SkeletonCard />
              <SkeletonCard />
            </View>
          ) : activeTab === 'bills' ? (
            items.length === 0 ? (
              <EmptyState
                icon={<Wallet size={22} color={colors.amber} />}
                title="No bills or subscriptions yet"
                description="Track recurring bills, rent, loans, or monthly subscriptions with payment reminders."
                action={
                  <Button
                    label="Add Payment"
                    variant="amber"
                    onPress={() =>
                      router.push({ pathname: '/events/create', params: { eventType: 'payment' } })
                    }
                  />
                }
              />
            ) : (
              <View className="gap-3">
                {items.map((p) => {
                  const paidLog = paidThisMonthByPaymentId.get(p.id);
                  const overdueOcc = overduePaymentByEventId.get(p.eventId);
                  const nextOcc = nextOccByEventId.get(p.eventId);
                  const isPaidThisMonth = Boolean(paidLog);
                  const isOverdue = !isPaidThisMonth && Boolean(overdueOcc);

                  const initials = p.payee
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((w) => w[0]?.toUpperCase() ?? '')
                    .join('');

                  return (
                    <Card
                      key={p.id}
                      accentColor={
                        isPaidThisMonth
                          ? colors.emerald
                          : isOverdue
                            ? colors.danger
                            : colors.amber
                      }
                      onPress={() => router.push(`/events/${p.eventId}`)}
                      accessibilityLabel={`${p.payee}, ${formatCurrency(p.amount, p.currency)}, ${
                        isPaidThisMonth ? 'paid' : isOverdue ? 'overdue' : 'upcoming'
                      }`}
                    >
                      <View className="flex-row items-center gap-3">
                        <View
                          className="h-11 w-11 items-center justify-center rounded-xl"
                          style={{
                            backgroundColor: isPaidThisMonth
                              ? colors.emeraldTint
                              : isOverdue
                                ? colors.dangerTint
                                : colors.amberTint,
                          }}
                        >
                          <Text
                            className="text-sm font-bold"
                            style={{
                              color: isPaidThisMonth
                                ? colors.emerald
                                : isOverdue
                                  ? colors.danger
                                  : colors.amber,
                            }}
                          >
                            {initials || '₱'}
                          </Text>
                        </View>

                        <View className="flex-1">
                          <View className="flex-row items-center justify-between gap-2">
                            <Text
                              className="flex-1 text-base font-semibold"
                              style={{ color: colors.text }}
                              numberOfLines={1}
                            >
                              {p.payee}
                            </Text>
                            <Text
                              className="text-base font-bold"
                              style={{
                                color: isPaidThisMonth ? colors.emerald : colors.amber,
                                fontVariant: ['tabular-nums'],
                              }}
                            >
                              {formatCurrency(p.amount, p.currency)}
                            </Text>
                          </View>

                          <View className="mt-1.5 flex-row flex-wrap items-center gap-1.5">
                            {isPaidThisMonth && paidLog ? (
                              <StatusPill
                                label={`Paid · ${format(parseISO(paidLog.paidAt), 'MMM d')}`}
                                tone="emerald"
                                icon={<CheckCircle2 size={11} color={colors.emerald} />}
                              />
                            ) : isOverdue && overdueOcc ? (
                              <StatusPill
                                label={formatRelativeDate(overdueOcc.occurrenceDate)}
                                tone="danger"
                                icon={<AlertCircle size={11} color={colors.danger} />}
                              />
                            ) : nextOcc ? (
                              <StatusPill
                                label={`Due ${formatRelativeDate(nextOcc.occurrenceDate).toLowerCase()}`}
                                tone="amber"
                                icon={<Clock size={11} color={colors.amber} />}
                              />
                            ) : (
                              <StatusPill label="Upcoming" tone="amber" />
                            )}

                            {p.isAutoPay ? (
                              <StatusPill
                                label="Auto-Pay"
                                tone="primary"
                                icon={<Repeat size={10} color={colors.primary} />}
                              />
                            ) : null}
                          </View>
                        </View>
                      </View>

                      <View className="mt-3.5">
                        {isPaidThisMonth ? (
                          <Button
                            label="Log Extra Payment"
                            variant="secondary"
                            size="sm"
                            accessibilityLabel={`Log an extra payment for ${p.payee}`}
                            onPress={() =>
                              handleMarkPaid(p.id, p.eventId, p.payee, p.amount, p.currency)
                            }
                          />
                        ) : (
                          <Button
                            label="Mark Paid"
                            variant={isOverdue ? 'danger' : 'amber'}
                            size="sm"
                            icon={
                              <Check
                                size={14}
                                color={isOverdue ? colors.dangerTextOnFill : colors.amberTextOnFill}
                              />
                            }
                            accessibilityLabel={`Mark ${p.payee} ${formatCurrency(p.amount, p.currency)} as paid`}
                            onPress={() =>
                              handleMarkPaid(p.id, p.eventId, p.payee, p.amount, p.currency)
                            }
                          />
                        )}
                      </View>
                    </Card>
                  );
                })}
              </View>
            )
          ) : logs.length === 0 ? (
            <EmptyState
              icon={<Receipt size={22} color={colors.textMuted} />}
              title="No payment history yet"
              description="Once you mark a bill or subscription paid, its receipt entry will be preserved here."
            />
          ) : (
            <View className="gap-2.5">
              {logs.map((log) => {
                const parent = paymentById.get(log.paymentId);
                const paidDate = parseISO(log.paidAt);
                const formattedPaidDate = Number.isNaN(paidDate.getTime())
                  ? 'Logged'
                  : format(paidDate, 'MMM d, yyyy · h:mm a');
                return (
                  <Card key={log.id} accentColor={colors.emerald}>
                    <View className="flex-row items-center justify-between gap-2">
                      <View className="flex-1">
                        <Text
                          className="text-sm font-semibold"
                          style={{ color: colors.text }}
                          numberOfLines={1}
                        >
                          {parent?.payee ?? 'Recorded Payment'}
                        </Text>
                        <Text
                          className="mt-0.5 text-xs"
                          style={{ color: colors.textSecondary, fontVariant: ['tabular-nums'] }}
                        >
                          {formattedPaidDate}
                        </Text>
                      </View>
                      <View className="items-end gap-1">
                        <Text
                          className="text-sm font-bold"
                          style={{ color: colors.emerald, fontVariant: ['tabular-nums'] }}
                        >
                          {formatCurrency(log.amountPaid, parent?.currency ?? currency)}
                        </Text>
                        <StatusPill
                          label={log.status.charAt(0).toUpperCase() + log.status.slice(1)}
                          tone={log.status === 'paid' ? 'emerald' : 'neutral'}
                        />
                      </View>
                    </View>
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
