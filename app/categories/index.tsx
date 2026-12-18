import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Pencil, Trash2 } from 'lucide-react-native';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { StatusPill } from '@/components/ui/StatusPill';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { FormField } from '@/components/forms/FormField';
import { AVAILABLE_CATEGORY_ICONS, LucideIconByName } from '@/components/ui/EventTypeIcon';
import { useToast } from '@/components/ui/ToastProvider';
import { categoriesRepository } from '@/database/repositories/categories.repository';
import { EVENT_TYPES, EVENT_TYPE_META, type EventType } from '@/constants/eventTypes';
import { useAppTheme } from '@/constants/theme';
import { useAppStore } from '@/stores/appStore';

const CATEGORY_SWATCHES = [
  { hex: '#22D3EE', name: 'Abyssal Cyan' },
  { hex: '#34D399', name: 'Emerald' },
  { hex: '#F5B952', name: 'Amber' },
  { hex: '#818CF8', name: 'Indigo' },
  { hex: '#FB7185', name: 'Rose' },
  { hex: '#38BDF8', name: 'Sky' },
  { hex: '#A78BFA', name: 'Violet' },
  { hex: '#F87171', name: 'Coral' },
] as const;

export default function CategoriesScreen() {
  const queryClient = useQueryClient();
  const userId = useAppStore((s) => s.userId);
  const { colors } = useAppTheme();
  const { showToast } = useToast();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [selectedColor, setSelectedColor] = useState<string>(CATEGORY_SWATCHES[0].hex);
  const [selectedIcon, setSelectedIcon] = useState<string>('Tag');
  const [selectedEventType, setSelectedEventType] = useState<EventType>('personal');
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesRepository.listAll(),
  });

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setSelectedColor(CATEGORY_SWATCHES[0].hex);
    setSelectedIcon('Tag');
    setSelectedEventType('personal');
  };

  const handleSave = async () => {
    if (!name.trim()) {
      showToast({ message: 'Enter a category name', tone: 'warning' });
      return;
    }

    if (editingId) {
      await categoriesRepository.update(editingId, {
        name: name.trim(),
        color: selectedColor,
        icon: selectedIcon,
        eventType: selectedEventType,
      });
      showToast({ message: `Updated "${name.trim()}"`, tone: 'success' });
    } else {
      await categoriesRepository.create({
        userId,
        name: name.trim(),
        color: selectedColor,
        icon: selectedIcon,
        eventType: selectedEventType,
      });
      showToast({ message: `Created "${name.trim()}"`, tone: 'success' });
    }

    resetForm();
    await queryClient.invalidateQueries({ queryKey: ['categories'] });
  };

  const handleStartEdit = (cat: (typeof categories)[number]) => {
    setEditingId(cat.id);
    setName(cat.name);
    setSelectedColor(cat.color);
    setSelectedIcon(cat.icon);
    setSelectedEventType((cat.eventType as EventType) ?? 'personal');
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await categoriesRepository.softDelete(deleteTarget.id);
    await queryClient.invalidateQueries({ queryKey: ['categories'] });
    showToast({ message: `Deleted "${deleteTarget.name}"`, tone: 'info' });
    if (editingId === deleteTarget.id) resetForm();
    setDeleteTarget(null);
  };

  return (
    <SafeAreaView
      className="flex-1"
      style={{ backgroundColor: colors.background }}
      edges={['top', 'bottom']}
    >
      <ScreenHeader title="Categories" subtitle="Custom labels, icons & colors" />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        <ScrollView
          className="flex-1 px-4 pt-4"
          contentContainerStyle={{ paddingBottom: 48 }}
          keyboardShouldPersistTaps="handled"
        >
          {/* Create / Edit Category Form */}
          <Card className="mb-5" accentColor={selectedColor}>
            <Text
              className="mb-3 text-[11px] font-semibold uppercase tracking-widest"
              style={{ color: colors.primary }}
            >
              {editingId ? 'Edit Custom Category' : 'New Custom Category'}
            </Text>

            <FormField
              label="Category Name"
              placeholder="e.g. Fitness, Side Project, Errands"
              value={name}
              onChangeText={setName}
            />

            {/* Color Swatches */}
            <Text
              className="mb-2 text-[11px] font-semibold uppercase tracking-widest"
              style={{ color: colors.textSecondary }}
            >
              Color Swatch
            </Text>
            <View className="mb-4 flex-row flex-wrap gap-2.5">
              {CATEGORY_SWATCHES.map((swatch) => {
                const active = selectedColor === swatch.hex;
                return (
                  <Pressable
                    key={swatch.hex}
                    accessibilityRole="button"
                    accessibilityLabel={`Select color ${swatch.name}`}
                    accessibilityState={{ selected: active }}
                    onPress={() => setSelectedColor(swatch.hex)}
                    className="h-10 w-10 items-center justify-center rounded-full active:opacity-80"
                    style={{
                      backgroundColor: swatch.hex,
                      borderWidth: active ? 2.5 : 0,
                      borderColor: colors.text,
                    }}
                  >
                    {active ? <Check size={16} color="#071016" strokeWidth={2.8} /> : null}
                  </Pressable>
                );
              })}
            </View>

            {/* Icon Grid */}
            <Text
              className="mb-2 text-[11px] font-semibold uppercase tracking-widest"
              style={{ color: colors.textSecondary }}
            >
              Icon
            </Text>
            <View className="mb-4 flex-row flex-wrap gap-2">
              {AVAILABLE_CATEGORY_ICONS.map((iconName) => {
                const active = selectedIcon === iconName;
                return (
                  <Pressable
                    key={iconName}
                    accessibilityRole="button"
                    accessibilityLabel={`Select icon ${iconName}`}
                    accessibilityState={{ selected: active }}
                    onPress={() => setSelectedIcon(iconName)}
                    className="h-11 w-11 items-center justify-center rounded-xl active:opacity-80"
                    style={{
                      backgroundColor: active ? selectedColor : colors.elevated,
                      borderWidth: active ? 0 : 1,
                      borderColor: colors.border,
                    }}
                  >
                    <LucideIconByName
                      name={iconName}
                      size={18}
                      color={active ? '#071016' : colors.textSecondary}
                    />
                  </Pressable>
                );
              })}
            </View>

            {/* Default Event Type */}
            <Text
              className="mb-2 text-[11px] font-semibold uppercase tracking-widest"
              style={{ color: colors.textSecondary }}
            >
              Default Event Type
            </Text>
            <View className="mb-4 flex-row flex-wrap gap-1.5">
              {EVENT_TYPES.map((type) => {
                const active = selectedEventType === type;
                return (
                  <Pressable
                    key={type}
                    accessibilityRole="button"
                    accessibilityLabel={`Link to ${EVENT_TYPE_META[type].label}`}
                    accessibilityState={{ selected: active }}
                    onPress={() => setSelectedEventType(type)}
                    className="min-h-[36px] items-center justify-center rounded-full px-3 py-1.5 active:opacity-80"
                    style={{
                      backgroundColor: active ? colors.primary : colors.elevated,
                    }}
                  >
                    <Text
                      className="text-xs font-semibold"
                      style={{ color: active ? colors.primaryTextOnFill : colors.text }}
                    >
                      {EVENT_TYPE_META[type].label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View className="flex-row gap-2.5">
              {editingId ? (
                <Button
                  label="Cancel"
                  variant="secondary"
                  className="flex-1"
                  onPress={resetForm}
                />
              ) : null}
              <Button
                label={editingId ? 'Save Changes' : 'Add Category'}
                variant="primary"
                className="flex-1"
                onPress={handleSave}
              />
            </View>
          </Card>

          {/* Existing Categories */}
          <Text
            className="mb-2.5 text-xs font-bold uppercase tracking-widest"
            style={{ color: colors.textSecondary }}
          >
            All Categories ({categories.length})
          </Text>
          <View className="gap-2.5">
            {categories.map((cat) => (
              <Card key={cat.id} padded={false} className="p-3.5">
                <View className="flex-row items-center justify-between gap-3">
                  <View className="flex-1 flex-row items-center gap-3">
                    <View
                      className="h-10 w-10 items-center justify-center rounded-xl"
                      style={{ backgroundColor: `${cat.color}24` }}
                    >
                      <LucideIconByName name={cat.icon} size={18} color={cat.color} />
                    </View>
                    <View className="flex-1">
                      <Text
                        className="text-sm font-semibold"
                        style={{ color: colors.text }}
                        numberOfLines={1}
                      >
                        {cat.name}
                      </Text>
                      <Text className="mt-0.5 text-xs" style={{ color: colors.textMuted }}>
                        {EVENT_TYPE_META[cat.eventType as EventType]?.label ?? cat.eventType}
                      </Text>
                    </View>
                  </View>

                  {cat.isSystem ? (
                    <StatusPill label="System" tone="neutral" />
                  ) : (
                    <View className="flex-row items-center gap-1.5">
                      <IconButton
                        icon={<Pencil size={15} color={colors.text} />}
                        accessibilityLabel={`Edit category ${cat.name}`}
                        tooltip="Edit"
                        onPress={() => handleStartEdit(cat)}
                      />
                      <IconButton
                        icon={<Trash2 size={15} color={colors.danger} />}
                        accessibilityLabel={`Delete category ${cat.name}`}
                        tooltip="Delete"
                        onPress={() => setDeleteTarget({ id: cat.id, name: cat.name })}
                      />
                    </View>
                  )}
                </View>
              </Card>
            ))}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <ConfirmSheet
        visible={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.name ?? ''}"?`}
        description="Existing events will remain intact; only this custom label will be removed."
        confirmLabel="Delete"
        confirmVariant="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </SafeAreaView>
  );
}
