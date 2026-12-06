import { router, type Href } from 'expo-router';
import {
  Bell,
  Bot,
  ChevronRight,
  Receipt,
  Target,
  type LucideIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppBar } from '@/components/ui/app-bar';
import { Card } from '@/components/ui/card';
import { IconChip } from '@/components/ui/icon-chip';
import { groupDigits } from '@/lib/format';
import { useAnalyticsStore } from '@/stores/useAnalyticsStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { useWalletStore } from '@/stores/useWalletStore';
import { profileStyles as styles } from '@/styles/profile.styles';
import { colors } from '@/theme/tokens';

type MenuItem = {
  key: string;
  label: string;
  hint: string;
  icon: LucideIcon;
  tone: 'primary' | 'success' | 'warning' | 'purple' | 'danger';
  href: Href;
};

const MENU: MenuItem[] = [
  {
    key: 'budgets',
    label: 'Ngân sách',
    hint: 'Hạn mức chi tiêu tháng',
    icon: Target,
    tone: 'primary',
    href: '/budgets',
  },
  {
    key: 'reports',
    label: 'Báo cáo',
    hint: 'Phân tích thu chi',
    icon: Receipt,
    tone: 'success',
    href: '/reports',
  },
  {
    key: 'notifications',
    label: 'Thông báo',
    hint: 'Cảnh báo và nhắc nhở',
    icon: Bell,
    tone: 'warning',
    href: '/notifications',
  },
  {
    key: 'assistant',
    label: 'Trợ lý PFT AI',
    hint: 'Hỏi đáp về tài chính',
    icon: Bot,
    tone: 'purple',
    href: '/assistant',
  },
];

export default function ProfileScreen() {
  const user = useAuthStore((s) => s.user);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const signOut = useAuthStore((s) => s.signOut);
  const totalBalance = useWalletStore((s) => s.totalBalance);
  const summary = useAnalyticsStore((s) => s.summary);
  const unreadCount = useNotificationStore((s) => s.unreadCount);

  const [fullName, setFullName] = useState(user?.full_name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [twoFactor, setTwoFactor] = useState(true);
  const [saving, setSaving] = useState(false);

  const displayName = user?.full_name?.trim() || user?.username || 'Người dùng';
  const initial = displayName.charAt(0).toUpperCase();

  const open = (href: Href) => router.push(href);

  const onSave = async () => {
    if (!fullName.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập họ và tên.');
      return;
    }
    setSaving(true);
    try {
      await updateProfile({ full_name: fullName.trim(), phone: phone.trim() });
    } catch {
      // Store đã hiển thị toast lỗi.
    } finally {
      setSaving(false);
    }
  };

  const onLogout = () => {
    Alert.alert('Đăng xuất', 'Bạn có chắc muốn đăng xuất khỏi PFT?', [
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
      <AppBar
        title="Tài khoản"
        initial={initial}
        unread={unreadCount > 0}
        onBellPress={() => open('/notifications')}
      />

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Card style={styles.identity}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
          <View style={styles.identityInfo}>
            <Text style={styles.name} numberOfLines={1}>
              {displayName}
            </Text>
            <Text style={styles.email} numberOfLines={1}>
              {user?.email ?? 'user@pft.vn'}
            </Text>
          </View>
          <View style={styles.proBadge}>
            <Text style={styles.proBadgeText}>PRO</Text>
          </View>
        </Card>

        <View style={styles.statsRow}>
          <Card style={styles.statCard}>
            <Text style={styles.statLabel}>Tổng tài sản</Text>
            <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
              {groupDigits(totalBalance?.totalBalance ?? 72530000)}{' '}
              <Text style={styles.statCurrency}>₫</Text>
            </Text>
            <Text style={styles.statTrend}>↑ +8,2%</Text>
          </Card>
          <Card style={styles.statCard}>
            <Text style={styles.statLabel}>Thu nhập</Text>
            <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
              {groupDigits(summary?.totalIncome ?? 18500000)}{' '}
              <Text style={styles.statCurrency}>₫</Text>
            </Text>
            <Text style={styles.statTrend}>↑ +8,0%</Text>
          </Card>
        </View>

        <Card style={styles.formCard}>
          <Text style={styles.sectionTitle}>Thông tin cá nhân</Text>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Họ và tên</Text>
            <TextInput
              value={fullName}
              onChangeText={setFullName}
              placeholder="Nguyễn Văn Nam"
              placeholderTextColor={colors.faint}
              style={styles.input}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Email</Text>
            <TextInput
              value={user?.email ?? ''}
              editable={false}
              style={[styles.input, { color: colors.muted }]}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Điện thoại</Text>
            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder="0912 345 678"
              placeholderTextColor={colors.faint}
              keyboardType="phone-pad"
              style={styles.input}
            />
          </View>

          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Xác thực 2 bước (2FA)</Text>
            <Switch
              value={twoFactor}
              onValueChange={setTwoFactor}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={colors.surface}
            />
          </View>

          <Pressable
            disabled={saving}
            onPress={() => void onSave()}
            style={({ pressed }) => [
              styles.saveButton,
              (pressed || saving) && styles.pressed,
              saving && { opacity: 0.6 },
            ]}>
            <Text style={styles.saveButtonText}>
              {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
            </Text>
          </Pressable>
        </Card>

        <Card padded={false} style={styles.menuCard}>
          {MENU.map((item, index) => (
            <Pressable
              key={item.key}
              onPress={() => open(item.href)}
              style={[styles.menuRow, index === 0 && styles.menuRowFirst, { paddingHorizontal: 16 }]}>
              <IconChip icon={item.icon} tone={item.tone} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.menuText}>{item.label}</Text>
                <Text style={styles.menuHint}>{item.hint}</Text>
              </View>
              <ChevronRight size={18} color={colors.faint} strokeWidth={1.75} />
            </Pressable>
          ))}
        </Card>

        <Pressable
          onPress={onLogout}
          style={({ pressed }) => [styles.logout, pressed && styles.pressed]}>
          <Text style={styles.logoutText}>Đăng xuất</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
