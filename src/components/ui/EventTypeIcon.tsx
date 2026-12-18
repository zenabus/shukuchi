import React from 'react';
import { View } from 'react-native';
import {
  Bell,
  Briefcase,
  Cake,
  Calendar,
  CheckCircle2,
  CreditCard,
  Heart,
  Home,
  Pill,
  Sparkles,
  Star,
  Tag,
  User,
  Users,
  Wallet,
  Zap,
} from 'lucide-react-native';
import type { EventType } from '@/constants/eventTypes';
import { useAppTheme } from '@/constants/theme';

export const AVAILABLE_CATEGORY_ICONS = [
  'Tag',
  'Heart',
  'Star',
  'Zap',
  'Home',
  'Briefcase',
  'Pill',
  'Wallet',
  'Users',
  'Cake',
  'Bell',
  'Sparkles',
] as const;

export function LucideIconByName({
  name,
  size,
  color,
}: {
  name: string;
  size: number;
  color: string;
}) {
  switch (name) {
    case 'Pill':
      return <Pill size={size} color={color} />;
    case 'Wallet':
      return <Wallet size={size} color={color} />;
    case 'CreditCard':
      return <CreditCard size={size} color={color} />;
    case 'Users':
      return <Users size={size} color={color} />;
    case 'Cake':
      return <Cake size={size} color={color} />;
    case 'Bell':
      return <Bell size={size} color={color} />;
    case 'User':
      return <User size={size} color={color} />;
    case 'Briefcase':
      return <Briefcase size={size} color={color} />;
    case 'CheckCircle2':
      return <CheckCircle2 size={size} color={color} />;
    case 'Heart':
      return <Heart size={size} color={color} />;
    case 'Home':
      return <Home size={size} color={color} />;
    case 'Sparkles':
      return <Sparkles size={size} color={color} />;
    case 'Star':
      return <Star size={size} color={color} />;
    case 'Tag':
      return <Tag size={size} color={color} />;
    case 'Zap':
      return <Zap size={size} color={color} />;
    case 'Calendar':
    default:
      return <Calendar size={size} color={color} />;
  }
}

interface EventTypeIconProps {
  eventType: EventType;
  size?: 'sm' | 'md' | 'lg';
  iconNameOverride?: string;
}

const CONTAINER_SIZES = {
  sm: 'h-8 w-8 rounded-lg',
  md: 'h-10 w-10 rounded-xl',
  lg: 'h-12 w-12 rounded-2xl',
};

const ICON_SIZES = {
  sm: 15,
  md: 18,
  lg: 22,
};

/**
 * Renders a themed squircle icon badge pairing an EventType's Lucide icon
 * with its WCAG-verified semantic tint and foreground color.
 */
export function EventTypeIcon({
  eventType,
  size = 'md',
  iconNameOverride,
}: EventTypeIconProps) {
  const { getEventTypeStyle } = useAppTheme();
  const style = getEventTypeStyle(eventType);

  return (
    <View
      className={`items-center justify-center ${CONTAINER_SIZES[size]}`}
      style={{ backgroundColor: style.tint }}
    >
      <LucideIconByName
        name={iconNameOverride ?? style.icon}
        size={ICON_SIZES[size]}
        color={style.color}
      />
    </View>
  );
}
