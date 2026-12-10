// Màn hình Tôi (Hồ sơ cá nhân & Cài đặt)
import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import {
  BarChart3,
  Bell,
  ChevronRight,
  PiggyBank,
  ReceiptText,
  ShieldCheck,
  Sparkles,
  Target,
  UserRound,
  type LucideIcon,
} from 'lucide-react-native';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card } from '@/components/ui/card';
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
  href: Href;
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
    key: 'reports',
    label: 'Báo cáo',
    icon: BarChart3,
    iconBg: colors.tertiaryContainer,
    iconFg: colors.onTertiaryContainer,
    href: '/reports',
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
];

export default function ProfileScreen() {
  const user = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);
  const unreadCount = useNotificationStore((s) => s.unreadCount);

  const displayName = user?.full_name?.trim() || user?.username || 'Người dùng';
  const initial = displayName.charAt(0).toUpperCase();
  const avatarUrl = user?.avatarUrl ?? null;

  const open = (href: Href) => router.push(href);

  const onLogout = () => {
    Alert.alert('Đăng xuất', 'Bạn có chắc muốn đăng xuất khỏi MoniQ?', [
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
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Mở thông tin cá nhân"
          onPress={() => open('/personal-info')}
          style={({ pressed }) => pressed && styles.pressed}>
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
        </Pressable>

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
              <Pressable
                key={item.key}
                accessibilityRole="button"
                accessibilityLabel={item.label}
                onPress={() => open(item.href)}
                style={({ pressed }) => [
                  styles.menuRow,
                  index > 0 && styles.rowDivider,
                  pressed && styles.pressed,
                ]}>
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
              </Pressable>
            ))}
          </Card>
        </View>

        {/* Cài đặt tài khoản */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Cài đặt</Text>
          <Card padded={false} style={styles.menuCard}>
            {SETTINGS.map((item, index) => (
              <Pressable
                key={item.key}
                accessibilityRole="button"
                accessibilityLabel={item.label}
                onPress={() => open(item.href)}
                style={({ pressed }) => [
                  styles.menuRow,
                  index > 0 && styles.rowDivider,
                  pressed && styles.pressed,
                ]}>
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
                {item.key === 'notifications' && unreadCount > 0 ? (
                  <View style={styles.unreadPill}>
                    <Text style={styles.unreadPillText}>{unreadCount}</Text>
                  </View>
                ) : null}
                <ChevronRight size={20} color={colors.onSurfaceVariant} strokeWidth={1.75} />
              </Pressable>
            ))}
          </Card>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Đăng xuất"
          onPress={onLogout}
          style={({ pressed }) => [styles.logout, pressed && styles.pressed]}>
          <Text style={styles.logoutText}>Đăng xuất</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
