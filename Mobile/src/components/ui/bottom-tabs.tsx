import type { BottomTabBarProps } from 'expo-router/js-tabs';
import {
  ArrowLeftRight,
  LayoutDashboard,
  PiggyBank,
  User,
  Wallet,
  type LucideIcon,
} from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, type } from '@/theme/tokens';

type TabMeta = { label: string; icon: LucideIcon };

const TAB_META: Record<string, TabMeta> = {
  index: { label: 'Tổng quan', icon: LayoutDashboard },
  wallets: { label: 'Ví', icon: Wallet },
  transactions: { label: 'Giao dịch', icon: ArrowLeftRight },
  savings: { label: 'Tiết kiệm', icon: PiggyBank },
  profile: { label: 'Tôi', icon: User },
};

/** Bottom tab 5 mục, active là pill nền #EFF6FF giống HTML. */
export function BottomTabs({ state, insets, navigateToTab }: BottomTabBarProps) {
  return (
    <View
      style={[
        styles.bar,
        { paddingBottom: Math.max(insets.bottom, 8) },
      ]}>
      {state.routes.map((route, index) => {
        const meta = TAB_META[route.name] ?? TAB_META.index;
        const isActive = state.index === index;
        const Icon = meta.icon;

        const onPress = () => navigateToTab(route.key);

        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={isActive ? { selected: true } : {}}
            accessibilityLabel={meta.label}
            onPress={onPress}
            style={({ pressed }) => [
              styles.item,
              isActive && styles.itemActive,
              pressed && styles.pressed,
            ]}>
            <Icon
              size={20}
              strokeWidth={1.75}
              color={isActive ? colors.primaryDark : colors.muted}
            />
            <Text
              style={[styles.label, isActive && styles.labelActive]}
              numberOfLines={1}>
              {meta.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 4,
    paddingTop: 8,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  item: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 4,
    borderRadius: radius.control,
  },
  itemActive: {
    backgroundColor: colors.primaryTint,
  },
  label: {
    ...type.badge,
    color: colors.muted,
  },
  labelActive: {
    color: colors.primaryDark,
  },
  pressed: {
    opacity: 0.8,
  },
});
