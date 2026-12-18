import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useForm, Controller, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { addHours, format, parseISO } from 'date-fns';
import { Bell, Calendar, Clock, MapPin, Repeat, Sparkles } from 'lucide-react-native';
import { FormField } from '@/components/forms/FormField';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SkeletonCard } from '@/components/ui/SkeletonCard';
import { LucideIconByName } from '@/components/ui/EventTypeIcon';
import { useToast } from '@/components/ui/ToastProvider';
import { EVENT_TYPES, EVENT_TYPE_META, type EventType } from '@/constants/eventTypes';
import { useAppTheme } from '@/constants/theme';
import { eventsRepository } from '@/database/repositories/events.repository';
import { categoriesRepository } from '@/database/repositories/categories.repository';
import { settingsRepository } from '@/database/repositories/settings.repository';
import { parseNaturalInput } from '@/services/nlp.service';
import { useAppStore } from '@/stores/appStore';
import { invalidateEventQueries } from '@/utils/invalidateEventQueries';
import { parseLocalDateString, toLocalDateString } from '@/utils/date';
import type { PriorityLevel, RecurrenceFrequency } from '@/types/domain';

const schema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  location: z.string().optional(),
  eventType: z.enum(EVENT_TYPES),
});

type FormValues = z.infer<typeof schema>;
type ExistingEventDetails = NonNullable<Awaited<ReturnType<typeof eventsRepository.getById>>>;

const RECURRENCE_OPTIONS: readonly { value: RecurrenceFrequency; label: string }[] = [
  { value: 'once', label: 'Once' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
];

const WEEKDAY_CHIPS = [
  { day: 0, short: 'S', full: 'Sunday' },
  { day: 1, short: 'M', full: 'Monday' },
  { day: 2, short: 'T', full: 'Tuesday' },
  { day: 3, short: 'W', full: 'Wednesday' },
  { day: 4, short: 'T', full: 'Thursday' },
  { day: 5, short: 'F', full: 'Friday' },
  { day: 6, short: 'S', full: 'Saturday' },
] as const;

const REMINDER_OFFSETS = [
  { minutes: 0, label: 'At time' },
  { minutes: 15, label: '15m before' },
  { minutes: 60, label: '1h before' },
  { minutes: 1440, label: '1d before' },
] as const;

const PRIORITIES: readonly { value: PriorityLevel; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

interface EventFormParams {
  editId?: string;
  eventType?: string;
  date?: string;
  title?: string;
  frequency?: string;
  dayOfMonth?: string;
}

export default function CreateEventScreen() {
  const isDbReady = useAppStore((s) => s.isDbReady);
  const { colors } = useAppTheme();
  const params = useLocalSearchParams<{
    editId?: string;
    eventType?: string;
    date?: string;
    title?: string;
    frequency?: string;
    dayOfMonth?: string;
  }>();

  const isEditing = Boolean(params.editId);

  const { data: appSettings } = useQuery({
    queryKey: ['settings'],
    queryFn: () => settingsRepository.get(),
    enabled: isDbReady,
  });

  const { data: allCategories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesRepository.listAll(),
    enabled: isDbReady,
  });

  const { data: existingData, isLoading: loadingEdit } = useQuery({
    queryKey: ['event', params.editId],
    queryFn: () => eventsRepository.getById(params.editId!),
    enabled: isDbReady && Boolean(params.editId),
  });

  if (isEditing && loadingEdit) {
    return (
      <SafeAreaView
        className="flex-1"
        style={{ backgroundColor: colors.background }}
        edges={['top', 'bottom']}
      >
        <ScreenHeader title="Edit Event" />
        <View className="gap-3 p-4">
          <SkeletonCard />
          <SkeletonCard />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <EventFormContent
      key={existingData ? `edit-${existingData.event.id}` : 'create-new'}
      params={params}
      existingData={existingData ?? null}
      defaultCurrency={appSettings?.currency ?? 'PHP'}
      customCategories={allCategories.filter((c) => !c.isSystem)}
    />
  );
}

interface CustomCategoryItem {
  id: string;
  name: string;
  color: string;
  icon: string;
}

function EventFormContent({
  params,
  existingData,
  defaultCurrency,
  customCategories,
}: {
  params: EventFormParams;
  existingData: ExistingEventDetails | null;
  defaultCurrency: string;
  customCategories: CustomCategoryItem[];
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const userId = useAppStore((s) => s.userId);
  const { colors, getEventTypeStyle } = useAppTheme();
  const { showToast } = useToast();

  const isEditing = Boolean(existingData);

  const initialType: EventType = existingData
    ? ((existingData.event.eventType as EventType) ?? 'personal')
    : EVENT_TYPES.includes(params.eventType as EventType)
      ? (params.eventType as EventType)
      : 'personal';

  const [nlpInput, setNlpInput] = useState('');

  const [startDate, setStartDate] = useState<Date>(() => {
    if (existingData) {
      const parsed = parseISO(existingData.event.startAt);
      if (!Number.isNaN(parsed.getTime())) return parsed;
    }
    if (params.date) {
      const base = parseLocalDateString(params.date);
      base.setHours(9, 0, 0, 0);
      return base;
    }
    const now = new Date();
    if (params.dayOfMonth) {
      const d = Number(params.dayOfMonth);
      if (d >= 1 && d <= 31) now.setDate(d);
    }
    return now;
  });

  const [hasEndTime, setHasEndTime] = useState<boolean>(() =>
    Boolean(existingData?.event.endAt && !existingData.event.isAllDay)
  );

  const [endDate, setEndDate] = useState<Date>(() => {
    if (existingData?.event.endAt) {
      const parsed = parseISO(existingData.event.endAt);
      if (!Number.isNaN(parsed.getTime())) return parsed;
    }
    return addHours(startDate, 1);
  });

  const [allDay, setAllDay] = useState<boolean>(() =>
    existingData ? existingData.event.isAllDay : initialType === 'birthday'
  );

  const [pickerTarget, setPickerTarget] = useState<'startDate' | 'startTime' | 'endTime' | null>(
    null
  );

  const [priority, setPriority] = useState<PriorityLevel>(
    () => (existingData?.event.priority as PriorityLevel) ?? 'medium'
  );

  const [frequency, setFrequency] = useState<RecurrenceFrequency>(() => {
    if (existingData?.recurrenceRule) {
      return existingData.recurrenceRule.frequency as RecurrenceFrequency;
    }
    const valid: RecurrenceFrequency[] = ['once', 'daily', 'weekly', 'monthly', 'yearly'];
    if (params.frequency && valid.includes(params.frequency as RecurrenceFrequency)) {
      return params.frequency as RecurrenceFrequency;
    }
    if (initialType === 'birthday') return 'yearly';
    if (initialType === 'medicine') return 'daily';
    return 'once';
  });

  const [selectedWeekdays, setSelectedWeekdays] = useState<number[]>(() => {
    if (existingData?.recurrenceRule?.daysOfWeek) {
      try {
        const parsedDays = JSON.parse(existingData.recurrenceRule.daysOfWeek) as number[];
        if (Array.isArray(parsedDays) && parsedDays.length > 0) return parsedDays;
      } catch {
        // fallback to start day
      }
    }
    return [startDate.getDay()];
  });

  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
    () => existingData?.event.categoryId ?? null
  );

  const [reminderOffsets, setReminderOffsets] = useState<number[]>(() =>
    existingData && existingData.reminders.length > 0
      ? existingData.reminders.map((r) => r.offsetMinutes)
      : [15]
  );

  // Dynamic module fields initialized from existingData when editing
  const [medDosage, setMedDosage] = useState(() => existingData?.medication?.dosage ?? '');
  const [medInstructions, setMedInstructions] = useState(
    () => existingData?.medication?.instructions ?? ''
  );
  const [medRemaining, setMedRemaining] = useState(() =>
    existingData?.medication?.remainingQuantity != null
      ? String(existingData.medication.remainingQuantity)
      : ''
  );
  const [medRefillThreshold, setMedRefillThreshold] = useState(() =>
    existingData?.medication?.refillThreshold != null
      ? String(existingData.medication.refillThreshold)
      : ''
  );

  const [payPayee, setPayPayee] = useState(() => existingData?.payment?.payee ?? '');
  const [payAmount, setPayAmount] = useState(() =>
    existingData?.payment ? String(existingData.payment.amount) : ''
  );
  const [payAutoPay, setPayAutoPay] = useState(() => existingData?.payment?.isAutoPay ?? false);

  const [contactRelationship, setContactRelationship] = useState(
    () => existingData?.contact?.relationship ?? ''
  );

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: existingData?.event.title ?? params.title ?? '',
      description: existingData?.event.description ?? '',
      location: existingData?.event.location ?? '',
      eventType: initialType,
    },
  });

  const activeEventType = useWatch({ control, name: 'eventType' });

  const handleApplyNlp = () => {
    if (!nlpInput.trim()) return;
    const parsed = parseNaturalInput(nlpInput);
    setValue('title', parsed.title);
    setValue('eventType', parsed.eventType);
    setFrequency(parsed.frequency);
    if (parsed.dayOfMonth) {
      const next = new Date(startDate);
      next.setDate(parsed.dayOfMonth);
      setStartDate(next);
    }
    if (parsed.eventType === 'payment') {
      setPayPayee(parsed.title);
    }
    setNlpInput('');
    showToast({
      message: `Filled ${EVENT_TYPE_META[parsed.eventType].label} details`,
      tone: 'info',
    });
  };

  const handlePickerChange = (_event: DateTimePickerEvent, selected?: Date) => {
    const target = pickerTarget;
    if (Platform.OS === 'android') {
      setPickerTarget(null);
    }
    if (!selected || !target) return;
    if (target === 'endTime') {
      const alignedEnd = new Date(startDate);
      alignedEnd.setHours(selected.getHours(), selected.getMinutes(), 0, 0);
      setEndDate(alignedEnd);
    } else if (target === 'startDate') {
      const nextStart = new Date(startDate);
      nextStart.setFullYear(selected.getFullYear(), selected.getMonth(), selected.getDate());
      setStartDate(nextStart);
      const nextEnd = new Date(endDate);
      nextEnd.setFullYear(selected.getFullYear(), selected.getMonth(), selected.getDate());
      setEndDate(nextEnd > nextStart ? nextEnd : addHours(nextStart, 1));
    } else {
      const nextStart = new Date(startDate);
      nextStart.setHours(selected.getHours(), selected.getMinutes(), 0, 0);
      setStartDate(nextStart);
      if (endDate <= nextStart) {
        setEndDate(addHours(nextStart, 1));
      }
    }
  };

  const toggleWeekday = (day: number) => {
    setSelectedWeekdays((prev) => {
      if (prev.includes(day)) {
        return prev.length === 1 ? prev : prev.filter((d) => d !== day);
      }
      return [...prev, day].sort();
    });
  };

  const toggleReminderOffset = (minutes: number) => {
    setReminderOffsets((prev) =>
      prev.includes(minutes) ? prev.filter((m) => m !== minutes) : [...prev, minutes]
    );
  };

  const onSubmit = async (values: FormValues) => {
    const finalStart = new Date(startDate);
    if (allDay) {
      finalStart.setHours(0, 0, 0, 0);
    }
    const finalEnd =
      hasEndTime && !allDay && endDate > finalStart ? endDate.toISOString() : null;

    const recurrenceInput = {
      frequency,
      interval: 1,
      daysOfWeek: frequency === 'weekly' ? selectedWeekdays : undefined,
      dayOfMonth: frequency === 'monthly' ? finalStart.getDate() : undefined,
    };

    const parsedAmount = Number.parseFloat(payAmount);
    const parsedRemaining = Number.parseInt(medRemaining, 10);
    const parsedThreshold = Number.parseInt(medRefillThreshold, 10);

    const payload = {
      title: values.title.trim(),
      description: values.description?.trim() || null,
      location: values.location?.trim() || null,
      eventType: values.eventType,
      categoryId: selectedCategoryId,
      startAt: finalStart.toISOString(),
      endAt: finalEnd,
      isAllDay: allDay,
      priority,
      recurrence: recurrenceInput,
      reminderOffsets,
      medication:
        values.eventType === 'medicine'
          ? {
              name: values.title.trim(),
              dosage: medDosage.trim() || '1 dose',
              instructions: medInstructions.trim() || null,
              remainingQuantity:
                Number.isFinite(parsedRemaining) && parsedRemaining >= 0 ? parsedRemaining : null,
              refillThreshold:
                Number.isFinite(parsedThreshold) && parsedThreshold >= 0 ? parsedThreshold : null,
            }
          : undefined,
      payment:
        values.eventType === 'payment'
          ? {
              payee: payPayee.trim() || values.title.trim(),
              amount: Number.isFinite(parsedAmount) && parsedAmount >= 0 ? parsedAmount : 0,
              currency: defaultCurrency,
              isAutoPay: payAutoPay,
            }
          : undefined,
      contact:
        values.eventType === 'birthday'
          ? {
              name: values.title.trim(),
              relationship: contactRelationship.trim() || null,
              birthdayDate: toLocalDateString(finalStart),
            }
          : undefined,
    };

    try {
      if (isEditing && existingData) {
        await eventsRepository.updateWithDetails(existingData.event.id, userId, payload);
        await invalidateEventQueries(queryClient);
        showToast({ message: `Updated "${payload.title}"`, tone: 'success' });
      } else {
        await eventsRepository.create({ userId, ...payload });
        await invalidateEventQueries(queryClient);
        showToast({ message: `Scheduled "${payload.title}"`, tone: 'success' });
      }
      router.back();
    } catch {
      showToast({
        message: 'Could not save event. Please try again.',
        tone: 'danger',
      });
    }
  };

  return (
    <SafeAreaView
      className="flex-1"
      style={{ backgroundColor: colors.background }}
      edges={['top', 'bottom']}
    >
      <ScreenHeader
        title={isEditing ? 'Edit Event' : 'New Event'}
        subtitle={EVENT_TYPE_META[activeEventType]?.label}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        <ScrollView
          className="flex-1 px-4 pt-4"
          contentContainerStyle={{ paddingBottom: 48 }}
          keyboardShouldPersistTaps="handled"
        >
          {/* Optional Natural Language Smart-Fill (Create mode) - hidden for now */}
          {false && !isEditing ? (
            <Card className="mb-4" padded={false}>
              <View className="flex-row items-center gap-2.5 p-3">
                <Sparkles size={17} color={colors.primary} />
                <TextInput
                  value={nlpInput}
                  onChangeText={setNlpInput}
                  placeholder='Smart fill: "Pay internet bill every 15th"'
                  placeholderTextColor={colors.textMuted}
                  returnKeyType="done"
                  onSubmitEditing={handleApplyNlp}
                  className="min-h-[40px] flex-1 text-sm"
                  style={{ color: colors.text }}
                />
                {nlpInput.trim().length > 0 ? (
                  <Button label="Fill" variant="primary" size="sm" onPress={handleApplyNlp} />
                ) : null}
              </View>
            </Card>
          ) : null}

          {/* Event Type Selector */}
          <Text
            className="mb-2 text-[11px] font-semibold uppercase tracking-widest"
            style={{ color: colors.textSecondary }}
          >
            Event Type
          </Text>
          <Controller
            control={control}
            name="eventType"
            render={({ field: { onChange, value } }) => (
              <View className="mb-5 flex-row flex-wrap gap-2">
                {EVENT_TYPES.map((type) => {
                  const meta = EVENT_TYPE_META[type];
                  const style = getEventTypeStyle(type);
                  const selected = value === type;
                  return (
                    <Pressable
                      key={type}
                      accessibilityRole="button"
                      accessibilityLabel={`Select type ${meta.label}`}
                      accessibilityState={{ selected }}
                      onPress={() => {
                        onChange(type);
                        if (type === 'birthday') {
                          setAllDay(true);
                          setFrequency('yearly');
                        }
                      }}
                      className="min-h-[40px] flex-row items-center gap-1.5 rounded-full px-3.5 py-2 active:opacity-80"
                      style={{
                        backgroundColor: selected ? style.color : colors.elevated,
                        borderWidth: selected ? 0 : 1,
                        borderColor: colors.border,
                      }}
                    >
                      <LucideIconByName
                        name={meta.icon}
                        size={14}
                        color={selected ? style.textOnFill : style.color}
                      />
                      <Text
                        className="text-xs font-semibold"
                        style={{ color: selected ? style.textOnFill : colors.text }}
                      >
                        {meta.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
          />

          {/* Optional Custom Category Selector */}
          {customCategories.length > 0 ? (
            <View className="mb-5">
              <Text
                className="mb-2 text-[11px] font-semibold uppercase tracking-widest"
                style={{ color: colors.textSecondary }}
              >
                Custom Category (Optional)
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {customCategories.map((cat) => {
                  const active = selectedCategoryId === cat.id;
                  return (
                    <Pressable
                      key={cat.id}
                      accessibilityRole="button"
                      accessibilityLabel={`Assign category ${cat.name}`}
                      accessibilityState={{ selected: active }}
                      onPress={() => setSelectedCategoryId(active ? null : cat.id)}
                      className="min-h-[38px] flex-row items-center gap-1.5 rounded-full px-3.5 py-1.5 active:opacity-80"
                      style={{
                        backgroundColor: active ? cat.color : colors.elevated,
                        borderWidth: active ? 0 : 1,
                        borderColor: colors.border,
                      }}
                    >
                      <LucideIconByName
                        name={cat.icon}
                        size={13}
                        color={active ? '#071016' : cat.color}
                      />
                      <Text
                        className="text-xs font-semibold"
                        style={{ color: active ? '#071016' : colors.text }}
                      >
                        {cat.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}

          {/* Core Details */}
          <Controller
            control={control}
            name="title"
            render={({ field: { onChange, value } }) => (
              <FormField
                label={
                  activeEventType === 'medicine'
                    ? 'Medicine Name'
                    : activeEventType === 'payment'
                      ? 'Bill / Subscription Title'
                      : activeEventType === 'birthday'
                        ? 'Person Name'
                        : 'Title'
                }
                placeholder={
                  activeEventType === 'medicine'
                    ? 'e.g. Vitamin C'
                    : activeEventType === 'payment'
                      ? 'e.g. Fiber Internet Bill'
                      : activeEventType === 'birthday'
                        ? 'e.g. Alex Rivera'
                        : 'e.g. Team Planning Sync'
                }
                value={value}
                onChangeText={onChange}
                error={errors.title?.message}
              />
            )}
          />

          {/* Dynamic Module Fields */}
          {activeEventType === 'medicine' ? (
            <Card className="mb-4" accentColor={colors.emerald}>
              <Text
                className="mb-3 text-[11px] font-semibold uppercase tracking-widest"
                style={{ color: colors.emerald }}
              >
                Medication Details
              </Text>
              <FormField
                label="Dosage"
                placeholder="e.g. 500 mg · 1 tablet"
                value={medDosage}
                onChangeText={setMedDosage}
              />
              <FormField
                label="Instructions"
                placeholder="e.g. Take after breakfast"
                value={medInstructions}
                onChangeText={setMedInstructions}
              />
              <View className="flex-row gap-3">
                <View className="flex-1">
                  <FormField
                    label="Remaining Qty"
                    placeholder="e.g. 30"
                    keyboardType="number-pad"
                    value={medRemaining}
                    onChangeText={setMedRemaining}
                  />
                </View>
                <View className="flex-1">
                  <FormField
                    label="Refill Alert At"
                    placeholder="e.g. 5"
                    keyboardType="number-pad"
                    value={medRefillThreshold}
                    onChangeText={setMedRefillThreshold}
                  />
                </View>
              </View>
            </Card>
          ) : null}

          {activeEventType === 'payment' ? (
            <Card className="mb-4" accentColor={colors.amber}>
              <Text
                className="mb-3 text-[11px] font-semibold uppercase tracking-widest"
                style={{ color: colors.amber }}
              >
                Payment Details
              </Text>
              <FormField
                label="Payee / Provider"
                placeholder="e.g. Meralco, Netflix, Landlord"
                value={payPayee}
                onChangeText={setPayPayee}
              />
              <FormField
                label={`Amount (${defaultCurrency})`}
                placeholder="0.00"
                keyboardType="decimal-pad"
                value={payAmount}
                onChangeText={setPayAmount}
              />
              <View className="flex-row items-center justify-between pt-1">
                <Text className="text-sm font-medium" style={{ color: colors.text }}>
                  Auto-Pay enabled
                </Text>
                <Switch
                  value={payAutoPay}
                  onValueChange={setPayAutoPay}
                  trackColor={{ false: colors.elevated, true: colors.amber }}
                />
              </View>
            </Card>
          ) : null}

          {activeEventType === 'birthday' ? (
            <Card className="mb-4" accentColor={colors.rose}>
              <Text
                className="mb-3 text-[11px] font-semibold uppercase tracking-widest"
                style={{ color: colors.rose }}
              >
                Contact Details
              </Text>
              <FormField
                label="Relationship"
                placeholder="e.g. Family, Partner, Close Friend"
                value={contactRelationship}
                onChangeText={setContactRelationship}
              />
            </Card>
          ) : null}

          {activeEventType === 'meeting' ||
          activeEventType === 'work' ||
          activeEventType === 'personal' ? (
            <Controller
              control={control}
              name="location"
              render={({ field: { onChange, value } }) => (
                <FormField
                  label="Location or Meeting Link"
                  placeholder="e.g. Conference Room B or Zoom link"
                  leadingIcon={<MapPin size={16} color={colors.textMuted} />}
                  value={value}
                  onChangeText={onChange}
                />
              )}
            />
          ) : null}

          {/* Date & Time Section */}
          <Text
            className="mb-2 text-[11px] font-semibold uppercase tracking-widest"
            style={{ color: colors.textSecondary }}
          >
            Schedule
          </Text>
          <Card className="mb-4">
            <View className="mb-3 flex-row items-center justify-between">
              <Text className="text-sm font-medium" style={{ color: colors.text }}>
                All-day event
              </Text>
              <Switch
                value={allDay}
                onValueChange={setAllDay}
                trackColor={{ false: colors.elevated, true: colors.primary }}
              />
            </View>

            <View className="flex-row gap-2.5">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Select start date"
                onPress={() => setPickerTarget('startDate')}
                className="flex-1 rounded-xl px-3.5 py-2.5 active:opacity-80"
                style={{ backgroundColor: colors.elevated }}
              >
                <View className="flex-row items-center gap-1.5">
                  <Calendar size={12} color={colors.primary} />
                  <Text className="text-[11px] font-semibold" style={{ color: colors.textSecondary }}>
                    Date
                  </Text>
                </View>
                <Text
                  className="mt-1 text-sm font-semibold"
                  style={{ color: colors.text, fontVariant: ['tabular-nums'] }}
                >
                  {format(startDate, 'EEE, MMM d, yyyy')}
                </Text>
              </Pressable>

              {!allDay ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Select start time"
                  onPress={() => setPickerTarget('startTime')}
                  className="flex-1 rounded-xl px-3.5 py-2.5 active:opacity-80"
                  style={{ backgroundColor: colors.elevated }}
                >
                  <View className="flex-row items-center gap-1.5">
                    <Clock size={12} color={colors.primary} />
                    <Text
                      className="text-[11px] font-semibold"
                      style={{ color: colors.textSecondary }}
                    >
                      Start Time
                    </Text>
                  </View>
                  <Text
                    className="mt-1 text-sm font-semibold"
                    style={{ color: colors.text, fontVariant: ['tabular-nums'] }}
                  >
                    {format(startDate, 'h:mm a')}
                  </Text>
                </Pressable>
              ) : null}
            </View>

            {!allDay ? (
              <View className="mt-3">
                <View className="flex-row items-center justify-between">
                  <Text className="text-xs font-medium" style={{ color: colors.textSecondary }}>
                    Include end time
                  </Text>
                  <Switch
                    value={hasEndTime}
                    onValueChange={setHasEndTime}
                    trackColor={{ false: colors.elevated, true: colors.primary }}
                  />
                </View>
                {hasEndTime ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Select end time"
                    onPress={() => setPickerTarget('endTime')}
                    className="mt-2 rounded-xl px-3.5 py-2.5 active:opacity-80"
                    style={{ backgroundColor: colors.elevated }}
                  >
                    <Text className="text-[11px] font-semibold" style={{ color: colors.textSecondary }}>
                      End Time
                    </Text>
                    <Text
                      className="mt-0.5 text-sm font-semibold"
                      style={{ color: colors.text, fontVariant: ['tabular-nums'] }}
                    >
                      {format(endDate, 'h:mm a')}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}

            {pickerTarget ? (
              <View className="mt-3">
                {Platform.OS === 'web' ? (
                  <View className="gap-2 rounded-xl p-3" style={{ backgroundColor: colors.elevated }}>
                    <Text className="text-xs font-semibold" style={{ color: colors.textSecondary }}>
                      {pickerTarget === 'startDate'
                        ? 'Enter Date (YYYY-MM-DD)'
                        : pickerTarget === 'startTime'
                          ? 'Enter Start Time (HH:MM, 24h)'
                          : 'Enter End Time (HH:MM, 24h)'}
                    </Text>
                    <TextInput
                      defaultValue={
                        pickerTarget === 'startDate'
                          ? format(startDate, 'yyyy-MM-dd')
                          : pickerTarget === 'startTime'
                            ? format(startDate, 'HH:mm')
                            : format(endDate, 'HH:mm')
                      }
                      onChangeText={(val) => {
                        if (pickerTarget === 'startDate' && /^\d{4}-\d{2}-\d{2}$/.test(val)) {
                          const parsed = parseLocalDateString(val);
                          const next = new Date(startDate);
                          next.setFullYear(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
                          setStartDate(next);
                          const nextEnd = new Date(endDate);
                          nextEnd.setFullYear(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
                          setEndDate(nextEnd > next ? nextEnd : addHours(next, 1));
                        } else if (
                          (pickerTarget === 'startTime' || pickerTarget === 'endTime') &&
                          /^\d{2}:\d{2}$/.test(val)
                        ) {
                          const [hStr, mStr] = val.split(':');
                          const h = Number(hStr);
                          const m = Number(mStr);
                          if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
                            if (pickerTarget === 'startTime') {
                              const next = new Date(startDate);
                              next.setHours(h, m, 0, 0);
                              setStartDate(next);
                              if (endDate <= next) setEndDate(addHours(next, 1));
                            } else {
                              const nextEnd = new Date(startDate);
                              nextEnd.setHours(h, m, 0, 0);
                              setEndDate(nextEnd);
                            }
                          }
                        }
                      }}
                      className="min-h-[42px] rounded-xl px-3 text-sm"
                      style={{
                        backgroundColor: colors.surface,
                        color: colors.text,
                        borderWidth: 1,
                        borderColor: colors.border,
                      }}
                    />
                    <Button
                      label="Done"
                      variant="secondary"
                      size="sm"
                      onPress={() => setPickerTarget(null)}
                    />
                  </View>
                ) : (
                  <>
                    <DateTimePicker
                      value={pickerTarget === 'endTime' ? endDate : startDate}
                      mode={pickerTarget === 'startDate' ? 'date' : 'time'}
                      display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                      onChange={handlePickerChange}
                    />
                    {Platform.OS === 'ios' ? (
                      <Button
                        label="Done"
                        variant="secondary"
                        size="sm"
                        className="mt-2"
                        onPress={() => setPickerTarget(null)}
                      />
                    ) : null}
                  </>
                )}
              </View>
            ) : null}
          </Card>

          {/* Recurrence Rule */}
          <Card className="mb-4">
            <View className="mb-2.5 flex-row items-center gap-2">
              <Repeat size={15} color={colors.primary} />
              <Text
                className="text-[11px] font-semibold uppercase tracking-widest"
                style={{ color: colors.textSecondary }}
              >
                Repeat
              </Text>
            </View>
            <View className="flex-row flex-wrap gap-2">
              {RECURRENCE_OPTIONS.map((opt) => {
                const active = frequency === opt.value;
                return (
                  <Pressable
                    key={opt.value}
                    accessibilityRole="button"
                    accessibilityLabel={`Repeat ${opt.label}`}
                    accessibilityState={{ selected: active }}
                    onPress={() => setFrequency(opt.value)}
                    className="min-h-[38px] items-center justify-center rounded-full px-3.5 py-1.5 active:opacity-80"
                    style={{
                      backgroundColor: active ? colors.primary : colors.elevated,
                      borderWidth: active ? 0 : 1,
                      borderColor: colors.border,
                    }}
                  >
                    <Text
                      className="text-xs font-semibold"
                      style={{ color: active ? colors.primaryTextOnFill : colors.text }}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {frequency === 'weekly' ? (
              <View className="mt-3.5">
                <Text className="mb-2 text-xs" style={{ color: colors.textSecondary }}>
                  Repeat on days
                </Text>
                <View className="flex-row justify-between gap-1.5">
                  {WEEKDAY_CHIPS.map((w) => {
                    const active = selectedWeekdays.includes(w.day);
                    return (
                      <Pressable
                        key={w.day}
                        accessibilityRole="button"
                        accessibilityLabel={w.full}
                        accessibilityState={{ selected: active }}
                        onPress={() => toggleWeekday(w.day)}
                        className="h-10 flex-1 items-center justify-center rounded-full active:opacity-80"
                        style={{
                          backgroundColor: active ? colors.primary : colors.elevated,
                        }}
                      >
                        <Text
                          className="text-xs font-bold"
                          style={{ color: active ? colors.primaryTextOnFill : colors.text }}
                        >
                          {w.short}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ) : null}
          </Card>

          {/* Priority & Reminders */}
          <Card className="mb-4">
            <Text
              className="mb-2.5 text-[11px] font-semibold uppercase tracking-widest"
              style={{ color: colors.textSecondary }}
            >
              Priority
            </Text>
            <View className="flex-row gap-2">
              {PRIORITIES.map((p) => {
                const active = priority === p.value;
                const activeBg =
                  p.value === 'high'
                    ? colors.danger
                    : p.value === 'medium'
                      ? colors.primary
                      : colors.emerald;
                const activeFg =
                  p.value === 'high'
                    ? colors.dangerTextOnFill
                    : p.value === 'medium'
                      ? colors.primaryTextOnFill
                      : colors.emeraldTextOnFill;
                return (
                  <Pressable
                    key={p.value}
                    accessibilityRole="button"
                    accessibilityLabel={`Priority ${p.label}`}
                    accessibilityState={{ selected: active }}
                    onPress={() => setPriority(p.value)}
                    className="min-h-[40px] flex-1 items-center justify-center rounded-xl py-2 active:opacity-80"
                    style={{
                      backgroundColor: active ? activeBg : colors.elevated,
                    }}
                  >
                    <Text
                      className="text-xs font-semibold"
                      style={{ color: active ? activeFg : colors.text }}
                    >
                      {p.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View className="mt-4 pt-3.5" style={{ borderTopWidth: 1, borderTopColor: colors.border }}>
              <View className="mb-2.5 flex-row items-center gap-2">
                <Bell size={14} color={colors.primary} />
                <Text
                  className="text-[11px] font-semibold uppercase tracking-widest"
                  style={{ color: colors.textSecondary }}
                >
                  Reminders
                </Text>
              </View>
              <View className="flex-row flex-wrap gap-2">
                {REMINDER_OFFSETS.map((r) => {
                  const active = reminderOffsets.includes(r.minutes);
                  return (
                    <Pressable
                      key={r.minutes}
                      accessibilityRole="button"
                      accessibilityLabel={`Reminder ${r.label}`}
                      accessibilityState={{ selected: active }}
                      onPress={() => toggleReminderOffset(r.minutes)}
                      className="min-h-[38px] items-center justify-center rounded-full px-3.5 py-1.5 active:opacity-80"
                      style={{
                        backgroundColor: active ? colors.primary : colors.elevated,
                        borderWidth: active ? 0 : 1,
                        borderColor: colors.border,
                      }}
                    >
                      <Text
                        className="text-xs font-semibold"
                        style={{ color: active ? colors.primaryTextOnFill : colors.text }}
                      >
                        {r.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </Card>

          {/* Notes */}
          <Controller
            control={control}
            name="description"
            render={({ field: { onChange, value } }) => (
              <FormField
                label="Notes"
                placeholder="Preparation notes, details, or reminders"
                value={value}
                onChangeText={onChange}
                multiline
              />
            )}
          />

          {/* Footer Solid Actions */}
          <View className="mt-2 flex-row gap-3">
            <Button
              label="Cancel"
              variant="secondary"
              className="flex-1"
              onPress={() => router.back()}
            />
            <Button
              label={isSubmitting ? 'Saving...' : isEditing ? 'Update Event' : 'Save Event'}
              variant="primary"
              className="flex-1"
              loading={isSubmitting}
              onPress={() => handleSubmit(onSubmit)()}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
