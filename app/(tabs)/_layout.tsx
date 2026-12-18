import React from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Tabs, usePathname } from 'expo-router';
import { Home, Calendar, CheckSquare, Wallet, Settings } from 'lucide-react-native';
import { FloatingQuickAdd } from '@/components/ui/FloatingQuickAdd';
import { useAppTheme } from '@/constants/theme';

function TabIconWrap({
  focused,
  tintBg,
  children,
}: {
  focused: boolean;
  tintBg: string;
  children: React.ReactNode;
}) {
  return (
    <View
      className="h-8 w-12 items-center justify-center rounded-full"
      style={{ backgroundColor: focused ? tintBg : 'transparent' }}
    >
      {children}
    </View>
  );
}

export default function TabsLayout() {
  const { colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const tabBarHeight = 68 + insets.bottom;
  const tabBarPaddingBottom = 10 + insets.bottom;
  const hideFab = pathname.includes('/settings');

  return (
    <View className="flex-1" style={{ backgroundColor: colors.background }}>
      <Tabs
        screenOptions={{
          headerShown: false,
          lazy: false,
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            borderTopWidth: 1,
            height: tabBarHeight,
            paddingBottom: tabBarPaddingBottom,
            paddingTop: 8,
            ...(isDark
              ? {}
              : {
                  shadowColor: '#0A161F',
                  shadowOffset: { width: 0, height: -2 },
                  shadowOpacity: 0.05,
                  shadowRadius: 8,
                  elevation: 4,
                }),
          },
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '600',
            marginTop: 2,
          },
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textMuted,
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Home',
            tabBarIcon: ({ color, focused }: { color: unknown; focused: boolean }) => (
              <TabIconWrap focused={focused} tintBg={colors.primaryTint}>
                <Home size={20} color={String(color)} />
              </TabIconWrap>
            ),
          }}
        />
        <Tabs.Screen
          name="calendar"
          options={{
            title: 'Calendar',
            tabBarIcon: ({ color, focused }: { color: unknown; focused: boolean }) => (
              <TabIconWrap focused={focused} tintBg={colors.primaryTint}>
                <Calendar size={20} color={String(color)} />
              </TabIconWrap>
            ),
          }}
        />
        <Tabs.Screen
          name="tasks"
          options={{
            title: 'Tasks',
            tabBarIcon: ({ color, focused }: { color: unknown; focused: boolean }) => (
              <TabIconWrap focused={focused} tintBg={colors.primaryTint}>
                <CheckSquare size={20} color={String(color)} />
              </TabIconWrap>
            ),
          }}
        />
        <Tabs.Screen
          name="payments"
          options={{
            title: 'Payments',
            tabBarIcon: ({ color, focused }: { color: unknown; focused: boolean }) => (
              <TabIconWrap focused={focused} tintBg={colors.primaryTint}>
                <Wallet size={20} color={String(color)} />
              </TabIconWrap>
            ),
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: 'Settings',
            tabBarIcon: ({ color, focused }: { color: unknown; focused: boolean }) => (
              <TabIconWrap focused={focused} tintBg={colors.primaryTint}>
                <Settings size={20} color={String(color)} />
              </TabIconWrap>
            ),
          }}
        />
      </Tabs>
      {!hideFab ? <FloatingQuickAdd /> : null}
    </View>
  );
}
