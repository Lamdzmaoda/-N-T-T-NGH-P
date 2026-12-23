// Màn hình Báo cáo tài chính
import { router } from 'expo-router';
import { ArrowLeft, Download } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card } from '@/components/ui/card';
import { formatVnd, groupDigits } from '@/lib/format';
import { useAnalyticsStore } from '@/stores/useAnalyticsStore';
import { useTransactionStore } from '@/stores/useTransactionStore';
import { reportsStyles as styles } from '@/styles/reports.styles';
import { colors } from '@/theme/tokens';

type PeriodKey = 'day' | 'month' | 'year';

/** Màu nhóm chi tiêu theo đúng thứ tự trong file thiết kế. */
const PALETTE = [colors.primary, colors.error, colors.success, colors.tertiary, colors.secondary];

/** Màu cột tỷ lệ tiết kiệm 6 tháng (T7→T12) theo file thiết kế. */
const SAVING_COLORS = [
  colors.secondaryContainer,
  colors.secondaryContainer,
  colors.secondaryContainer,
  colors.secondary,
  colors.primary,
  colors.success,
];

const FALLBACK_CATEGORIES = [
  { name: 'Ăn uống', amount: 3750600, percent: 38 },
  { name: 'Mua sắm', amount: 2566200, percent: 26 },
  { name: 'Hoá đơn', amount: 2072700, percent: 21 },
  { name: 'Di chuyển', amount: 1480500, percent: 15 },
];

const FALLBACK_SAVINGS = [
  { label: 'T7', rate: 48 },
  { label: 'T8', rate: 62 },
  { label: 'T9', rate: 52 },
  { label: 'T10', rate: 74 },
  { label: 'T11', rate: 82 },
  { label: 'T12', rate: 92 },
];

/** 8.2 → "+8,2%" */
function trendPercent(value: number) {
  const rounded = Math.round(value * 10) / 10;
  return `${rounded >= 0 ? '+' : ''}${rounded.toString().replace('.', ',')}%`;
}

export default function ReportsScreen() {
  const summary = useAnalyticsStore((s) => s.summary);
  const cashFlow = useAnalyticsStore((s) => s.cashFlow);
  const categoryExpenses = useAnalyticsStore((s) => s.categoryExpenses);
  const fetchDashboardSummary = useAnalyticsStore((s) => s.fetchDashboardSummary);
  const fetchCashFlow = useAnalyticsStore((s) => s.fetchCashFlow);
  const fetchCategoryExpenses = useAnalyticsStore((s) => s.fetchCategoryExpenses);
  const exportExcel = useTransactionStore((s) => s.exportExcel);
  const exporting = useTransactionStore((s) => s.exporting);

  const now = useMemo(() => new Date(), []);
  const periods: { key: PeriodKey; label: string }[] = useMemo(
    () => [
      { key: 'day', label: 'Hôm nay' },
      { key: 'month', label: `Tháng ${now.getMonth() + 1}` },
      { key: 'year', label: `Năm ${now.getFullYear()}` },
    ],
    [now],
  );
  const [period, setPeriod] = useState<PeriodKey>('month');

  useEffect(() => {
    const month = now.getMonth() + 1;
    const year = now.getFullYear();
    void fetchDashboardSummary(month, year);
    void fetchCashFlow(year);
    if (period === 'day') {
      void fetchCategoryExpenses(now.getDate(), month, year);
    } else if (period === 'month') {
      void fetchCategoryExpenses(undefined, month, year);
    } else {
      void fetchCategoryExpenses(undefined, undefined, year);
    }
  }, [now, period, fetchDashboardSummary, fetchCashFlow, fetchCategoryExpenses]);

  const categories = useMemo(() => {
    if (categoryExpenses.length > 0) {
      return categoryExpenses.slice(0, 5).map((item, index) => ({
        name: item.categoryName,
        amount: item.amount,
        percent: Math.round(item.percentage),
        color: item.categoryColor ?? PALETTE[index % PALETTE.length],
      }));
    }
    return FALLBACK_CATEGORIES.map((item, index) => ({
      ...item,
      color: PALETTE[index % PALETTE.length],
    }));
  }, [categoryExpenses]);

  const savings = useMemo(() => {
    if (cashFlow.length > 0) {
      return cashFlow.slice(-6).map((item) => ({
        label: item.month,
        rate:
          item.income > 0
            ? Math.max(0, Math.min(100, Math.round(((item.income - item.expense) / item.income) * 100)))
            : 0,
      }));
    }
    return FALLBACK_SAVINGS;
  }, [cashFlow]);

  const averageRate =
    savings.length > 0
      ? Math.round(savings.reduce((sum, item) => sum + item.rate, 0) / savings.length)
      : 0;

  const income = summary?.totalIncome ?? 18500000;
  const expense = summary?.totalExpense ?? 9870000;

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/profile');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Header: quay lại + tiêu đề + tải báo cáo */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Quay lại"
              onPress={goBack}
              style={({ pressed }) => [styles.headerBtn, pressed && styles.pressed]}>
              <ArrowLeft size={20} color={colors.onSurface} strokeWidth={1.75} />
            </Pressable>
            <Text style={styles.headerTitle} numberOfLines={1}>
              Báo cáo
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tải báo cáo"
            disabled={exporting}
            onPress={() => void exportExcel()}
            style={({ pressed }) => [
              styles.headerBtn,
              (pressed || exporting) && styles.pressed,
            ]}>
            <Download size={20} color={colors.onSurface} strokeWidth={1.75} />
          </Pressable>
        </View>

        <View style={styles.main}>
          {/* Period switcher */}
          <View style={styles.segmented}>
            {periods.map((item) => {
              const active = period === item.key;
              return (
                <Pressable
                  key={item.key}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setPeriod(item.key)}
                  style={[styles.segment, active && styles.segmentActive]}>
                  <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* 2 KPI: tổng thu / tổng chi */}
          <View style={styles.kpiRow}>
            <Card style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>TỔNG THU</Text>
              <Text style={styles.kpiValue} numberOfLines={1} adjustsFontSizeToFit>
                {formatVnd(income)}
              </Text>
              <Text style={[styles.kpiTrend, { color: colors.success }]}>
                ↑ {trendPercent(summary?.incomeGrowthRate ?? 8.0)} tháng trước
              </Text>
            </Card>
            <Card style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>TỔNG CHI</Text>
              <Text style={styles.kpiValue} numberOfLines={1} adjustsFontSizeToFit>
                {formatVnd(expense)}
              </Text>
              <Text style={[styles.kpiTrend, { color: colors.error }]}>
                ↑ {trendPercent(summary?.expenseGrowthRate ?? 12.4)} tháng trước
              </Text>
            </Card>
          </View>

          {/* Cơ cấu chi tiêu */}
          <Card style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Cơ cấu chi tiêu</Text>
              <View style={styles.headerBadge}>
                <Text style={styles.headerBadgeText}>{categories.length} nhóm</Text>
              </View>
            </View>

            <View style={styles.ratioBar}>
              {categories.map((item) => (
                <View
                  key={item.name}
                  style={[
                    styles.ratioSegment,
                    { flex: Math.max(item.percent, 1), backgroundColor: item.color },
                  ]}
                />
              ))}
            </View>

            <View style={styles.legendList}>
              {categories.map((item, index) => (
                <View
                  key={item.name}
                  style={[styles.legendRow, index === 0 && styles.legendRowFirst]}>
                  <View style={styles.legendName}>
                    <View style={[styles.legendDot, { backgroundColor: item.color }]} />
                    <Text style={styles.legendNameText} numberOfLines={1}>
                      {item.name}
                    </Text>
                  </View>
                  <Text style={styles.legendValue} numberOfLines={1}>
                    {groupDigits(item.amount)} ₫ ·{' '}
                    <Text style={styles.legendValueStrong}>{item.percent}%</Text>
                  </Text>
                </View>
              ))}
            </View>
          </Card>

          {/* Tỷ lệ tiết kiệm 6 tháng */}
          <Card style={[styles.card, { gap: 12 }]}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Tỷ lệ tiết kiệm 6 tháng</Text>
              <Text style={styles.headerMuted}>TB {averageRate}%</Text>
            </View>

            <View style={styles.bars}>
              {savings.map((item, index) => {
                const isLast = index === savings.length - 1;
                return (
                  <View key={item.label} style={styles.barCol}>
                    <View style={styles.barTrack}>
                      <View
                        style={[
                          styles.bar,
                          {
                            height: `${Math.max(item.rate, 2)}%`,
                            backgroundColor:
                              SAVING_COLORS[index] ??
                              (isLast ? colors.success : colors.secondaryContainer),
                          },
                        ]}
                      />
                    </View>
                    <Text style={[styles.barLabel, isLast && styles.barLabelActive]}>
                      {item.label}
                    </Text>
                  </View>
                );
              })}
            </View>
          </Card>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
