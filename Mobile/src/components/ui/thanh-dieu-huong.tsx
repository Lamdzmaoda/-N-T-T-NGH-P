import type { BottomTabBarProps } from 'expo-router/js-tabs';
import {
  ArrowLeftRight,
  BarChart3,
  LayoutDashboard,
  User,
  Wallet,
  type LucideIcon,
} from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, type as typography } from '@/theme/tokens';

type TabMeta = { label: string; icon: LucideIcon };

const TAB_META: Record<string, TabMeta> = {
  'tong-quan': { label: 'Tổng quan', icon: LayoutDashboard },
  vi: { label: 'Ví', icon: Wallet },
  'giao-dich': { label: 'Giao dịch', icon: ArrowLeftRight },
  'bao-cao': { label: 'Báo cáo', icon: BarChart3 },
  toi: { label: 'Tôi', icon: User },
};

/** Thanh điều hướng dưới 5 mục, bo góc trên 24px giống thiết kế Timo. */
export function ThanhDieuHuong({ state, insets, navigateToTab }: BottomTabBarProps) {
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      {state.routes.map((route, index) => {
        const meta = TAB_META[route.name] ?? TAB_META['tong-quan'];
        const isActive = state.index === index;
        const Icon = meta.icon;

        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={isActive ? { selected: true } : {}}
            accessibilityLabel={meta.label}
            onPress={() => navigateToTab(route.key)}
            style={({ pressed }) => [styles.item, pressed && styles.pressed]}>
            <Icon
              size={22}
              strokeWidth={1.75}
              color={isActive ? colors.primary : colors.onSurfaceVariant}
              fill={isActive ? colors.primary : 'transparent'}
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
    paddingHorizontal: 8,
    paddingTop: 8,
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    shadowColor: '#1D1A23',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.06,
    shadowRadius: 24,
    elevation: 12,
  },
  item: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 4,
  },
  label: {
    ...typography.labelSm,
    color: colors.onSurfaceVariant,
  },
  labelActive: {
    color: colors.primary,
    fontFamily: typography.labelMd.fontFamily,
  },
  pressed: {
    opacity: 0.75,
  },
});
