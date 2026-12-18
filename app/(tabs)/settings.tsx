import React, { useMemo, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useColorScheme } from 'nativewind';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { format, parseISO } from 'date-fns';
import {
  AlertTriangle,
  Bell,
  Cake,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  CloudOff,
  Download,
  Globe,
  Palette,
  Pill,
  ShieldCheck,
  Tag,
  Upload,
  Users,
  X,
} from 'lucide-react-native';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { StatusPill } from '@/components/ui/StatusPill';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useToast } from '@/components/ui/ToastProvider';
import { settingsRepository } from '@/database/repositories/settings.repository';
import { notificationService } from '@/services/notification.service';
import { backupService } from '@/services/backup.service';
import { useAppTheme } from '@/constants/theme';
import { getDeviceTimezone } from '@/utils/date';
import { invalidateEventQueries } from '@/utils/invalidateEventQueries';
import { useAppStore } from '@/stores/appStore';
import type { ThemePreference } from '@/types/domain';

const CURRENCIES = ['PHP', 'USD', 'EUR', 'GBP', 'JPY', 'SGD', 'AUD'] as const;
const HORIZON_OPTIONS = [7, 14, 30] as const;
const BRIEFING_HOURS = [
  { hour: 7, label: '7:00 AM' },
  { hour: 8, label: '8:00 AM' },
  { hour: 9, label: '9:00 AM' },
] as const;

export default function SettingsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { setColorScheme } = useColorScheme();
  const { isDbReady, userId, themePreference, setThemePreference } = useAppStore();
  const { colors } = useAppTheme();
  const { showToast } = useToast();

  const [showNotifLogs, setShowNotifLogs] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [restoreJson, setRestoreJson] = useState('');
  const [restoring, setRestoring] = useState(false);

  const restoreValidation = useMemo(() => {
    if (!restoreJson.trim()) return null;
    return backupService.validateBackup(restoreJson);
  }, [restoreJson]);

  const { data: settings } = useQuery({
    queryKey: ['settings'],
    queryFn: () => settingsRepository.get(),
    enabled: isDbReady,
  });

  const { data: permStatus = 'unknown', refetch: refetchPerm } = useQuery({
    queryKey: ['notification-permission'],
    queryFn: () => notificationService.getPermissionStatus(),
  });

  const { data: recentLogs = [] } = useQuery({
    queryKey: ['notification-logs'],
    queryFn: () => notificationService.listRecentLogs(),
    enabled: isDbReady,
  });

  const patchSettings = async (
    patch: Parameters<typeof settingsRepository.update>[1],
    toastMsg?: string
  ) => {
    if (!settings) return;
    await settingsRepository.update(settings.id, patch);
    await queryClient.invalidateQueries({ queryKey: ['settings'] });
    if (toastMsg) {
      showToast({ message: toastMsg, tone: 'success' });
    }
  };

  const handleThemeChange = async (next: ThemePreference) => {
    setThemePreference(next);
    setColorScheme(next);
    await patchSettings({ themePreference: next });
  };

  const handleSyncTimezone = async () => {
    const tz = getDeviceTimezone();
    await patchSettings({ timezone: tz }, `Timezone synced to ${tz}`);
  };

  const handleSendTestNotification = async () => {
    try {
      const granted = await notificationService.requestPermissions();
      await refetchPerm();
      if (!granted) {
        showToast({ message: 'Enable notification permissions first', tone: 'warning' });
        return;
      }
      const triggerDate = new Date(Date.now() + 5000);
      const id = await notificationService.scheduleForOccurrence({
        userId,
        occurrenceId: null,
        reminderId: null,
        title: 'Shukuchi Reminder Test',
        body: 'Local offline notifications are working properly.',
        triggerDate,
      });
      if (!id) {
        showToast({ message: 'Local push alerts are only supported on mobile devices', tone: 'info' });
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ['notification-logs'] });
      showToast({ message: 'Test notification scheduled in 5 seconds', tone: 'info' });
    } catch {
      showToast({ message: 'Could not schedule test alert', tone: 'danger' });
    }
  };

  const handleExportBackup = async () => {
    setExporting(true);
    try {
      const payload = await backupService.exportJson();
      const json = JSON.stringify(payload, null, 2);
      const tableCounts = Object.values(payload.tables).reduce((s, arr) => s + arr.length, 0);
      const filename = `shukuchi-backup-${payload.exportedAt.slice(0, 10)}.json`;

      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = filename;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        URL.revokeObjectURL(url);
        showToast({
          message: `Downloaded ${filename} (${tableCounts} records)`,
          tone: 'success',
        });
      } else {
        await Share.share({
          title: `Shukuchi Backup (${payload.exportedAt.slice(0, 10)})`,
          message: json,
        });
        showToast({
          message: `Prepared backup (${tableCounts} local records)`,
          tone: 'success',
        });
      }
    } catch {
      showToast({ message: 'Backup export cancelled or failed', tone: 'warning' });
    } finally {
      setExporting(false);
    }
  };

  const handleRestoreBackup = async () => {
    if (!restoreValidation || !restoreValidation.ok || restoring) return;
    setRestoring(true);
    try {
      const result = await backupService.importJson(restoreValidation.payload);
      if (result.themePreference) {
        setThemePreference(result.themePreference);
        setColorScheme(result.themePreference);
      }
      await Promise.all([
        invalidateEventQueries(queryClient),
        queryClient.invalidateQueries({ queryKey: ['settings'] }),
        queryClient.invalidateQueries({ queryKey: ['categories'] }),
        queryClient.invalidateQueries({ queryKey: ['notification-logs'] }),
      ]);
      setRestoreJson('');
      setRestoreOpen(false);
      showToast({
        message: `Restored ${result.restoredRecords} records from backup`,
        tone: 'success',
      });
    } catch (err) {
      showToast({
        message: err instanceof Error ? err.message : 'Backup restore failed',
        tone: 'danger',
      });
    } finally {
      setRestoring(false);
    }
  };

  const moduleRows = [
    {
      label: 'Categories',
      caption: 'Custom labels, icons & colors',
      route: '/categories' as const,
      icon: <Tag size={17} color={colors.primary} />,
      tint: colors.primaryTint,
    },
    {
      label: 'Medications',
      caption: 'Schedules, dosage & refill tracking',
      route: '/medications' as const,
      icon: <Pill size={17} color={colors.emerald} />,
      tint: colors.emeraldTint,
    },
    {
      label: 'Meetings',
      caption: 'Appointments, calls & locations',
      route: '/meetings' as const,
      icon: <Users size={17} color={colors.indigo} />,
      tint: colors.indigoTint,
    },
    {
      label: 'Birthdays & Contacts',
      caption: 'Important dates & upcoming countdowns',
      route: '/birthdays' as const,
      icon: <Cake size={17} color={colors.rose} />,
      tint: colors.roseTint,
    },
  ];

  const activeCurrency = settings?.currency ?? 'PHP';
  const activeHorizon = settings?.notificationHorizonDays ?? 14;
  const activeBriefingHour = settings?.dailyBriefingHour ?? 8;

  return (
    <SafeAreaView
      className="flex-1"
      style={{ backgroundColor: colors.background }}
      edges={['top']}
    >
      <ScrollView
        className="flex-1 px-4 pt-3"
        contentContainerStyle={{ paddingBottom: 48 }}
      >
        <Text
          className="text-[11px] font-semibold uppercase tracking-widest"
          style={{ color: colors.primary }}
        >
          PREFERENCES &amp; CONTROL
        </Text>
        <Text
          className="mb-5 mt-0.5 text-2xl font-bold tracking-tight"
          style={{ color: colors.text }}
        >
          Settings
        </Text>

        {/* 1. Appearance */}
        <Card className="mb-4">
          <View className="flex-row items-center gap-3">
            <View
              className="h-9 w-9 items-center justify-center rounded-xl"
              style={{ backgroundColor: colors.primaryTint }}
            >
              <Palette size={18} color={colors.primary} />
            </View>
            <View className="flex-1">
              <Text className="text-sm font-bold" style={{ color: colors.text }}>
                Appearance
              </Text>
              <Text className="text-xs" style={{ color: colors.textSecondary }}>
                Shukuchi Abyssal (Dark) &amp; Glacier (Light) parity
              </Text>
            </View>
          </View>
          <SegmentedControl
            options={[
              { value: 'dark' as const, label: 'Dark' },
              { value: 'light' as const, label: 'Light' },
              { value: 'system' as const, label: 'System' },
            ]}
            value={themePreference}
            onChange={handleThemeChange}
            className="mt-3.5"
          />
        </Card>

        {/* 2. Regional & Schedule Defaults */}
        <Card className="mb-4">
          <View className="mb-3.5 flex-row items-center gap-3">
            <View
              className="h-9 w-9 items-center justify-center rounded-xl"
              style={{ backgroundColor: colors.amberTint }}
            >
              <Globe size={18} color={colors.amber} />
            </View>
            <View className="flex-1">
              <Text className="text-sm font-bold" style={{ color: colors.text }}>
                Regional &amp; Schedule
              </Text>
              <Text className="text-xs" style={{ color: colors.textSecondary }}>
                Currency, timezone, and daily briefing defaults
              </Text>
            </View>
          </View>

          {/* Currency Picker */}
          <Text
            className="mb-2 text-[11px] font-semibold uppercase tracking-widest"
            style={{ color: colors.textSecondary }}
          >
            Currency
          </Text>
          <View className="mb-4 flex-row flex-wrap gap-2">
            {CURRENCIES.map((code) => {
              const active = activeCurrency === code;
              return (
                <Pressable
                  key={code}
                  accessibilityRole="button"
                  accessibilityLabel={`Set currency to ${code}`}
                  accessibilityState={{ selected: active }}
                  onPress={() => patchSettings({ currency: code }, `Currency set to ${code}`)}
                  className="min-h-[38px] items-center justify-center rounded-full px-3.5 py-1.5 active:opacity-80"
                  style={{
                    backgroundColor: active ? colors.amber : colors.elevated,
                  }}
                >
                  <Text
                    className="text-xs font-bold"
                    style={{
                      color: active ? colors.amberTextOnFill : colors.text,
                      fontVariant: ['tabular-nums'],
                    }}
                  >
                    {code}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Timezone Row */}
          <View
            className="mb-4 flex-row items-center justify-between gap-2 pt-3"
            style={{ borderTopWidth: 1, borderTopColor: colors.border }}
          >
            <View className="flex-1">
              <Text
                className="text-[11px] font-semibold uppercase tracking-widest"
                style={{ color: colors.textSecondary }}
              >
                Timezone
              </Text>
              <Text className="mt-0.5 text-sm font-semibold" style={{ color: colors.text }}>
                {settings?.timezone ?? getDeviceTimezone()}
              </Text>
            </View>
            <Button
              label="Sync Device"
              variant="secondary"
              size="sm"
              onPress={handleSyncTimezone}
            />
          </View>

          {/* Daily Briefing Time */}
          <View className="mb-4 pt-3" style={{ borderTopWidth: 1, borderTopColor: colors.border }}>
            <Text
              className="mb-2 text-[11px] font-semibold uppercase tracking-widest"
              style={{ color: colors.textSecondary }}
            >
              Daily Briefing Time
            </Text>
            <View className="flex-row gap-2">
              {BRIEFING_HOURS.map((b) => {
                const active = activeBriefingHour === b.hour;
                return (
                  <Pressable
                    key={b.hour}
                    accessibilityRole="button"
                    accessibilityLabel={`Daily briefing at ${b.label}`}
                    accessibilityState={{ selected: active }}
                    onPress={() =>
                      patchSettings(
                        { dailyBriefingHour: b.hour, dailyBriefingMinute: 0 },
                        `Daily briefing set to ${b.label}`
                      )
                    }
                    className="min-h-[38px] flex-1 items-center justify-center rounded-xl py-2 active:opacity-80"
                    style={{
                      backgroundColor: active ? colors.primary : colors.elevated,
                    }}
                  >
                    <Text
                      className="text-xs font-semibold"
                      style={{
                        color: active ? colors.primaryTextOnFill : colors.text,
                        fontVariant: ['tabular-nums'],
                      }}
                    >
                      {b.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Notification Horizon */}
          <View className="pt-3" style={{ borderTopWidth: 1, borderTopColor: colors.border }}>
            <Text
              className="mb-2 text-[11px] font-semibold uppercase tracking-widest"
              style={{ color: colors.textSecondary }}
            >
              Reminder Scheduling Window
            </Text>
            <View className="flex-row gap-2">
              {HORIZON_OPTIONS.map((days) => {
                const active = activeHorizon === days;
                return (
                  <Pressable
                    key={days}
                    accessibilityRole="button"
                    accessibilityLabel={`Schedule reminders ${days} days ahead`}
                    accessibilityState={{ selected: active }}
                    onPress={() =>
                      patchSettings(
                        { notificationHorizonDays: days },
                        `Scheduling horizon set to ${days} days`
                      )
                    }
                    className="min-h-[38px] flex-1 items-center justify-center rounded-xl py-2 active:opacity-80"
                    style={{
                      backgroundColor: active ? colors.primary : colors.elevated,
                    }}
                  >
                    <Text
                      className="text-xs font-semibold"
                      style={{
                        color: active ? colors.primaryTextOnFill : colors.text,
                        fontVariant: ['tabular-nums'],
                      }}
                    >
                      {days} days
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </Card>

        {/* 3. Workspace Modules */}
        <Text
          className="mb-2.5 text-xs font-bold uppercase tracking-widest"
          style={{ color: colors.textSecondary }}
        >
          Workspace Modules
        </Text>
        <Card padded={false} className="mb-4 overflow-hidden">
          {moduleRows.map((row, idx) => (
            <Pressable
              key={row.label}
              accessibilityRole="button"
              accessibilityLabel={`Open ${row.label}`}
              onPress={() => router.push(row.route)}
              className="min-h-[58px] flex-row items-center justify-between px-4 py-3 active:opacity-80"
              style={{
                borderBottomWidth: idx === moduleRows.length - 1 ? 0 : 1,
                borderBottomColor: colors.border,
              }}
            >
              <View className="flex-1 flex-row items-center gap-3">
                <View
                  className="h-9 w-9 items-center justify-center rounded-xl"
                  style={{ backgroundColor: row.tint }}
                >
                  {row.icon}
                </View>
                <View className="flex-1">
                  <Text className="text-sm font-semibold" style={{ color: colors.text }}>
                    {row.label}
                  </Text>
                  <Text className="text-xs" style={{ color: colors.textSecondary }}>
                    {row.caption}
                  </Text>
                </View>
              </View>
              <ChevronRight size={17} color={colors.textMuted} />
            </Pressable>
          ))}
        </Card>

        {/* 4. Notifications & Device Reliability */}
        <Card className="mb-4">
          <View className="flex-row items-center justify-between gap-2">
            <View className="flex-1 flex-row items-center gap-3">
              <View
                className="h-9 w-9 items-center justify-center rounded-xl"
                style={{ backgroundColor: colors.skyTint }}
              >
                <Bell size={18} color={colors.sky} />
              </View>
              <View className="flex-1">
                <Text className="text-sm font-bold" style={{ color: colors.text }}>
                  Notifications
                </Text>
                <Text className="text-xs" style={{ color: colors.textSecondary }}>
                  Offline local push &amp; exact alarms
                </Text>
              </View>
            </View>
            <StatusPill
              label={permStatus === 'granted' ? 'Granted' : permStatus}
              tone={permStatus === 'granted' ? 'emerald' : 'amber'}
            />
          </View>

          <Text className="mt-3 text-xs leading-4" style={{ color: colors.textSecondary }}>
            For reliable delivery on Android 12+, allow Alarms &amp; Reminders and set battery usage
            to Unrestricted in your system app settings.
          </Text>

          <View className="mt-3.5 flex-row gap-2.5">
            <Button
              label="Request Permission"
              variant="secondary"
              size="sm"
              className="flex-1"
              onPress={async () => {
                await notificationService.requestPermissions();
                await refetchPerm();
                showToast({ message: 'Checked notification permissions', tone: 'info' });
              }}
            />
            <Button
              label="Test Alert"
              variant="primary"
              size="sm"
              className="flex-1"
              onPress={handleSendTestNotification}
            />
          </View>

          {recentLogs.length > 0 ? (
            <View className="mt-3.5 pt-3" style={{ borderTopWidth: 1, borderTopColor: colors.border }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${showNotifLogs ? 'Hide' : 'Show'} notification history`}
                onPress={() => setShowNotifLogs((p) => !p)}
                className="flex-row items-center justify-between py-1"
              >
                <Text className="text-xs font-semibold" style={{ color: colors.textSecondary }}>
                  Tracked Notification Logs ({recentLogs.length})
                </Text>
                {showNotifLogs ? (
                  <ChevronUp size={16} color={colors.textSecondary} />
                ) : (
                  <ChevronDown size={16} color={colors.textSecondary} />
                )}
              </Pressable>
              {showNotifLogs ? (
                <View className="mt-2 gap-1.5">
                  {recentLogs.slice(0, 8).map((log) => {
                    const dt = parseISO(log.scheduledFor);
                    return (
                      <View
                        key={log.id}
                        className="flex-row items-center justify-between rounded-xl px-3 py-2"
                        style={{ backgroundColor: colors.elevated }}
                      >
                        <Text
                          className="text-xs"
                          style={{ color: colors.text, fontVariant: ['tabular-nums'] }}
                        >
                          {Number.isNaN(dt.getTime())
                            ? 'Scheduled'
                            : format(dt, 'MMM d · h:mm a')}
                        </Text>
                        <StatusPill
                          label={log.status}
                          tone={log.status === 'scheduled' ? 'primary' : 'neutral'}
                        />
                      </View>
                    );
                  })}
                </View>
              ) : null}
            </View>
          ) : null}
        </Card>

        {/* 5. Data & Offline Backup */}
        <Card className="mb-4">
          <View className="flex-row items-center justify-between gap-2">
            <View className="flex-1 flex-row items-center gap-3">
              <View
                className="h-9 w-9 items-center justify-center rounded-xl"
                style={{ backgroundColor: colors.emeraldTint }}
              >
                <ShieldCheck size={18} color={colors.emerald} />
              </View>
              <View className="flex-1">
                <Text className="text-sm font-bold" style={{ color: colors.text }}>
                  Data &amp; Local Backup
                </Text>
                <Text className="text-xs" style={{ color: colors.textSecondary }}>
                  100% offline-first SQLite stored on this device
                </Text>
              </View>
            </View>
            <StatusPill label="Offline" tone="emerald" />
          </View>

          <View className="mt-3.5 gap-2.5">
            <Button
              label={exporting ? 'Exporting...' : 'Export JSON Backup'}
              variant="primary"
              loading={exporting}
              icon={<Download size={16} color={colors.primaryTextOnFill} />}
              onPress={handleExportBackup}
            />
            <Button
              label="Restore from JSON Backup"
              variant="secondary"
              icon={<Upload size={16} color={colors.text} />}
              onPress={() => setRestoreOpen(true)}
            />
          </View>

          <View
            className="mt-3.5 flex-row items-center justify-between pt-3"
            style={{ borderTopWidth: 1, borderTopColor: colors.border }}
          >
            <View className="flex-row items-center gap-2">
              <CloudOff size={15} color={colors.textMuted} />
              <Text className="text-xs font-medium" style={{ color: colors.textSecondary }}>
                Encrypted Cloud Sync
              </Text>
            </View>
            <StatusPill label="Coming in v2" tone="neutral" />
          </View>
        </Card>

        {/* App Footer */}
        <View className="mt-4 items-center py-4">
          <Image
            source={require('../../weaver_shukuchi.png')}
            style={{ width: 32, height: 32, borderRadius: 8, marginBottom: 8 }}
            accessibilityLabel="Shukuchi app logo"
          />
          <Text className="text-xs font-semibold" style={{ color: colors.textSecondary }}>
            {Constants.expoConfig?.name ?? 'Shukuchi'} v{Constants.expoConfig?.version ?? '1.0.0'}
          </Text>
          <Text className="mt-1 text-[11px]" style={{ color: colors.textMuted }}>
            Zenabus.dev
          </Text>
        </View>
      </ScrollView>

      {/* Restore JSON Backup Modal */}
      <Modal
        visible={restoreOpen}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!restoring) setRestoreOpen(false);
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          className="flex-1 justify-end bg-black/60"
        >
          <Pressable
            accessible={false}
            className="flex-1"
            onPress={() => {
              if (!restoring) setRestoreOpen(false);
            }}
          />
          <View
            className="rounded-t-3xl px-5 pb-8 pt-4"
            style={{
              backgroundColor: colors.surface,
              borderTopWidth: 1,
              borderColor: colors.border,
            }}
          >
            <View
              className="mb-3 h-1 w-10 self-center rounded-full"
              style={{ backgroundColor: colors.border }}
            />

            <View className="flex-row items-center justify-between">
              <View className="flex-1">
                <Text
                  className="text-[11px] font-semibold uppercase tracking-widest"
                  style={{ color: colors.primary }}
                >
                  OFFLINE BACKUP RESTORE
                </Text>
                <Text className="mt-0.5 text-lg font-bold" style={{ color: colors.text }}>
                  Restore JSON Backup
                </Text>
              </View>
              <IconButton
                icon={<X size={18} color={colors.text} />}
                accessibilityLabel="Close restore modal"
                tooltip="Close"
                onPress={() => {
                  if (!restoring) setRestoreOpen(false);
                }}
              />
            </View>

            <Text className="mt-2 text-xs leading-4" style={{ color: colors.textSecondary }}>
              Paste a previously exported Shukuchi JSON backup below. Restoring replaces all current
              local data atomically; if validation fails, your current data stays untouched.
            </Text>

            <TextInput
              value={restoreJson}
              onChangeText={setRestoreJson}
              placeholder='Paste {"schemaVersion": 1, "tables": { ... }}'
              placeholderTextColor={colors.textMuted}
              multiline
              textAlignVertical="top"
              autoCapitalize="none"
              autoCorrect={false}
              accessibilityLabel="JSON backup payload input"
              className="mt-3 h-36 rounded-2xl p-3 text-xs"
              style={{
                backgroundColor: colors.elevated,
                color: colors.text,
                borderWidth: 1,
                borderColor:
                  restoreValidation == null
                    ? colors.border
                    : restoreValidation.ok
                      ? colors.emerald
                      : colors.danger,
              }}
            />

            {restoreValidation ? (
              <View
                className="mt-3 flex-row items-start gap-2.5 rounded-xl p-3"
                style={{
                  backgroundColor: restoreValidation.ok ? colors.emeraldTint : colors.dangerTint,
                }}
              >
                {restoreValidation.ok ? (
                  <CheckCircle2 size={16} color={colors.emerald} />
                ) : (
                  <AlertTriangle size={16} color={colors.danger} />
                )}
                <View className="flex-1">
                  {restoreValidation.ok ? (
                    <>
                      <Text className="text-xs font-bold" style={{ color: colors.emerald }}>
                        Valid Shukuchi v1 Backup · {restoreValidation.totalRecords} records
                      </Text>
                      <Text
                        className="mt-0.5 text-[11px]"
                        style={{ color: colors.textSecondary, fontVariant: ['tabular-nums'] }}
                      >
                        Events: {restoreValidation.counts.events} · Meds:{' '}
                        {restoreValidation.counts.medications} · Payments:{' '}
                        {restoreValidation.counts.payments} · Contacts:{' '}
                        {restoreValidation.counts.contacts}
                      </Text>
                    </>
                  ) : (
                    <Text className="text-xs font-medium" style={{ color: colors.danger }}>
                      {restoreValidation.error}
                    </Text>
                  )}
                </View>
              </View>
            ) : null}

            <View className="mt-4 flex-row gap-2.5">
              <Button
                label="Cancel"
                variant="secondary"
                className="flex-1"
                disabled={restoring}
                onPress={() => setRestoreOpen(false)}
              />
              <Button
                label={restoring ? 'Restoring...' : 'Restore Backup'}
                variant="amber"
                className="flex-1"
                loading={restoring}
                disabled={!restoreValidation?.ok}
                onPress={handleRestoreBackup}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}
