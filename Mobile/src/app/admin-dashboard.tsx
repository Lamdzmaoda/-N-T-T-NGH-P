// Giao diện Quản trị Admin chuẩn Mobile App (Hero card + KPI grid + Charts + Bottom Bar)
import { LinearGradient } from 'expo-linear-gradient';
import { router, type Href } from 'expo-router';
import {
  Activity,
  Database,
  History,
  Home,
  LayoutGrid,
  Lock,
  LogOut,
  MailWarning,
  RefreshCw,
  Server,
  ShieldCheck,
  Tag,
  TrendingDown,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
  type LucideIcon,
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
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, {
  Circle,
  Line,
  Polyline,
  Rect,
  Text as SvgText,
} from 'react-native-svg';
import Toast from 'react-native-toast-message';

import { getErrorMessage } from '@/lib/errorHandler';
import { adminService } from '@/services/adminService';
import { useAuthStore } from '@/stores/useAuthStore';
import type {
  AdminDashboardSummary,
  AdminRegistrationPoint,
  AdminSystemHealth,
  AdminTransactionPoint,
} from '@/types/admin';

const formatMoney = (value?: number) =>
  `${Math.round(value ?? 0).toLocaleString('vi-VN')} đ`;

const formatShortMoney = (value: number) => {
  if (value >= 1_000_000) return `${Math.round(value / 1_000_000)}tr`;
  if (value >= 1_000) return `${Math.round(value / 1_000)}k`;
  return `${Math.round(value)}`;
};

const formatUptime = (seconds?: number) => {
  const s = seconds ?? 0;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h > 0 ? `${h}g ${m}p` : `${m}p`;
};

type KpiItem = {
  label: string;
  value: string;
  hint: string;
  icon: LucideIcon;
  tint: string;
  bg: string;
};

const BOTTOM_NAV: { label: string; icon: LucideIcon; href?: Href; active?: boolean }[] = [
  { label: 'Tổng quan', icon: LayoutGrid, active: true },
  { label: 'Tài khoản', icon: Users, href: '/admin-users' as Href },
  { label: 'Danh mục', icon: Tag, href: '/admin-categories' as Href },
  { label: 'RBAC', icon: ShieldCheck, href: '/admin-rbac' as Href },
  { label: 'Nhật ký', icon: History, href: '/admin-audit-logs' as Href },
];

export default function AdminDashboardScreen() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const signOut = useAuthStore((s) => s.signOut);

  const [summary, setSummary] = useState<AdminDashboardSummary | null>(null);
  const [health, setHealth] = useState<AdminSystemHealth | null>(null);
  const [registrations, setRegistrations] = useState<AdminRegistrationPoint[]>([]);
  const [transactions, setTransactions] = useState<AdminTransactionPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      const [s, h, r, t] = await Promise.all([
        adminService.getDashboardSummary(),
        adminService.getSystemHealth(),
        adminService.getRegistrations(6),
        adminService.getTransactions(6),
      ]);
      setSummary(s);
      setHealth(h);
      setRegistrations(r ?? []);
      setTransactions(t ?? []);
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: getErrorMessage(error, 'Không tải được dữ liệu quản trị'),
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const confirmLogout = () => {
    Alert.alert('Đăng xuất', 'Bạn có chắc muốn đăng xuất khỏi tài khoản Quản trị?', [
      { text: 'Huỷ', style: 'cancel' },
      {
        text: 'Đăng xuất',
        style: 'destructive',
        onPress: async () => {
          await signOut();
          router.replace('/login' as Href);
        },
      },
    ]);
  };

  const kpis: KpiItem[] = [
    {
      label: 'Tổng tài khoản',
      value: `${(summary?.totalUsers ?? 0).toLocaleString('vi-VN')}`,
      hint: `+${summary?.newUsersThisMonth ?? 0} mới tháng này`,
      icon: Users,
      tint: '#1D4ED8',
      bg: '#DBEAFE',
    },
    {
      label: 'Đang hoạt động',
      value: `${(summary?.activeUsers ?? 0).toLocaleString('vi-VN')}`,
      hint: `${summary?.lockedUsers ?? 0} bị khóa`,
      icon: UserCheck,
      tint: '#059669',
      bg: '#D1FAE5',
    },
    {
      label: 'Chưa xác thực',
      value: `${(summary?.unverifiedUsers ?? 0).toLocaleString('vi-VN')}`,
      hint: 'Cần xác thực OTP',
      icon: MailWarning,
      tint: '#D97706',
      bg: '#FEF3C7',
    },
    {
      label: 'Ví hoạt động',
      value: `${(summary?.activeWallets ?? 0).toLocaleString('vi-VN')}`,
      hint: `Tổng ${summary?.totalWallets ?? 0} ví`,
      icon: Wallet,
      tint: '#2563EB',
      bg: '#DBEAFE',
    },
    {
      label: 'Giao dịch tháng',
      value: `${(summary?.transactionsThisMonth ?? 0).toLocaleString('vi-VN')}`,
      hint: `Tổng ${(summary?.totalTransactions ?? 0).toLocaleString('vi-VN')}`,
      icon: TrendingUp,
      tint: '#7C3AED',
      bg: '#EDE9FE',
    },
    {
      label: 'Danh mục mặc định',
      value: `${summary?.defaultCategories ?? 0}`,
      hint: `${summary?.activeDefaultCategories ?? 0} đang hiện`,
      icon: Tag,
      tint: '#0891B2',
      bg: '#CFFAFE',
    },
    {
      label: 'Nhóm chi tiêu',
      value: `${summary?.totalGroups ?? 0}`,
      hint: 'Đang hoạt động',
      icon: Lock,
      tint: '#4F46E5',
      bg: '#E0E7FF',
    },
    {
      label: 'Máy chủ',
      value: health?.status || '—',
      hint: health ? `DB ${health.databaseLatencyMs} ms` : 'Đang kiểm tra',
      icon: Activity,
      tint: health?.status === 'UP' ? '#059669' : '#D97706',
      bg: health?.status === 'UP' ? '#D1FAE5' : '#FEF3C7',
    },
  ];

  const chartWidth = Math.max(width - 60, 260);
  const chartHeight = 165;
  const padLeft = 36;
  const padRight = 14;
  const padTop = 14;
  const padBottom = 26;
  const innerW = chartWidth - padLeft - padRight;
  const innerH = chartHeight - padTop - padBottom;

  const maxReg = Math.max(...registrations.map((p) => p.total), 4);
  const regTotalSum = registrations.reduce((acc, p) => acc + p.total, 0);
  const regPoints = registrations.map((p, i) => {
    const x =
      padLeft +
      (registrations.length > 1 ? (i / (registrations.length - 1)) * innerW : innerW / 2);
    const y = padTop + innerH - (p.total / maxReg) * innerH;
    return { x, y, ...p };
  });
  const polylinePoints = regPoints.map((p) => `${p.x},${p.y}`).join(' ');

  const maxTx = Math.max(
    ...transactions.map((p) => Math.max(Number(p.income) || 0, Number(p.expense) || 0)),
    10_000_000,
  );
  const slotW = transactions.length > 0 ? innerW / transactions.length : innerW;
  const barW = Math.min(Math.max(slotW * 0.24, 6), 14);

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        {/* App Header sạch sẽ */}
        <View style={styles.header}>
          <View>
            <View style={styles.brandRow}>
              <Text style={styles.brand}>MoniQ</Text>
              <View style={styles.adminBadge}>
                <Text style={styles.adminBadgeText}>ADMIN</Text>
              </View>
            </View>
            <Text style={styles.headerSub}>Tổng quan hệ thống</Text>
          </View>
          <View style={styles.headerActions}>
            <Pressable
              accessibilityLabel="Làm mới"
              onPress={() => void load(true)}
              style={styles.headerIconBtn}>
              <RefreshCw size={18} color="#1E293B" />
            </Pressable>
            <Pressable
              accessibilityLabel="Về giao diện người dùng"
              onPress={() => router.replace('/(tabs)?asUser=1' as Href)}
              style={styles.headerIconBtn}>
              <Home size={18} color="#1E293B" />
            </Pressable>
            <Pressable
              accessibilityLabel="Đăng xuất"
              onPress={confirmLogout}
              style={[styles.headerIconBtn, styles.logoutIconBtn]}>
              <LogOut size={18} color="#DC2626" />
            </Pressable>
          </View>
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#1D4ED8" />
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={[
              styles.scroll,
              { paddingBottom: 88 + insets.bottom },
            ]}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} />
            }>
            {/* Hero Card Tổng số dư giống App */}
            <LinearGradient
              colors={['#1D4ED8', '#2563EB', '#3B82F6']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.heroCard}>
              <Text style={styles.heroLabel}>Tổng số dư toàn hệ thống</Text>
              <Text style={styles.heroValue} numberOfLines={1} adjustsFontSizeToFit>
                {formatMoney(summary?.totalWalletBalance)}
              </Text>
              <Text style={styles.heroSub}>Chỉ tính ví được đưa vào tổng</Text>

              <View style={styles.heroDivider} />
              <View style={styles.heroStats}>
                <View style={styles.heroStatItem}>
                  <View style={styles.heroStatHead}>
                    <TrendingUp size={14} color="#86EFAC" />
                    <Text style={styles.heroStatLabel}>Thu tháng này</Text>
                  </View>
                  <Text style={styles.heroStatValue} numberOfLines={1}>
                    {formatMoney(summary?.incomeThisMonth)}
                  </Text>
                </View>
                <View style={styles.heroVertDivider} />
                <View style={styles.heroStatItem}>
                  <View style={styles.heroStatHead}>
                    <TrendingDown size={14} color="#FCA5A5" />
                    <Text style={styles.heroStatLabel}>Chi tháng này</Text>
                  </View>
                  <Text style={styles.heroStatValue} numberOfLines={1}>
                    {formatMoney(summary?.expenseThisMonth)}
                  </Text>
                </View>
              </View>
            </LinearGradient>

            {/* Lưới 8 thẻ KPI gọn gàng */}
            <View style={styles.grid}>
              {kpis.map((item) => (
                <View key={item.label} style={styles.kpiCard}>
                  <View style={styles.kpiTop}>
                    <View style={[styles.kpiIconBox, { backgroundColor: item.bg }]}>
                      <item.icon size={16} color={item.tint} strokeWidth={2} />
                    </View>
                    <Text style={styles.kpiValue} numberOfLines={1}>
                      {item.value}
                    </Text>
                  </View>
                  <Text style={styles.kpiLabel} numberOfLines={1}>
                    {item.label}
                  </Text>
                  <Text style={styles.kpiHint} numberOfLines={1}>
                    {item.hint}
                  </Text>
                </View>
              ))}
            </View>

            {/* Biểu đồ 1: Tài khoản đăng ký */}
            <View style={styles.chartCard}>
              <Text style={styles.chartTitle}>Tài khoản đăng ký</Text>
              <Text style={styles.chartSub}>
                {regTotalSum} tài khoản mới trong {registrations.length || 6} tháng gần nhất
              </Text>
              <Svg width={chartWidth} height={chartHeight}>
                {[0, 0.25, 0.5, 0.75, 1].map((f) => {
                  const y = padTop + innerH - f * innerH;
                  return (
                    <Line
                      key={`rg-${f}`}
                      x1={padLeft}
                      y1={y}
                      x2={chartWidth - padRight}
                      y2={y}
                      stroke="#E2E8F0"
                      strokeDasharray="3,3"
                      strokeWidth={1}
                    />
                  );
                })}
                {[0, 0.25, 0.5, 0.75, 1].map((f) => {
                  const y = padTop + innerH - f * innerH + 4;
                  return (
                    <SvgText
                      key={`rgl-${f}`}
                      x={padLeft - 6}
                      y={y}
                      fontSize={10}
                      fill="#64748B"
                      textAnchor="end">
                      {Math.round(maxReg * f)}
                    </SvgText>
                  );
                })}
                {regPoints.length > 1 ? (
                  <Polyline
                    points={polylinePoints}
                    fill="none"
                    stroke="#1D4ED8"
                    strokeWidth={2.5}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                ) : null}
                {regPoints.map((p) => (
                  <Circle
                    key={`pt-${p.period}`}
                    cx={p.x}
                    cy={p.y}
                    r={4}
                    fill="#FFFFFF"
                    stroke="#1D4ED8"
                    strokeWidth={2}
                  />
                ))}
                {regPoints.map((p) => (
                  <SvgText
                    key={`lbl-${p.period}`}
                    x={p.x}
                    y={chartHeight - 6}
                    fontSize={9}
                    fill="#64748B"
                    textAnchor="middle">
                    {p.period}
                  </SvgText>
                ))}
              </Svg>
            </View>

            {/* Biểu đồ 2: Dòng tiền toàn hệ thống */}
            <View style={styles.chartCard}>
              <Text style={styles.chartTitle}>Dòng tiền toàn hệ thống</Text>
              <Text style={styles.chartSub}>
                Tổng thu và chi theo tháng (không gồm chuyển khoản)
              </Text>
              <Svg width={chartWidth} height={chartHeight}>
                {[0, 0.25, 0.5, 0.75, 1].map((f) => {
                  const y = padTop + innerH - f * innerH;
                  return (
                    <Line
                      key={`tg-${f}`}
                      x1={padLeft}
                      y1={y}
                      x2={chartWidth - padRight}
                      y2={y}
                      stroke="#E2E8F0"
                      strokeDasharray="3,3"
                      strokeWidth={1}
                    />
                  );
                })}
                {[0, 0.25, 0.5, 0.75, 1].map((f) => {
                  const y = padTop + innerH - f * innerH + 4;
                  return (
                    <SvgText
                      key={`tgl-${f}`}
                      x={padLeft - 6}
                      y={y}
                      fontSize={9}
                      fill="#64748B"
                      textAnchor="end">
                      {formatShortMoney(maxTx * f)}
                    </SvgText>
                  );
                })}
                {transactions.map((p, i) => {
                  const centerX = padLeft + slotW * i + slotW / 2;
                  const incH = ((Number(p.income) || 0) / maxTx) * innerH;
                  const expH = ((Number(p.expense) || 0) / maxTx) * innerH;
                  return (
                    <GroupKey key={`bar-${p.period}`}>
                      <Rect
                        x={centerX - barW - 2}
                        y={padTop + innerH - incH}
                        width={barW}
                        height={Math.max(incH, 1)}
                        rx={3}
                        fill="#10B981"
                      />
                      <Rect
                        x={centerX + 2}
                        y={padTop + innerH - expH}
                        width={barW}
                        height={Math.max(expH, 1)}
                        rx={3}
                        fill="#DC2626"
                      />
                      <SvgText
                        x={centerX}
                        y={chartHeight - 6}
                        fontSize={9}
                        fill="#64748B"
                        textAnchor="middle">
                        {p.period}
                      </SvgText>
                    </GroupKey>
                  );
                })}
              </Svg>
              <View style={styles.legendRow}>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: '#10B981' }]} />
                  <Text style={styles.legendText}>Thu nhập</Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: '#DC2626' }]} />
                  <Text style={styles.legendText}>Chi tiêu</Text>
                </View>
              </View>
            </View>

            {/* Chi tiết máy chủ */}
            {health ? (
              <View style={styles.chartCard}>
                <Text style={styles.chartTitle}>Tình trạng máy chủ</Text>
                <View style={styles.healthRow}>
                  <Database size={15} color="#475569" />
                  <Text style={styles.healthText}>
                    Database: {health.databaseUp ? 'Online' : 'Offline'} ({health.databaseLatencyMs} ms)
                  </Text>
                </View>
                <View style={styles.healthRow}>
                  <Server size={15} color="#475569" />
                  <Text style={styles.healthText}>
                    RAM Heap: {health.heapUsedMb.toFixed(1)} / {health.heapMaxMb.toFixed(1)} MB ({health.heapUsagePercent.toFixed(0)}%) · Uptime {formatUptime(health.uptimeSeconds)}
                  </Text>
                </View>
              </View>
            ) : null}
          </ScrollView>
        )}
      </SafeAreaView>

      {/* Thanh Bottom Navigation Bar chuẩn Mobile App */}
      <View
        style={[
          styles.bottomBar,
          { paddingBottom: Math.max(insets.bottom, 10) },
        ]}>
        {BOTTOM_NAV.map((item) => (
          <Pressable
            key={item.label}
            onPress={() => {
              if (item.href) router.push(item.href);
            }}
            style={styles.bottomItem}>
            <item.icon
              size={21}
              color={item.active ? '#1D4ED8' : '#64748B'}
              strokeWidth={item.active ? 2.2 : 1.75}
            />
            <Text
              style={[
                styles.bottomLabel,
                item.active && styles.bottomLabelActive,
              ]}>
              {item.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function GroupKey({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F1F5F9' },
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  brand: { fontSize: 20, fontWeight: '800', color: '#0F172A' },
  adminBadge: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  adminBadgeText: { fontSize: 10, fontWeight: '800', color: '#1D4ED8' },
  headerSub: { fontSize: 12, color: '#64748B', marginTop: 1 },
  headerActions: { flexDirection: 'row', gap: 8 },
  headerIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutIconBtn: { backgroundColor: '#FEF2F2' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: 14, gap: 12 },
  heroCard: {
    borderRadius: 20,
    padding: 18,
    gap: 4,
    shadowColor: '#1D4ED8',
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 4,
  },
  heroLabel: { fontSize: 12, color: 'rgba(255,255,255,0.85)', fontWeight: '600' },
  heroValue: { fontSize: 28, fontWeight: '800', color: '#FFFFFF', marginTop: 2 },
  heroSub: { fontSize: 11, color: 'rgba(255,255,255,0.72)' },
  heroDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.2)',
    marginVertical: 12,
  },
  heroStats: { flexDirection: 'row', alignItems: 'center' },
  heroStatItem: { flex: 1, gap: 3 },
  heroVertDivider: {
    width: 1,
    height: 32,
    backgroundColor: 'rgba(255,255,255,0.2)',
    marginHorizontal: 12,
  },
  heroStatHead: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  heroStatLabel: { fontSize: 11, color: 'rgba(255,255,255,0.85)' },
  heroStatValue: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  kpiCard: {
    width: '48.5%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 13,
    gap: 4,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  kpiTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  kpiIconBox: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiValue: { fontSize: 20, fontWeight: '800', color: '#0F172A' },
  kpiLabel: { fontSize: 12, fontWeight: '600', color: '#334155' },
  kpiHint: { fontSize: 11, color: '#64748B' },
  chartCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 6,
  },
  chartTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  chartSub: { fontSize: 11, color: '#64748B', marginBottom: 4 },
  legendRow: { flexDirection: 'row', justifyContent: 'center', gap: 16, marginTop: 2 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontSize: 11, color: '#475569', fontWeight: '600' },
  healthRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  healthText: { fontSize: 12, color: '#334155', flex: 1 },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingTop: 8,
    paddingHorizontal: 6,
  },
  bottomItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  bottomLabel: { fontSize: 10, fontWeight: '600', color: '#64748B' },
  bottomLabelActive: { color: '#1D4ED8' },
});
