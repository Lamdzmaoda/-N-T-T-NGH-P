// Màn hình Tôi (Hồ sơ cá nhân & Cài đặt)
import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import {
  BarChart3,
  Bell,
  ChevronRight,
  History,
  LayoutDashboard,
  PiggyBank,
  ReceiptText,
  Repeat,
  Server,
  Shield,
  ShieldCheck,
  Sparkles,
  Tag,
  Target,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BouncingPressable } from '@/components/ui/bouncing-pressable';
import { Card } from '@/components/ui/card';
import { ServerAddressModal } from '@/components/ui/server-address-modal';
import { getServerHost } from '@/config/api';
import { useAuthStore } from '@/stores/useAuthStore';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { profileStyles as styles } from '@/styles/profile.styles';
import { colors } from '@/theme/tokens';

type UtilityItem = {
  key: string;
  label: string;
  hint?: string;
  icon: LucideIcon;
  /** Màu nền ô icon tròn 40px (giống HTML). */
  iconBg: string;
  iconFg: string;
  /** Nhãn nhỏ bên phải (ví dụ "AI"). */
  tag?: string;
  href: Href;
};

type SettingItem = {
  key: string;
  label: string;
  hint?: string;
  icon: LucideIcon;
  iconBg: string;
  iconFg: string;
  href?: Href;
};

const UTILITIES: UtilityItem[] = [
  {
    key: 'assistant',
    label: 'Trợ lý MoniQ AI',
    hint: 'Quét hóa đơn & cố vấn',
    icon: Sparkles,
    iconBg: colors.primary,
    iconFg: colors.onPrimary,
    tag: 'AI',
    href: '/assistant',
  },
  {
    key: 'budgets',
    label: 'Ngân sách',
    icon: Target,
    iconBg: colors.secondaryContainer,
    iconFg: colors.onSecondaryContainer,
    href: '/budgets',
  },
  {
    key: 'savings',
    label: 'Tiết kiệm',
    icon: PiggyBank,
    iconBg: colors.successContainer,
    iconFg: colors.onSuccessContainer,
    href: '/savings',
  },
  {
    key: 'debts',
    label: 'Sổ nợ',
    icon: ReceiptText,
    iconBg: colors.tertiaryContainer,
    iconFg: colors.onTertiaryContainer,
    href: '/debts',
  },
  {
    key: 'recurring',
    label: 'Giao dịch định kỳ',
    hint: 'Lịch thu chi tự động',
    icon: Repeat,
    iconBg: colors.onPrimaryContainer,
    iconFg: colors.primary,
    href: '/recurring' as Href,
  },
  {
    key: 'categories',
    label: 'Quản lý danh mục',
    hint: 'Thêm, sửa, xóa danh mục thu chi',
    icon: Tag,
    iconBg: colors.secondaryContainer,
    iconFg: colors.onSecondaryContainer,
    href: '/categories' as Href,
  },
  {
    key: 'reports',
    label: 'Báo cáo',
    icon: BarChart3,
    iconBg: colors.tertiaryContainer,
    iconFg: colors.onTertiaryContainer,
    href: '/reports',
  },
];

const ADMIN_ITEMS: UtilityItem[] = [
  {
    key: 'admin-dashboard',
    label: 'Tổng quan hệ thống',
    hint: 'Số liệu & tình trạng máy chủ',
    icon: LayoutDashboard,
    iconBg: colors.primary,
    iconFg: colors.onPrimary,
    tag: 'ADMIN',
    href: '/admin-dashboard' as Href,
  },
  {
    key: 'admin-users',
    label: 'Quản lý người dùng',
    hint: 'Khóa/mở khóa, gửi OTP reset',
    icon: Users,
    iconBg: colors.secondaryContainer,
    iconFg: colors.onSecondaryContainer,
    href: '/admin-users' as Href,
  },
  {
    key: 'admin-categories',
    label: 'Danh mục mặc định',
    hint: 'Thêm, sửa, ẩn/hiện danh mục hệ thống',
    icon: Tag,
    iconBg: colors.tertiaryContainer,
    iconFg: colors.onTertiaryContainer,
    href: '/admin-categories' as Href,
  },
  {
    key: 'admin-rbac',
    label: 'Vai trò & Quyền (RBAC)',
    hint: 'Quản trị roles & permissions',
    icon: Shield,
    iconBg: colors.successContainer,
    iconFg: colors.onSuccessContainer,
    href: '/admin-rbac' as Href,
  },
  {
    key: 'admin-audit-logs',
    label: 'Nhật ký hoạt động',
    hint: 'Lịch sử thao tác quản trị',
    icon: History,
    iconBg: colors.surfaceContainerHigh,
    iconFg: colors.onSurfaceVariant,
    href: '/admin-audit-logs' as Href,
  },
];

const SETTINGS: SettingItem[] = [
  {
    key: 'personal-info',
    label: 'Thông tin cá nhân',
    hint: 'Họ tên, số điện thoại, ảnh đại diện',
    icon: UserRound,
    iconBg: colors.secondaryContainer,
    iconFg: colors.onSecondaryContainer,
    href: '/personal-info',
  },
  {
    key: 'notifications',
    label: 'Thông báo',
    hint: 'Cảnh báo và nhắc nhở',
    icon: Bell,
    iconBg: colors.tertiaryContainer,
    iconFg: colors.onTertiaryContainer,
    href: '/notifications',
  },
  {
    key: 'security',
    label: 'Bảo mật & mật khẩu',
    hint: 'Đổi mật khẩu đăng nhập',
    icon: ShieldCheck,
    iconBg: colors.successContainer,
    iconFg: colors.onSuccessContainer,
    href: { pathname: '/personal-info', params: { focus: 'password' } },
  },
  {
    key: 'server',
    label: 'Máy chủ kết nối',
    icon: Server,
    iconBg: colors.surfaceContainerHigh,
    iconFg: colors.onSurfaceVariant,
  },
];

export default function ProfileScreen() {
  const user = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);
  const unreadCount = useNotificationStore((s) => s.unreadCount);
  const [serverModalOpen, setServerModalOpen] = useState(false);

  const displayName = user?.full_name?.trim() || user?.username || 'Người dùng';
  const initial = displayName.charAt(0).toUpperCase();
  const avatarUrl = user?.avatarUrl ?? null;
  const isAdmin =
    user?.roles?.some((r) => r.name?.toUpperCase() === 'ADMIN') ?? false;

  const open = (href: Href) => router.push(href);

  const onLogout = () => {    Alert.alert('Đăng xuất', 'Bạn có chắc muốn đăng xuất khỏi MoniQ?', [
      { text: 'Huỷ', style: 'cancel' },
      {
        text: 'Đăng xuất',
        style: 'destructive',
        onPress: async () => {
          await signOut();
          router.replace('/login');
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Tôi & Tiện ích</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={unreadCount > 0 ? 'Thông báo chưa đọc' : 'Thông báo'}
          onPress={() => open('/notifications')}
          style={({ pressed }) => [styles.headerBell, pressed && styles.pressed]}>
          <Bell size={22} color={colors.onSurface} strokeWidth={1.75} />
          {unreadCount > 0 ? <View style={styles.bellDot} /> : null}
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Thẻ tóm tắt người dùng → Thông tin cá nhân */}
        <BouncingPressable
          accessibilityRole="button"
          accessibilityLabel="Mở thông tin cá nhân"
          onPress={() => open('/personal-info')}
          scaleTo={0.97}>
          <Card style={styles.profileCard}>
            <View style={styles.avatar}>
              {avatarUrl ? (
                <Image source={avatarUrl} style={styles.avatarImage} contentFit="cover" />
              ) : (
                <Text style={styles.avatarText}>{initial}</Text>
              )}
            </View>
            <View style={styles.identity}>
              <Text style={styles.name} numberOfLines={1}>
                {displayName}
              </Text>
              <Text style={styles.email} numberOfLines={1}>
                {user?.email ?? 'user@moniq.vn'}
              </Text>
            </View>
            <View style={styles.identityRight}>
              <View style={styles.proBadge}>
                <Text style={styles.proBadgeText}>PRO</Text>
              </View>
              <ChevronRight size={20} color={colors.onSurfaceVariant} strokeWidth={1.75} />
            </View>
          </Card>
        </BouncingPressable>

        {/* Mẹo tài chính */}
        <View style={styles.tipCard}>
          <View style={styles.tipHeader}>
            <Sparkles size={20} color={colors.primary} strokeWidth={1.75} />
            <Text style={styles.tipTitle}>Mẹo tài chính</Text>
          </View>
          <Text style={styles.tipText}>
            Bạn đã tiết kiệm tốt hơn 12% so với tháng trước!
          </Text>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="Xem phân tích chi tiêu"
            onPress={() => open('/reports')}
            style={({ pressed }) => pressed && styles.pressed}>
            <Text style={styles.tipLink}>Xem phân tích ›</Text>
          </Pressable>
        </View>

        {/* Kế hoạch & phân tích */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Kế hoạch & phân tích</Text>
          <Card padded={false} style={styles.menuCard}>
            {UTILITIES.map((item, index) => (
              <BouncingPressable
                key={item.key}
                accessibilityRole="button"
                accessibilityLabel={item.label}
                onPress={() => open(item.href)}
                scaleTo={0.97}
                style={[styles.menuRow, index > 0 && styles.rowDivider]}>
                <View style={[styles.iconCircle, { backgroundColor: item.iconBg }]}>
                  <item.icon size={20} color={item.iconFg} strokeWidth={1.75} />
                </View>
                <View style={styles.menuInfo}>
                  <Text style={styles.menuText} numberOfLines={1}>
                    {item.label}
                  </Text>
                  {item.hint ? (
                    <Text style={styles.menuHint} numberOfLines={1}>
                      {item.hint}
                    </Text>
                  ) : null}
                </View>
                {item.tag ? (
                  <View style={[styles.pill, { backgroundColor: colors.secondaryContainer }]}>
                    <Text style={styles.pillText}>{item.tag}</Text>
                  </View>
                ) : null}
                <ChevronRight size={20} color={colors.onSurfaceVariant} strokeWidth={1.75} />
              </BouncingPressable>
            ))}
          </Card>
        </View>

        {/* Quản trị hệ thống (chỉ hiển thị cho tài khoản ADMIN) */}
        {isAdmin ? (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Quản trị hệ thống</Text>
            <Card padded={false} style={styles.menuCard}>
              {ADMIN_ITEMS.map((item, index) => (
                <BouncingPressable
                  key={item.key}
                  accessibilityRole="button"
                  accessibilityLabel={item.label}
                  onPress={() => open(item.href)}
                  scaleTo={0.97}
                  style={[styles.menuRow, index > 0 && styles.rowDivider]}>
                  <View style={[styles.iconCircle, { backgroundColor: item.iconBg }]}>
                    <item.icon size={20} color={item.iconFg} strokeWidth={1.75} />
                  </View>
                  <View style={styles.menuInfo}>
                    <Text style={styles.menuText} numberOfLines={1}>
                      {item.label}
                    </Text>
                    {item.hint ? (
                      <Text style={styles.menuHint} numberOfLines={1}>
                        {item.hint}
                      </Text>
                    ) : null}
                  </View>
                  {item.tag ? (
                    <View style={[styles.pill, { backgroundColor: colors.secondaryContainer }]}>
                      <Text style={styles.pillText}>{item.tag}</Text>
                    </View>
                  ) : null}
                  <ChevronRight size={20} color={colors.onSurfaceVariant} strokeWidth={1.75} />
                </BouncingPressable>
              ))}
            </Card>
          </View>
        ) : null}

        {/* Cài đặt tài khoản */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Cài đặt</Text>
          <Card padded={false} style={styles.menuCard}>
            {SETTINGS.map((item, index) => (
              <BouncingPressable
                key={item.key}
                accessibilityRole="button"
                accessibilityLabel={item.label}
                onPress={() => {
                  if (item.key === 'server') {
                    setServerModalOpen(true);
                    return;
                  }
                  if (item.href) open(item.href);
                }}
                scaleTo={0.97}
                style={[styles.menuRow, index > 0 && styles.rowDivider]}>
                <View style={[styles.iconCircle, { backgroundColor: item.iconBg }]}>
                  <item.icon size={20} color={item.iconFg} strokeWidth={1.75} />
                </View>
                <View style={styles.menuInfo}>
                  <Text style={styles.menuText} numberOfLines={1}>
                    {item.label}
                  </Text>
                  {item.hint || item.key === 'server' ? (
                    <Text style={styles.menuHint} numberOfLines={1}>
                      {item.key === 'server'
                        ? `Đang dùng ${getServerHost()}`
                        : item.hint}
                    </Text>
                  ) : null}
                </View>
                {item.key === 'notifications' && unreadCount > 0 ? (
                  <View style={styles.unreadPill}>
                    <Text style={styles.unreadPillText}>{unreadCount}</Text>
                  </View>
                ) : null}
                <ChevronRight size={20} color={colors.onSurfaceVariant} strokeWidth={1.75} />
              </BouncingPressable>
            ))}
          </Card>
        </View>

        <BouncingPressable
          accessibilityRole="button"
          accessibilityLabel="Đăng xuất"
          onPress={onLogout}
          scaleTo={0.96}
          rippleColor="rgba(220, 38, 38, 0.14)"
          style={styles.logout}>
          <Text style={styles.logoutText}>Đăng xuất</Text>
        </BouncingPressable>
      </ScrollView>

      <ServerAddressModal
        visible={serverModalOpen}
        onClose={() => setServerModalOpen(false)}
      />
    </SafeAreaView>
  );
}
