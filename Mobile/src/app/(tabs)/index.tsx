// Màn hình Tổng quan (Trang chủ)
import { router, type Href } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  Bell,
  ChartPie,
  PiggyBank,
  ReceiptText,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BarChart, type CashFlowPoint } from '@/components/ui/bar-chart';
import { BouncingPressable } from '@/components/ui/bouncing-pressable';
import { Card } from '@/components/ui/card';
import { AvatarMenuButton } from '@/components/ui/avatar-menu-button';
import { NganKeoThongBao } from '@/components/ui/ngan-keo-thong-bao';
import { formatCompactVnd, formatVnd } from '@/lib/format';
import { useAnalyticsStore } from '@/stores/useAnalyticsStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { useWalletStore } from '@/stores/useWalletStore';
import { dashboardStyles as styles } from '@/styles/dashboard.styles';
import { colors } from '@/theme/tokens';

/** Màu chấm danh mục theo đúng thứ tự trong file thiết kế. */
const CATEGORY_COLORS = [colors.primary, colors.success, colors.tertiary, colors.secondary, colors.error];

const FALLBACK_CASH_FLOW: CashFlowPoint[] = [
  { label: 'T7', income: 64, expense: 46 },
  { label: 'T8', income: 72, expense: 52 },
  { label: 'T9', income: 68, expense: 58 },
  { label: 'T10', income: 76, expense: 44 },
  { label: 'T11', income: 74, expense: 48 },
  { label: 'T12', income: 88, expense: 47 },
];

const FALLBACK_CATEGORIES = [
  { name: 'Ăn uống', amount: 3158000, percent: 32 },
  { name: 'Mua sắm', amount: 1776600, percent: 18 },
  { name: 'Hóa đơn', amount: 1480500, percent: 15 },
  { name: 'Di chuyển', amount: 1184400, percent: 12 },
  { name: 'Khác', amount: 2270500, percent: 23 },
];

type QuickAction = {
  label: string;
  icon: LucideIcon;
  bg: string;
  fg: string;
  href: Href;
};

const QUICK_ACTIONS: QuickAction[] = [
  { label: 'Tiết kiệm', icon: PiggyBank, bg: colors.secondaryContainer, fg: colors.primary, href: '/savings' },
  { label: 'Ngân sách', icon: ChartPie, bg: colors.secondaryContainer, fg: colors.primary, href: '/budgets' },
  { label: 'Sổ nợ', icon: ReceiptText, bg: colors.tertiaryContainer, fg: colors.onTertiaryContainer, href: '/debts' },
  { label: 'Báo cáo', icon: BarChart3, bg: colors.successContainer, fg: colors.onSuccessContainer, href: '/reports' },
];

function greetingFor(hour: number) {
  if (hour < 11) return 'Chào buổi sáng';
  if (hour < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
}

function weekdayLabel(date: Date) {
  const days = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  return `${days[date.getDay()]}, ${dd}/${mm}/${date.getFullYear()}`;
}

/** 8.2 → "+8,2%" */
function trendPercent(value: number) {
  const rounded = Math.round(value * 10) / 10;
  return `${rounded >= 0 ? '+' : ''}${rounded.toString().replace('.', ',')}%`;
}

export default function DashboardScreen() {
  const user = useAuthStore((s) => s.user);

  const totalBalance = useWalletStore((s) => s.totalBalance);
  const fetchTotalBalance = useWalletStore((s) => s.fetchTotalBalance);

  const summary = useAnalyticsStore((s) => s.summary);
  const cashFlow = useAnalyticsStore((s) => s.cashFlow);
  const categoryExpenses = useAnalyticsStore((s) => s.categoryExpenses);
  const fetchDashboardSummary = useAnalyticsStore((s) => s.fetchDashboardSummary);
  const fetchCashFlow = useAnalyticsStore((s) => s.fetchCashFlow);
  const fetchCategoryExpenses = useAnalyticsStore((s) => s.fetchCategoryExpenses);

  const notifications = useNotificationStore((s) => s.notifications);
  const unreadCount = useNotificationStore((s) => s.unreadCount);
  const fetchNotifications = useNotificationStore((s) => s.fetchNotifications);
  const markAsRead = useNotificationStore((s) => s.markAsRead);

  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();

    void fetchTotalBalance();
    void fetchDashboardSummary(month, year);
    void fetchCashFlow(year);
    void fetchCategoryExpenses(now.getDate(), month, year);
    void fetchNotifications();
  }, [fetchTotalBalance, fetchDashboardSummary, fetchCashFlow, fetchCategoryExpenses, fetchNotifications]);

  const now = new Date();
  const firstName = (user?.full_name ?? 'Nam').trim().split(' ').pop() ?? 'Nam';

  const totalAssets = totalBalance?.totalBalance ?? 72530000;
  const totalWallets = totalBalance?.totalWallets ?? 3;

  const income = summary?.totalIncome ?? 18500000;
  const expense = summary?.totalExpense ?? 9870000;
  const savings = summary?.totalSavings ?? 8630000;

  const chartData: CashFlowPoint[] = useMemo(() => {
    if (cashFlow.length === 0) return FALLBACK_CASH_FLOW;
    return cashFlow.slice(-6).map((item) => ({
      label: item.month,
      income: item.income,
      expense: item.expense,
    }));
  }, [cashFlow]);

  const categories = useMemo(() => {
    if (categoryExpenses.length > 0) {
      return categoryExpenses.slice(0, 5).map((item, index) => ({
        name: item.categoryName,
        amount: item.amount,
        percent: item.percentage,
        color: item.categoryColor ?? CATEGORY_COLORS[index % CATEGORY_COLORS.length],
      }));
    }
    return FALLBACK_CATEGORIES.map((item, index) => ({
      ...item,
      color: CATEGORY_COLORS[index % CATEGORY_COLORS.length],
    }));
  }, [categoryExpenses]);

  const open = (href: Href) => router.push(href);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            tintColor={colors.primary}
            refreshing={false}
            onRefresh={() => {
              const d = new Date();
              void fetchTotalBalance();
              void fetchDashboardSummary(d.getMonth() + 1, d.getFullYear());
              void fetchCashFlow(d.getFullYear());
              void fetchCategoryExpenses(d.getDate(), d.getMonth() + 1, d.getFullYear());
              void fetchNotifications();
            }}
          />
        }>
        {/* Header: avatar + lời chào + chuông */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <AvatarMenuButton size={44} style={styles.avatar} textStyle={styles.avatarText} />
            <View style={styles.greetingWrap}>
              <Text style={styles.greetingTitle} numberOfLines={1}>
                {greetingFor(now.getHours())}, {firstName}
              </Text>
              <Text style={styles.greetingDate}>{weekdayLabel(now)}</Text>
            </View>
          </View>
          <BouncingPressable
            accessibilityRole="button"
            accessibilityLabel="Thông báo chưa đọc"
            accessibilityState={{ expanded: drawerOpen }}
            onPress={() => setDrawerOpen(true)}
            scaleTo={0.9}
            style={styles.bell}>
            <Bell size={22} color={colors.onSurface} strokeWidth={1.75} />
            {unreadCount > 0 ? <View style={styles.bellDot} /> : null}
          </BouncingPressable>
        </View>

        <View style={styles.main}>
          {/* Hero card: Tổng tài sản */}
          <LinearGradient
            colors={[colors.primary, colors.primaryContainer]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.hero}>
            <View style={styles.heroTop}>
              <Text style={styles.heroLabel}>Tổng tài sản</Text>
              <View style={styles.heroBadge}>
                <Text style={styles.heroBadgeText}>{totalWallets} ví</Text>
              </View>
            </View>
            <Text style={styles.heroValue} numberOfLines={1} adjustsFontSizeToFit>
              {formatVnd(totalAssets)}
            </Text>
            <Text style={styles.heroTrend}>
              ↑ {trendPercent(summary?.netWorthGrowthRate ?? 8.2)} so với tháng trước
            </Text>
          </LinearGradient>

          {/* Ô chức năng nhanh */}
          <Card style={styles.quickCard}>
            <View style={styles.quickRow}>
              {QUICK_ACTIONS.map((action) => (
                <BouncingPressable
                  key={action.label}
                  accessibilityRole="button"
                  accessibilityLabel={action.label}
                  onPress={() => open(action.href)}
                  scaleTo={0.92}
                  containerStyle={{ flex: 1 }}
                  style={styles.quickItem}>
                  <View style={[styles.quickIconWrap, { backgroundColor: action.bg }]}>
                    <action.icon size={22} color={action.fg} strokeWidth={1.75} />
                  </View>
                  <Text style={styles.quickLabel}>{action.label}</Text>
                </BouncingPressable>
              ))}
            </View>
          </Card>

          {/* Chỉ số tài chính tháng này */}
          <View style={styles.statsSection}>
            <View style={styles.statRow}>
              <Card padded={false} style={styles.statCard}>
                <View style={[styles.statIconWrap, { backgroundColor: colors.successContainer }]}>
                  <ArrowDownLeft size={20} color={colors.onSuccessContainer} strokeWidth={1.75} />
                </View>
                <View style={styles.statBody}>
                  <Text style={styles.statLabel}>Thu nhập tháng này</Text>
                  <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
                    {formatVnd(income)}
                  </Text>
                  <Text style={[styles.statTrend, { color: colors.success }]}>
                    ↑ {trendPercent(summary?.incomeGrowthRate ?? 8.0)}
                  </Text>
                </View>
              </Card>

              <Card padded={false} style={styles.statCard}>
                <View style={[styles.statIconWrap, { backgroundColor: colors.errorContainer }]}>
                  <ArrowUpRight size={20} color={colors.onErrorContainer} strokeWidth={1.75} />
                </View>
                <View style={styles.statBody}>
                  <Text style={styles.statLabel}>Chi tiêu tháng này</Text>
                  <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
                    {formatVnd(expense)}
                  </Text>
                  <Text style={[styles.statTrend, { color: colors.error }]}>
                    ↑ {trendPercent(summary?.expenseGrowthRate ?? 12.4)}
                  </Text>
                </View>
              </Card>
            </View>

            {/* Thẻ Tiết kiệm nằm ngang */}
            <Card padded={false} style={styles.savingCard}>
              <View style={styles.savingLeft}>
                <View style={[styles.statIconWrap, { backgroundColor: colors.secondaryContainer }]}>
                  <PiggyBank size={20} color={colors.onSecondaryContainer} strokeWidth={1.75} />
                </View>
                <View style={styles.savingInfo}>
                  <Text style={styles.statLabel}>Tiết kiệm tháng này</Text>
                  <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
                    {formatVnd(savings)}
                  </Text>
                </View>
              </View>
              <View style={styles.savingBadge}>
                <Text style={styles.savingBadgeText}>↑ +4,1%</Text>
              </View>
            </Card>
          </View>

          {/* Dòng tiền 6 tháng */}
          <Card style={[styles.card, { gap: 12 }]}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Dòng tiền</Text>
              <View style={styles.legend}>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: colors.primary }]} />
                  <Text style={styles.legendText}>Thu</Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: colors.tertiary }]} />
                  <Text style={styles.legendText}>Chi</Text>
                </View>
              </View>
            </View>
            <BarChart data={chartData} />
          </Card>

          {/* Cơ cấu chi tiêu */}
          <Card style={[styles.card, { gap: 12 }]}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Cơ cấu chi tiêu</Text>
              <Text style={styles.cardTotal}>Tổng chi: {formatCompactVnd(expense)}</Text>
            </View>

            <View style={styles.catList}>
              {categories.map((item) => (
                <View key={item.name} style={styles.catRow}>
                  <View style={styles.catName}>
                    <View style={[styles.catDot, { backgroundColor: item.color }]} />
                    <Text style={styles.catNameText} numberOfLines={1}>
                      {item.name}
                    </Text>
                  </View>
                  <Text style={styles.catValue}>
                    {Math.round(item.percent)}% ·{' '}
                    <Text style={styles.catValueStrong}>{formatVnd(item.amount)}</Text>
                  </Text>
                </View>
              ))}
            </View>
          </Card>
        </View>
      </ScrollView>

      <NganKeoThongBao
        visible={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        items={notifications}
        unread={unreadCount}
        onViewAll={() => open('/notifications')}
        onItemPress={(item) => {
          if (!item.isRead) void markAsRead(item.id);
        }}
      />
    </SafeAreaView>
  );
}
