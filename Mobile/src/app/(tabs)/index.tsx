import { router, type Href } from 'expo-router';
import {
  Bot,
  Car,
  Coffee,
  Landmark,
  PiggyBank,
  ShoppingBag,
  TrendingDown,
  TrendingUp,
  UtensilsCrossed,
  Wallet,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useMemo } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppBar } from '@/components/ui/app-bar';
import { BarChart, type CashFlowPoint } from '@/components/ui/bar-chart';
import { Card } from '@/components/ui/card';
import { DonutChart, type DonutSlice } from '@/components/ui/donut-chart';
import { IconChip } from '@/components/ui/icon-chip';
import { ProgressBar } from '@/components/ui/progress-bar';
import { StatCard } from '@/components/ui/stat-card';
import { categoryVisual } from '@/lib/category-visual';
import { formatCompactVnd, formatPercent, formatVnd, groupDigits } from '@/lib/format';
import { useAnalyticsStore } from '@/stores/useAnalyticsStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { useBudgetStore } from '@/stores/useBudgetStore';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { useTransactionStore } from '@/stores/useTransactionStore';
import { useWalletStore } from '@/stores/useWalletStore';
import { dashboardStyles as styles } from '@/styles/dashboard.styles';
import { colors, type Tone } from '@/theme/tokens';

const DONUT_COLORS = ['#2563EB', '#059669', '#D97706', '#9333EA', '#E11D48'];

type TxView = {
  id: string;
  title: string;
  subtitle: string;
  amount: number;
  kind: 'INCOME' | 'EXPENSE' | 'TRANSFER';
  time: string;
  icon: LucideIcon;
  tone: Tone;
};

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
  { name: 'Di chuyển', amount: 1777000, percent: 18 },
  { name: 'Mua sắm', amount: 1480000, percent: 15 },
  { name: 'Hoá đơn', amount: 1184000, percent: 12 },
  { name: 'Khác', amount: 2271000, percent: 23 },
];

const FALLBACK_TRANSACTIONS: TxView[] = [
  {
    id: 't1',
    title: 'Ăn uống',
    subtitle: 'Cà phê • Tiền mặt',
    amount: 35000,
    kind: 'EXPENSE',
    time: '08:45',
    icon: Coffee,
    tone: 'warning',
  },
  {
    id: 't2',
    title: 'Ăn uống',
    subtitle: 'Ăn trưa • Ví MoMo',
    amount: 65000,
    kind: 'EXPENSE',
    time: '12:15',
    icon: UtensilsCrossed,
    tone: 'primary',
  },
  {
    id: 't3',
    title: 'Di chuyển',
    subtitle: 'Grab • Techcombank',
    amount: 42000,
    kind: 'EXPENSE',
    time: '18:10',
    icon: Car,
    tone: 'success',
  },
  {
    id: 't4',
    title: 'Mua sắm',
    subtitle: 'WinMart • Vietcombank',
    amount: 320000,
    kind: 'EXPENSE',
    time: 'Hôm qua',
    icon: ShoppingBag,
    tone: 'purple',
  },
  {
    id: 't5',
    title: 'Thu nhập',
    subtitle: 'Lương • Vietcombank',
    amount: 18500000,
    kind: 'INCOME',
    time: '01/12',
    icon: Landmark,
    tone: 'success',
  },
];

const FALLBACK_BUDGETS = [
  { name: 'Ăn uống', spent: 3158000, limit: 3800000, percent: 83 },
  { name: 'Di chuyển', spent: 1777000, limit: 2500000, percent: 71 },
  { name: 'Mua sắm', spent: 1480000, limit: 1400000, percent: 106 },
  { name: 'Hoá đơn', spent: 1184000, limit: 2000000, percent: 59 },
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

function txTime(dateStr: string) {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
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

  const recentTransactions = useTransactionStore((s) => s.recentTransactions);
  const fetchRecentTransactions = useTransactionStore((s) => s.fetchRecentTransactions);

  const budgets = useBudgetStore((s) => s.budgets);
  const fetchBudgetProgress = useBudgetStore((s) => s.fetchBudgetProgress);

  const unreadCount = useNotificationStore((s) => s.unreadCount);
  const fetchNotifications = useNotificationStore((s) => s.fetchNotifications);

  useEffect(() => {
    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();

    void fetchTotalBalance();
    void fetchDashboardSummary(month, year);
    void fetchCashFlow(year);
    void fetchCategoryExpenses(now.getDate(), month, year);
    void fetchRecentTransactions();
    void fetchBudgetProgress(month, year);
    void fetchNotifications();
  }, [
    fetchTotalBalance,
    fetchDashboardSummary,
    fetchCashFlow,
    fetchCategoryExpenses,
    fetchRecentTransactions,
    fetchBudgetProgress,
    fetchNotifications,
  ]);

  const now = new Date();
  const firstName = (user?.full_name ?? 'Nam').trim().split(' ').pop() ?? 'Nam';
  const initial = firstName.charAt(0).toUpperCase();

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

  const donutData = useMemo(() => {
    if (categoryExpenses.length > 0) {
      return categoryExpenses.slice(0, 5).map((item, index) => ({
        name: item.categoryName,
        amount: item.amount,
        percent: item.percentage,
        color: item.categoryColor ?? DONUT_COLORS[index % DONUT_COLORS.length],
      }));
    }
    return FALLBACK_CATEGORIES.map((item, index) => ({
      ...item,
      color: DONUT_COLORS[index % DONUT_COLORS.length],
    }));
  }, [categoryExpenses]);

  const donutSlices: DonutSlice[] = donutData.map((item) => ({
    value: item.amount,
    color: item.color,
  }));
  const donutTotal = donutData.reduce((sum, item) => sum + item.amount, 0);

  const txList: TxView[] = useMemo(() => {
    if (recentTransactions.length === 0) return FALLBACK_TRANSACTIONS;
    return recentTransactions.slice(0, 5).map((tx) => {
      const visual = categoryVisual(tx.categoryName);
      return {
        id: tx.id,
        title: tx.categoryName ?? (tx.type === 'INCOME' ? 'Thu nhập' : 'Giao dịch'),
        subtitle: `${tx.note?.trim() || tx.categoryName || 'Giao dịch'} • ${tx.walletName}`,
        amount: tx.amount,
        kind: tx.type,
        time: txTime(tx.transactionDate),
        icon: visual.icon,
        tone: visual.tone,
      };
    });
  }, [recentTransactions]);

  const budgetList =
    budgets.length > 0
      ? budgets.map((budget) => ({
          name: budget.categoryName,
          spent: budget.spent,
          limit: budget.limit,
          percent: budget.percent,
        }))
      : FALLBACK_BUDGETS;

  const open = (href: Href) => router.push(href);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <AppBar
        title="Tổng quan"
        initial={initial}
        unread={unreadCount > 0}
        onAvatarPress={() => open('/profile')}
        onBellPress={() => open('/notifications')}
      />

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
              void fetchRecentTransactions();
              void fetchBudgetProgress(d.getMonth() + 1, d.getFullYear());
            }}
          />
        }>
        <View style={styles.greeting}>
          <Text style={styles.greetingTitle}>
            {greetingFor(now.getHours())}, {firstName}
          </Text>
          <Text style={styles.greetingDate}>{weekdayLabel(now)}</Text>
        </View>

        {/* 2×2 chỉ số chính */}
        <View style={{ gap: 12 }}>
          <View style={styles.statRow}>
            <StatCard
              icon={Wallet}
              tone="primary"
              label="Tổng tài sản"
              value={totalAssets}
              trend={`↑ ${formatPercent(summary?.netWorthGrowthRate ?? 8.2)} so với tháng trước`}
              trendTone="success"
              badge={`${totalWallets} ví`}
            />
            <StatCard
              icon={TrendingUp}
              tone="success"
              label="Thu nhập tháng này"
              value={income}
              trend={`↑ ${formatPercent(summary?.incomeGrowthRate ?? 8.0)} so với tháng trước`}
              trendTone="success"
            />
          </View>
          <View style={styles.statRow}>
            <StatCard
              icon={TrendingDown}
              tone="danger"
              label="Chi tiêu tháng này"
              value={expense}
              trend={`↑ ${formatPercent(summary?.expenseGrowthRate ?? 12.4)} so với tháng trước`}
              trendTone="danger"
            />
            <StatCard
              icon={PiggyBank}
              tone="purple"
              label="Tiết kiệm"
              value={savings}
              trend="↑ +4,1% so với tháng trước"
              trendTone="purple"
            />
          </View>
        </View>

        {/* Dòng tiền */}
        <Card style={{ gap: 12 }}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Dòng tiền</Text>
            <View style={styles.legend}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: colors.primary }]} />
                <Text style={styles.legendText}>Thu</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: colors.danger }]} />
                <Text style={styles.legendText}>Chi</Text>
              </View>
            </View>
          </View>
          <BarChart data={chartData} />
        </Card>

        {/* Cơ cấu chi tiêu */}
        <Card style={{ gap: 16 }}>
          <Text style={styles.cardTitle}>Cơ cấu chi tiêu</Text>

          <View style={styles.donutWrap}>
            <DonutChart data={donutSlices} size={144} strokeWidth={14}>
              <Text style={styles.donutCenterLabel}>Tổng chi</Text>
              <Text style={styles.donutCenterValue}>{formatCompactVnd(donutTotal)}</Text>
            </DonutChart>
          </View>

          <View style={styles.donutLegend}>
            {donutData.map((item) => (
              <View key={item.name} style={styles.donutRow}>
                <View style={styles.donutName}>
                  <View style={[styles.legendDot, { backgroundColor: item.color }]} />
                  <Text style={styles.donutNameText}>{item.name}</Text>
                </View>
                <Text style={styles.donutValue}>
                  {Math.round(item.percent)}% ·{' '}
                  <Text style={styles.donutValueStrong}>{formatVnd(item.amount)}</Text>
                </Text>
              </View>
            ))}
          </View>
        </Card>

        {/* Giao dịch gần đây */}
        <Card style={{ gap: 4 }}>
          <View style={[styles.cardHeader, { paddingBottom: 4 }]}>
            <Text style={styles.cardTitle}>Giao dịch gần đây</Text>
            <Pressable onPress={() => open('/transactions')} hitSlop={8}>
              <Text style={styles.viewAll}>Xem tất cả →</Text>
            </Pressable>
          </View>

          <View style={styles.txList}>
            {txList.map((tx, index) => {
              const isIncome = tx.kind === 'INCOME';
              const amountColor = isIncome
                ? colors.successText
                : tx.kind === 'TRANSFER'
                  ? colors.muted
                  : colors.dangerText;
              return (
                <View key={tx.id} style={[styles.txRow, index === 0 && styles.txRowFirst]}>
                  <View style={styles.txLeft}>
                    <IconChip icon={tx.icon} tone={tx.tone} />
                    <View style={styles.txInfo}>
                      <Text style={styles.txTitle} numberOfLines={1}>
                        {tx.title}
                      </Text>
                      <Text style={styles.txSub} numberOfLines={1}>
                        {tx.subtitle}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.txRight}>
                    <Text style={[styles.txAmount, { color: amountColor }]} numberOfLines={1}>
                      {isIncome ? '+' : tx.kind === 'EXPENSE' ? '−' : ''}
                      {formatVnd(tx.amount)}
                    </Text>
                    <Text style={styles.txTime} numberOfLines={1}>
                      {tx.time}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        </Card>

        {/* Ngân sách tháng */}
        <Card style={{ gap: 12 }}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Ngân sách tháng</Text>
            <Pressable onPress={() => open('/budgets')} hitSlop={8}>
              <Text style={styles.viewAll}>Chi tiết →</Text>
            </Pressable>
          </View>

          <View style={styles.budgetList}>
            {budgetList.map((budget) => {
              const percent = Math.round(budget.percent);
              const percentColor =
                percent >= 100
                  ? colors.dangerText
                  : percent >= 80
                    ? colors.warningText
                    : colors.primaryDark;
              return (
                <View key={budget.name} style={styles.budgetRow}>
                  <View style={styles.budgetTop}>
                    <Text style={styles.budgetName}>{budget.name}</Text>
                    <Text style={styles.budgetMeta} numberOfLines={1}>
                      {groupDigits(budget.spent)} / {groupDigits(budget.limit)} ₫ ·{' '}
                      <Text style={[styles.budgetPercent, { color: percentColor }]}>
                        {percent}%
                      </Text>
                    </Text>
                  </View>
                  <ProgressBar percent={percent} />
                </View>
              );
            })}
          </View>
        </Card>
      </ScrollView>

      {/* Nút AI nổi */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Mở trợ lý PFT AI"
        onPress={() => open('/assistant')}
        style={({ pressed }) => [styles.fab, pressed && styles.fabPressed]}>
        <Bot size={22} color={colors.onPrimary} strokeWidth={1.75} />
        <View style={styles.fabOnline} />
      </Pressable>
    </SafeAreaView>
  );
}
