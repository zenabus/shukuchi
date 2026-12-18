import React, { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Cake, Pencil, Plus, Trash2, X } from 'lucide-react-native';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { StatusPill } from '@/components/ui/StatusPill';
import { EmptyState } from '@/components/ui/EmptyState';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SkeletonCard } from '@/components/ui/SkeletonCard';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { FormField } from '@/components/forms/FormField';
import { useToast } from '@/components/ui/ToastProvider';
import { modulesRepository } from '@/database/repositories/modules.repository';
import { useAppTheme } from '@/constants/theme';
import { getNextBirthdayInfo } from '@/utils/date';
import { invalidateEventQueries } from '@/utils/invalidateEventQueries';
import { useAppStore } from '@/stores/appStore';

export default function BirthdaysScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const userId = useAppStore((s) => s.userId);
  const isDbReady = useAppStore((s) => s.isDbReady);
  const { colors } = useAppTheme();
  const { showToast } = useToast();

  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [relationship, setRelationship] = useState('');
  const [birthdayDate, setBirthdayDate] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  const { data: contacts = [], isLoading } = useQuery({
    queryKey: ['contacts'],
    queryFn: () => modulesRepository.listContacts(),
    enabled: isDbReady,
  });

  const sortedContacts = useMemo(() => {
    return [...contacts]
      .map((c) => ({
        contact: c,
        info: c.birthdayDate ? getNextBirthdayInfo(c.birthdayDate) : null,
      }))
      .sort((a, b) => {
        const da = a.info ? a.info.daysUntil : 9999;
        const db = b.info ? b.info.daysUntil : 9999;
        return da - db;
      });
  }, [contacts]);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setRelationship('');
    setBirthdayDate('');
    setShowAddForm(false);
  };

  const handleStartEdit = (contact: (typeof contacts)[number]) => {
    setEditingId(contact.id);
    setName(contact.name);
    setRelationship(contact.relationship ?? '');
    setBirthdayDate(contact.birthdayDate ?? '');
    setShowAddForm(true);
  };

  const handleSaveContact = async () => {
    if (!name.trim()) {
      showToast({ message: 'Please enter a name', tone: 'warning' });
      return;
    }

    const rawDate = birthdayDate.trim();
    let cleanDate: string | null = null;
    if (rawDate.length > 0) {
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(rawDate);
      if (!match) {
        showToast({ message: 'Use YYYY-MM-DD format for birthday (e.g. 1998-01-20)', tone: 'warning' });
        return;
      }
      const year = Number(match[1]);
      const month = Number(match[2]);
      const day = Number(match[3]);
      const testDate = new Date(year, month - 1, day);
      if (
        testDate.getFullYear() !== year ||
        testDate.getMonth() !== month - 1 ||
        testDate.getDate() !== day
      ) {
        showToast({ message: 'Please enter a valid calendar date', tone: 'warning' });
        return;
      }
      cleanDate = rawDate;
    }

    if (editingId) {
      await modulesRepository.updateContact(editingId, {
        name: name.trim(),
        relationship: relationship.trim() || null,
        birthdayDate: cleanDate,
      });
      await invalidateEventQueries(queryClient);
      const savedName = name.trim();
      resetForm();
      showToast({ message: `Updated "${savedName}"`, tone: 'success' });
      return;
    }

    await modulesRepository.createContact({
      userId,
      name: name.trim(),
      relationship: relationship.trim() || null,
      birthdayDate: cleanDate,
    });
    await invalidateEventQueries(queryClient);
    const savedName = name.trim();
    resetForm();
    showToast({ message: `Saved "${savedName}"`, tone: 'success' });
  };

  const handleDeleteContact = async () => {
    if (!deleteTarget) return;
    await modulesRepository.softDeleteContact(deleteTarget.id);
    await invalidateEventQueries(queryClient);
    if (editingId === deleteTarget.id) resetForm();
    showToast({ message: `Removed "${deleteTarget.name}"`, tone: 'info' });
    setDeleteTarget(null);
  };

  return (
    <SafeAreaView
      className="flex-1"
      style={{ backgroundColor: colors.background }}
      edges={['top', 'bottom']}
    >
      <ScreenHeader
        title="Birthdays & Contacts"
        subtitle="Upcoming important dates"
        rightSlot={
          <IconButton
            icon={
              showAddForm ? (
                <X size={18} color={colors.text} />
              ) : (
                <Plus size={18} color={colors.primaryTextOnFill} />
              )
            }
            variant={showAddForm ? 'elevated' : 'primary'}
            accessibilityLabel={showAddForm ? 'Close contact form' : 'Add contact or birthday'}
            tooltip={showAddForm ? 'Close' : 'Add Contact'}
            onPress={() => {
              if (showAddForm) {
                resetForm();
              } else {
                setShowAddForm(true);
              }
            }}
          />
        }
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
          {showAddForm ? (
            <Card className="mb-4" accentColor={colors.rose}>
              <Text
                className="mb-3 text-[11px] font-semibold uppercase tracking-widest"
                style={{ color: colors.rose }}
              >
                {editingId ? 'Edit Contact' : 'Quick Add Contact'}
              </Text>
              <FormField
                label="Name"
                placeholder="e.g. Maya Santos"
                value={name}
                onChangeText={setName}
              />
              <FormField
                label="Relationship"
                placeholder="e.g. Partner, Family, Friend"
                value={relationship}
                onChangeText={setRelationship}
              />
              <FormField
                label="Birthday (YYYY-MM-DD)"
                placeholder="e.g. 1998-01-20"
                value={birthdayDate}
                onChangeText={setBirthdayDate}
                helperText="Include birth year to show upcoming age."
              />
              <View className="flex-row gap-2.5">
                {editingId ? (
                  <Button
                    label="Cancel"
                    variant="secondary"
                    size="sm"
                    className="flex-1"
                    onPress={resetForm}
                  />
                ) : (
                  <Button
                    label="With Calendar Reminder"
                    variant="secondary"
                    size="sm"
                    className="flex-1"
                    onPress={() => {
                      const prefillTitle = name.trim() || undefined;
                      resetForm();
                      router.push({
                        pathname: '/events/create',
                        params: { eventType: 'birthday', title: prefillTitle },
                      });
                    }}
                  />
                )}
                <Button
                  label={editingId ? 'Save Changes' : 'Save Contact'}
                  variant="primary"
                  size="sm"
                  className="flex-1"
                  onPress={handleSaveContact}
                />
              </View>
            </Card>
          ) : null}

          {!isDbReady || isLoading ? (
            <View className="gap-3">
              <SkeletonCard />
              <SkeletonCard />
            </View>
          ) : sortedContacts.length === 0 ? (
            <EmptyState
              icon={<Cake size={22} color={colors.rose} />}
              title="No contacts or birthdays yet"
              description="Keep track of loved ones' birthdays and anniversaries with yearly reminders."
              action={
                <Button
                  label="Add Birthday"
                  variant="primary"
                  onPress={() =>
                    router.push({ pathname: '/events/create', params: { eventType: 'birthday' } })
                  }
                />
              }
            />
          ) : (
            <View className="gap-3">
              {sortedContacts.map(({ contact, info }) => {
                const initials = contact.name
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((w) => w[0]?.toUpperCase() ?? '')
                  .join('');

                const isSoon = Boolean(info && info.daysUntil <= 14);

                return (
                  <Card
                    key={contact.id}
                    accentColor={isSoon ? colors.rose : undefined}
                  >
                    <View className="flex-row items-center gap-3">
                      <View
                        className="h-11 w-11 items-center justify-center rounded-2xl"
                        style={{ backgroundColor: colors.roseTint }}
                      >
                        <Text className="text-sm font-bold" style={{ color: colors.rose }}>
                          {initials || '🎂'}
                        </Text>
                      </View>

                      <View className="flex-1">
                        <Text
                          className="text-base font-semibold"
                          style={{ color: colors.text }}
                          numberOfLines={1}
                        >
                          {contact.name}
                        </Text>
                        <View className="mt-1 flex-row flex-wrap items-center gap-1.5">
                          {info ? (
                            <StatusPill
                              label={info.label}
                              tone={info.daysUntil <= 7 ? 'rose' : 'primary'}
                              icon={<Cake size={11} color={info.daysUntil <= 7 ? colors.rose : colors.primary} />}
                              tabular
                            />
                          ) : null}
                          {info ? (
                            <Text
                              className="text-xs font-medium"
                              style={{ color: colors.textSecondary, fontVariant: ['tabular-nums'] }}
                            >
                              {info.formattedDate}
                              {info.turningAge ? ` · Turning ${info.turningAge}` : ''}
                            </Text>
                          ) : null}
                          {contact.relationship ? (
                            <StatusPill label={contact.relationship} tone="neutral" />
                          ) : null}
                        </View>
                      </View>

                      <View className="flex-row items-center gap-1">
                        <IconButton
                          icon={<Pencil size={15} color={colors.text} />}
                          accessibilityLabel={`Edit contact ${contact.name}`}
                          tooltip="Edit"
                          onPress={() => handleStartEdit(contact)}
                        />
                        <IconButton
                          icon={<Trash2 size={15} color={colors.danger} />}
                          accessibilityLabel={`Remove contact ${contact.name}`}
                          tooltip="Remove"
                          onPress={() => setDeleteTarget({ id: contact.id, name: contact.name })}
                        />
                      </View>
                    </View>
                  </Card>
                );
              })}
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <ConfirmSheet
        visible={Boolean(deleteTarget)}
        title={`Remove "${deleteTarget?.name ?? ''}"?`}
        description="This contact will be removed from your Birthdays & Contacts list."
        confirmLabel="Remove"
        confirmVariant="danger"
        onConfirm={handleDeleteContact}
        onCancel={() => setDeleteTarget(null)}
      />
    </SafeAreaView>
  );
}
