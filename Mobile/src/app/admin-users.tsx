// Màn hình Quản lý người dùng (Admin)
import { router } from 'expo-router';
import {
  ArrowLeft,
  KeyRound,
  Lock,
  Search,
  Unlock,
} from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';

import { Card } from '@/components/ui/card';
import { getErrorMessage } from '@/lib/errorHandler';
import { adminService } from '@/services/adminService';
import { colors } from '@/theme/tokens';
import type { AdminUserItem } from '@/types/admin';

type StatusFilter = 'ALL' | 'ACTIVE' | 'LOCKED';

export default function AdminUsersScreen() {
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [filter, setFilter] = useState<StatusFilter>('ALL');

  const load = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) setRefreshing(true);
        else setLoading(true);
        const page = await adminService.getAdminUsers({
          keyword: keyword.trim() || undefined,
          status: filter === 'ALL' ? undefined : filter === 'ACTIVE',
          page: 0,
          size: 30,
        });
        setUsers(page?.content ?? []);
      } catch (error) {
        Toast.show({
          type: 'error',
          text1: getErrorMessage(error, 'Không tải được danh sách người dùng'),
        });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [keyword, filter],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const toggleStatus = (u: AdminUserItem) => {
    const nextActive = !u.isActive;
    Alert.alert(
      nextActive ? 'Mở khóa tài khoản' : 'Khóa tài khoản',
      `Bạn chắc muốn ${nextActive ? 'mở khóa' : 'khóa'} tài khoản "${u.username}"?`,
      [
        { text: 'Huỷ', style: 'cancel' },
        {
          text: 'Xác nhận',
          onPress: async () => {
            try {
              await adminService.updateAdminUserStatus(u.id, nextActive);
              Toast.show({
                type: 'success',
                text1: nextActive ? 'Đã mở khóa tài khoản' : 'Đã khóa tài khoản',
              });
              await load(true);
            } catch (error) {
              Alert.alert('Lỗi', getErrorMessage(error, 'Không thể cập nhật trạng thái'));
            }
          },
        },
      ],
    );
  };

  const resetPassword = (u: AdminUserItem) => {
    Alert.alert(
      'Đặt lại mật khẩu',
      `Gửi OTP đặt lại mật khẩu tới email ${u.email}?`,
      [
        { text: 'Huỷ', style: 'cancel' },
        {
          text: 'Gửi OTP',
          onPress: async () => {
            try {
              const msg = await adminService.resetAdminUserPassword(u.id);
              Toast.show({ type: 'success', text1: msg });
            } catch (error) {
              Alert.alert('Lỗi', getErrorMessage(error, 'Không gửi được OTP'));
            }
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <ArrowLeft size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.title}>Quản lý người dùng</Text>
        <View style={{ width: 34 }} />
      </View>

      <View style={styles.searchWrap}>
        <Search size={18} color={colors.onSurfaceVariant} />
        <TextInput
          style={styles.searchInput}
          value={keyword}
          onChangeText={setKeyword}
          placeholder="Tìm username, email, họ tên..."
          placeholderTextColor={colors.outline}
          returnKeyType="search"
          onSubmitEditing={() => void load()}
        />
      </View>

      <View style={styles.tabs}>
        {(
          [
            { key: 'ALL', label: 'Tất cả' },
            { key: 'ACTIVE', label: 'Hoạt động' },
            { key: 'LOCKED', label: 'Đã khóa' },
          ] as { key: StatusFilter; label: string }[]
        ).map((t) => (
          <Pressable
            key={t.key}
            onPress={() => setFilter(t.key)}
            style={[styles.tabBtn, filter === t.key && styles.tabBtnActive]}>
            <Text style={[styles.tabText, filter === t.key && styles.tabTextActive]}>
              {t.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} />
          }>
          {users.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Text style={styles.emptyText}>Không có người dùng phù hợp.</Text>
            </Card>
          ) : (
            users.map((u) => {
              const roleNames = (u.roles ?? []).map((r) => r.name).join(', ') || 'USER';
              return (
                <Card key={u.id} style={styles.card}>
                  <View style={styles.rowTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.name}>{u.full_name || u.username}</Text>
                      <Text style={styles.sub}>{u.email}</Text>
                      <Text style={styles.meta}>
                        @{u.username} · {roleNames} · {u.provider || 'NORMAL'}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.badge,
                        { backgroundColor: u.isActive ? '#DCFCE7' : '#FEE2E2' },
                      ]}>
                      <Text
                        style={[
                          styles.badgeText,
                          { color: u.isActive ? '#166534' : '#991B1B' },
                        ]}>
                        {u.isActive ? 'Hoạt động' : 'Đã khóa'}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.actions}>
                    <Pressable onPress={() => toggleStatus(u)} style={styles.actionBtn}>
                      {u.isActive ? (
                        <Lock size={15} color="#DC2626" />
                      ) : (
                        <Unlock size={15} color="#059669" />
                      )}
                      <Text
                        style={[
                          styles.actionText,
                          { color: u.isActive ? '#DC2626' : '#059669' },
                        ]}>
                        {u.isActive ? 'Khóa' : 'Mở khóa'}
                      </Text>
                    </Pressable>
                    <Pressable onPress={() => resetPassword(u)} style={styles.actionBtn}>
                      <KeyRound size={15} color={colors.primary} />
                      <Text style={[styles.actionText, { color: colors.primary }]}>
                        Gửi OTP mật khẩu
                      </Text>
                    </Pressable>
                  </View>
                </Card>
              );
            })
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  iconBtn: { padding: 6 },
  title: { fontSize: 18, fontWeight: '700', color: colors.onSurface },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: colors.surfaceContainerHigh,
  },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 14, color: colors.onSurface },
  tabs: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginBottom: 10 },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: colors.surfaceContainerHigh,
    alignItems: 'center',
  },
  tabBtnActive: { backgroundColor: colors.primary },
  tabText: { fontSize: 13, fontWeight: '600', color: colors.onSurfaceVariant },
  tabTextActive: { color: colors.onPrimary },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { padding: 16, gap: 10, paddingBottom: 32 },
  emptyCard: { padding: 24, alignItems: 'center' },
  emptyText: { color: colors.onSurfaceVariant },
  card: { padding: 14, gap: 10 },
  rowTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  name: { fontSize: 15, fontWeight: '700', color: colors.onSurface },
  sub: { fontSize: 13, color: colors.onSurfaceVariant, marginTop: 2 },
  meta: { fontSize: 11, color: colors.outline, marginTop: 4 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  actions: {
    flexDirection: 'row',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
    paddingTop: 10,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: colors.surfaceContainerHigh,
  },
  actionText: { fontSize: 12, fontWeight: '600' },
});
