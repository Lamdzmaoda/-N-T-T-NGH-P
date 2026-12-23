// Màn hình Nhật ký hoạt động quản trị (Admin Audit Log)
import { router } from 'expo-router';
import { ArrowLeft, History, Search } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
import type { AdminAuditLogItem } from '@/types/admin';

const formatTime = (iso?: string) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('vi-VN');
};

export default function AdminAuditLogsScreen() {
  const [logs, setLogs] = useState<AdminAuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [keyword, setKeyword] = useState('');

  const load = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) setRefreshing(true);
        else setLoading(true);
        const page = await adminService.getAuditLogs({
          keyword: keyword.trim() || undefined,
          page: 0,
          size: 30,
        });
        setLogs(page?.content ?? []);
      } catch (error) {
        Toast.show({
          type: 'error',
          text1: getErrorMessage(error, 'Không tải được nhật ký hoạt động'),
        });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [keyword],
  );

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <ArrowLeft size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.title}>Nhật ký hoạt động</Text>
        <View style={{ width: 34 }} />
      </View>

      <View style={styles.searchWrap}>
        <Search size={18} color={colors.onSurfaceVariant} />
        <TextInput
          style={styles.searchInput}
          value={keyword}
          onChangeText={setKeyword}
          placeholder="Tìm action, người thực hiện, đối tượng..."
          placeholderTextColor={colors.outline}
          returnKeyType="search"
          onSubmitEditing={() => void load()}
        />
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
          {logs.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Text style={styles.emptyText}>Chưa có bản ghi nhật ký nào.</Text>
            </Card>
          ) : (
            logs.map((log) => (
              <Card key={log.id} style={styles.card}>
                <View style={styles.rowTop}>
                  <History size={16} color={colors.primary} />
                  <Text style={styles.action}>{log.action}</Text>
                </View>
                <Text style={styles.line}>
                  Người thực hiện: {log.actorUsername || log.actorEmail || 'Hệ thống'}
                </Text>
                {log.targetLabel || log.targetType ? (
                  <Text style={styles.line}>
                    Đối tượng: {log.targetType || ''} {log.targetLabel || log.targetId || ''}
                  </Text>
                ) : null}
                {log.detail ? <Text style={styles.detail}>{log.detail}</Text> : null}
                <Text style={styles.time}>{formatTime(log.create_at)}</Text>
              </Card>
            ))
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
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { padding: 16, gap: 10, paddingBottom: 32 },
  emptyCard: { padding: 24, alignItems: 'center' },
  emptyText: { color: colors.onSurfaceVariant },
  card: { padding: 14, gap: 4 },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 },
  action: { fontSize: 14, fontWeight: '700', color: colors.primary },
  line: { fontSize: 13, color: colors.onSurface },
  detail: { fontSize: 12, color: colors.onSurfaceVariant, marginTop: 2 },
  time: { fontSize: 11, color: colors.outline, marginTop: 4 },
});
