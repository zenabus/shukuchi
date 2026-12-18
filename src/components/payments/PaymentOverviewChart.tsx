import React from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { Card } from '@/components/ui/Card';
import { useAppTheme } from '@/constants/theme';
import { formatCurrency } from '@/utils/format';

interface BillShare {
  id: string;
  label: string;
  amount: number;
  paid: boolean;
}

interface PaymentOverviewChartProps {
  paidTotal: number;
  upcomingTotal: number;
  overdueTotal: number;
  currency: string;
  topBills: BillShare[];
}

/**
 * Responsive SVG donut ring + top bills breakdown styled in Shukuchi Abyssal tokens.
 * Built directly on react-native-svg for 100% Expo Go, Android, iOS, and Web compatibility.
 */
export function PaymentOverviewChart({
  paidTotal,
  upcomingTotal,
  overdueTotal,
  currency,
  topBills,
}: PaymentOverviewChartProps) {
  const { colors } = useAppTheme();
  const grandTotal = paidTotal + upcomingTotal + overdueTotal;

  const size = 112;
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const paidRatio = grandTotal > 0 ? paidTotal / grandTotal : 0;
  const upcomingRatio = grandTotal > 0 ? upcomingTotal / grandTotal : 0;
  const overdueRatio = grandTotal > 0 ? overdueTotal / grandTotal : 0;

  const paidLen = paidRatio * circumference;
  const upcomingLen = upcomingRatio * circumference;
  const overdueLen = overdueRatio * circumference;

  const paidPct = Math.round(paidRatio * 100);
  const maxBill = Math.max(1, ...topBills.map((b) => b.amount));

  return (
    <Card>
      <Text
        className="text-[11px] font-semibold uppercase tracking-widest"
        style={{ color: colors.textSecondary }}
      >
        Spending Overview
      </Text>

      <View className="mt-3 flex-row items-center gap-5">
        {/* Donut Ring */}
        <View className="relative items-center justify-center" style={{ width: size, height: size }}>
          <Svg width={size} height={size}>
            <G rotation="-90" origin={`${size / 2}, ${size / 2}`}>
              <Circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke={colors.elevated}
                strokeWidth={strokeWidth}
                fill="none"
              />
              {paidLen > 0 ? (
                <Circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  stroke={colors.emerald}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${paidLen} ${circumference}`}
                  strokeDashoffset={0}
                  strokeLinecap="butt"
                  fill="none"
                />
              ) : null}
              {upcomingLen > 0 ? (
                <Circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  stroke={colors.amber}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${upcomingLen} ${circumference}`}
                  strokeDashoffset={-paidLen}
                  strokeLinecap="butt"
                  fill="none"
                />
              ) : null}
              {overdueLen > 0 ? (
                <Circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  stroke={colors.danger}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${overdueLen} ${circumference}`}
                  strokeDashoffset={-(paidLen + upcomingLen)}
                  strokeLinecap="butt"
                  fill="none"
                />
              ) : null}
            </G>
          </Svg>
          <View className="absolute items-center justify-center">
            <Text
              className="text-lg font-bold"
              style={{ color: colors.text, fontVariant: ['tabular-nums'] }}
            >
              {paidPct}%
            </Text>
            <Text className="text-[10px] font-semibold" style={{ color: colors.textMuted }}>
              PAID
            </Text>
          </View>
        </View>

        {/* Legend */}
        <View className="flex-1 gap-2.5">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: colors.emerald }} />
              <Text className="text-xs font-medium" style={{ color: colors.textSecondary }}>
                Paid
              </Text>
            </View>
            <Text
              className="text-xs font-bold"
              style={{ color: colors.text, fontVariant: ['tabular-nums'] }}
            >
              {formatCurrency(paidTotal, currency)}
            </Text>
          </View>

          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: colors.amber }} />
              <Text className="text-xs font-medium" style={{ color: colors.textSecondary }}>
                Upcoming
              </Text>
            </View>
            <Text
              className="text-xs font-bold"
              style={{ color: colors.text, fontVariant: ['tabular-nums'] }}
            >
              {formatCurrency(upcomingTotal, currency)}
            </Text>
          </View>

          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: colors.danger }} />
              <Text className="text-xs font-medium" style={{ color: colors.textSecondary }}>
                Overdue
              </Text>
            </View>
            <Text
              className="text-xs font-bold"
              style={{ color: overdueTotal > 0 ? colors.danger : colors.textMuted, fontVariant: ['tabular-nums'] }}
            >
              {formatCurrency(overdueTotal, currency)}
            </Text>
          </View>
        </View>
      </View>

      {/* Top Bills Horizontal Bar Breakdown */}
      {topBills.length > 0 ? (
        <View
          className="mt-4 gap-2.5 pt-3.5"
          style={{ borderTopWidth: 1, borderTopColor: colors.border }}
        >
          <Text
            className="text-[11px] font-semibold uppercase tracking-widest"
            style={{ color: colors.textMuted }}
          >
            Top Obligations
          </Text>
          {topBills.slice(0, 4).map((bill) => {
            const widthPct = Math.max(8, Math.round((bill.amount / maxBill) * 100));
            return (
              <View key={bill.id}>
                <View className="mb-1 flex-row items-center justify-between">
                  <Text
                    className="flex-1 text-xs font-medium"
                    style={{ color: colors.text }}
                    numberOfLines={1}
                  >
                    {bill.label}
                  </Text>
                  <Text
                    className="ml-2 text-xs font-semibold"
                    style={{ color: colors.textSecondary, fontVariant: ['tabular-nums'] }}
                  >
                    {formatCurrency(bill.amount, currency)}
                  </Text>
                </View>
                <View
                  className="h-1.5 w-full overflow-hidden rounded-full"
                  style={{ backgroundColor: colors.elevated }}
                >
                  <View
                    className="h-full rounded-full"
                    style={{
                      width: `${widthPct}%`,
                      backgroundColor: bill.paid ? colors.emerald : colors.amber,
                    }}
                  />
                </View>
              </View>
            );
          })}
        </View>
      ) : null}
    </Card>
  );
}
