import React from 'react';
import { Pressable, ScrollView, Text } from 'react-native';
import { Layers } from 'lucide-react-native';
import { LucideIconByName } from '@/components/ui/EventTypeIcon';
import { EVENT_TYPES, EVENT_TYPE_META, type EventType } from '@/constants/eventTypes';
import { useAppTheme } from '@/constants/theme';

interface CustomCategoryOption {
  id: string;
  name: string;
  color: string;
  icon: string;
  isSystem: boolean;
}

interface CalendarFilterBarProps {
  selectedTypes: EventType[];
  selectedCategoryIds: string[];
  customCategories?: CustomCategoryOption[];
  onToggleType: (type: EventType) => void;
  onToggleCategory: (categoryId: string) => void;
  onResetAll: () => void;
}

/**
 * Inline combinable 8-chip filter bar (All + 7 canonical event types)
 * with paired Lucide icons, semantic active fills, and trailing custom categories.
 */
export function CalendarFilterBar({
  selectedTypes,
  selectedCategoryIds,
  customCategories = [],
  onToggleType,
  onToggleCategory,
  onResetAll,
}: CalendarFilterBarProps) {
  const { colors, getEventTypeStyle } = useAppTheme();
  const isAllActive = selectedTypes.length === 0 && selectedCategoryIds.length === 0;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 8, paddingRight: 8 }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Filter: All event types"
        accessibilityState={{ selected: isAllActive }}
        onPress={onResetAll}
        className="min-h-[38px] flex-row items-center gap-1.5 rounded-full px-3.5 py-2 active:opacity-80"
        style={{
          backgroundColor: isAllActive ? colors.primary : colors.elevated,
          borderWidth: isAllActive ? 0 : 1,
          borderColor: colors.border,
        }}
      >
        <Layers
          size={13}
          color={isAllActive ? colors.primaryTextOnFill : colors.textSecondary}
        />
        <Text
          className="text-xs font-semibold"
          style={{ color: isAllActive ? colors.primaryTextOnFill : colors.text }}
        >
          All
        </Text>
      </Pressable>

      {EVENT_TYPES.map((type) => {
        const meta = EVENT_TYPE_META[type];
        const style = getEventTypeStyle(type);
        const active = selectedTypes.includes(type);

        return (
          <Pressable
            key={type}
            accessibilityRole="button"
            accessibilityLabel={`Filter by ${meta.label}`}
            accessibilityState={{ selected: active }}
            onPress={() => onToggleType(type)}
            className="min-h-[38px] flex-row items-center gap-1.5 rounded-full px-3.5 py-2 active:opacity-80"
            style={{
              backgroundColor: active ? style.color : colors.elevated,
              borderWidth: active ? 0 : 1,
              borderColor: colors.border,
            }}
          >
            <LucideIconByName
              name={meta.icon}
              size={13}
              color={active ? style.textOnFill : style.color}
            />
            <Text
              className="text-xs font-semibold"
              style={{ color: active ? style.textOnFill : colors.text }}
            >
              {meta.label}
            </Text>
          </Pressable>
        );
      })}

      {customCategories
        .filter((c) => !c.isSystem)
        .map((cat) => {
          const active = selectedCategoryIds.includes(cat.id);
          return (
            <Pressable
              key={cat.id}
              accessibilityRole="button"
              accessibilityLabel={`Filter by custom category ${cat.name}`}
              accessibilityState={{ selected: active }}
              onPress={() => onToggleCategory(cat.id)}
              className="min-h-[38px] flex-row items-center gap-1.5 rounded-full px-3.5 py-2 active:opacity-80"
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
    </ScrollView>
  );
}
