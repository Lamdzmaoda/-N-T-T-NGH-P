import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card } from '@/components/ui/card';
import { ScreenHeader } from '@/components/ui/screen-header';
import { formatPercent, groupDigits } from '@/lib/format';
import { useAnalyticsStore } from '@/stores/useAnalyticsStore';
import { reportsStyles as styles } from '@/styles/reports.styles';
import { colors } from '@/theme/tokens';

const PERIODS = ['Tuần', 'Tháng 12', 'Năm 2026'] as const;

const PALETTE = ['#2563EB', '#E11D48', '#059669', '#D97706', '#9333EA'];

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

export default function ReportsScreen() {
  const summary = useAnalyticsStore((s) => s.summary);
  const cashFlow = useAnalyticsStore((s) => s.cashFlow);
  const categoryExpenses = useAnalyticsStore((s) => s.categoryExpenses);
  const fetchDashboardSummary = useAnalyticsStore((s) => s.fetchDashboardSummary);
  const fetchCashFlow = useAnalyticsStore((s) => s.fetchCashFlow);
  const fetchCategoryExpenses = useAnalyticsStore((s) => s.fetchCategoryExpenses);

  const [period, setPeriod] = useState<(typeof PERIODS)[number]>('Tháng 12');

  useEffect(() => {
    const now = new Date();
    void fetchDashboardSummary(now.getMonth() + 1, now.getFullYear());
    void fetchCashFlow(now.getFullYear());
    void fetchCategoryExpenses(now.getDate(), now.getMonth() + 1, now.getFullYear());
  }, [fetchDashboardSummary, fetchCashFlow, fetchCategoryExpenses]);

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
    else router.replace('/');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title="Báo cáo" onBack={goBack} />

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.segmented}>
          {PERIODS.map((item) => {
            const active = period === item;
            return (
              <Pressable
                key={item}
                onPress={() => setPeriod(item)}
                style={[styles.segment, active && styles.segmentActive]}>
                <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                  {item}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.kpiRow}>
          <Card style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Tổng thu</Text>
            <Text style={styles.kpiValue} numberOfLines={1} adjustsFontSizeToFit>
              {groupDigits(income)} <Text style={styles.kpiCurrency}>₫</Text>
            </Text>
            <Text style={[styles.kpiTrend, { color: colors.successText }]}>
              ↑ {formatPercent(summary?.incomeGrowthRate ?? 8.0)} tháng trước
            </Text>
          </Card>
          <Card style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Tổng chi</Text>
            <Text style={styles.kpiValue} numberOfLines={1} adjustsFontSizeToFit>
              {groupDigits(expense)} <Text style={styles.kpiCurrency}>₫</Text>
            </Text>
            <Text style={[styles.kpiTrend, { color: colors.dangerText }]}>
              ↑ {formatPercent(summary?.expenseGrowthRate ?? 12.4)} tháng trước
            </Text>
          </Card>
        </View>

        <Card style={{ gap: 16 }}>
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
                  <View style={[styles.legendSquare, { backgroundColor: item.color }]} />
                  <Text style={styles.legendNameText}>{item.name}</Text>
                </View>
                <Text style={styles.legendValue}>
                  {groupDigits(item.amount)} ₫ ·{' '}
                  <Text style={styles.legendValueStrong}>{item.percent}%</Text>
                </Text>
              </View>
            ))}
          </View>
        </Card>

        <Card style={{ gap: 12 }}>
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
                          backgroundColor: isLast ? colors.success : colors.primary,
                          opacity: isLast ? 1 : 0.35 + index * 0.1,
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
      </ScrollView>
    </SafeAreaView>
  );
}
