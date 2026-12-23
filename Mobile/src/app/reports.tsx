// Màn hình Báo cáo & Phân tích (đủ 4 tab giống Web, màu sắc & phông chữ chuẩn App MoniQ)
import { router } from 'expo-router';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Download,
  HeartPulse,
  Scale,
  Search,
  TrendingUp,
} from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Polyline, Rect, Text as SvgText } from 'react-native-svg';

import { Card } from '@/components/ui/card';
import { formatVnd } from '@/lib/format';
import { analyticsService } from '@/services/analyticsService';
import { useTransactionStore } from '@/stores/useTransactionStore';
import { colors, fonts, radius } from '@/theme/tokens';
import type {
  CategoryExpenseResponse,
  DashboardSummaryResponse,
  ForecastResponse,
  HealthResponse,
  MonthlyReportResponse,
} from '@/types/analytics';

type ReportTab = 'overview' | 'forecast' | 'health' | 'monthly';
type MonthYear = { month: number; year: number };

const TABS: { key: ReportTab; label: string }[] = [
  { key: 'overview', label: 'Tổng quan' },
  { key: 'forecast', label: 'Dự báo' },
  { key: 'health', label: 'Sức khỏe' },
  { key: 'monthly', label: 'Tổng kết' },
];

function shiftMonth(period: MonthYear, delta: number): MonthYear {
  const total = period.year * 12 + (period.month - 1) + delta;
  return { year: Math.floor(total / 12), month: (total % 12) + 1 };
}

function formatPeriod(p: MonthYear) {
  return `Tháng ${p.month}/${p.year}`;
}

function formatShortMoney(value: number) {
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return `${Math.round(value / 1_000_000)}tr`;
  if (abs >= 1_000) return `${Math.round(value / 1_000)}k`;
  return `${Math.round(value)}`;
}

function formatDelta(diff: number) {
  if (diff === 0) return '0 đ';
  return `${diff > 0 ? '+' : '-'}${formatVnd(Math.abs(diff))}`;
}

function shortDate(iso?: string) {
  if (!iso) return '';
  const parts = iso.split('-');
  return parts.length === 3 ? `${parts[2]}/${parts[1]}` : iso;
}

export default function ReportsScreen() {
  const { width } = useWindowDimensions();
  const exportExcel = useTransactionStore((s) => s.exportExcel);
  const exporting = useTransactionStore((s) => s.exporting);

  const [activeTab, setActiveTab] = useState<ReportTab>('overview');
  const now = useMemo(() => new Date(), []);

  // Overview state
  const [currentPeriod, setCurrentPeriod] = useState<MonthYear>({
    month: now.getMonth() + 1,
    year: now.getFullYear(),
  });
  const [comparePeriod, setComparePeriod] = useState<MonthYear>(() =>
    shiftMonth({ month: now.getMonth() + 1, year: now.getFullYear() }, -1),
  );
  const [curSummary, setCurSummary] = useState<DashboardSummaryResponse | null>(null);
  const [cmpSummary, setCmpSummary] = useState<DashboardSummaryResponse | null>(null);
  const [curCats, setCurCats] = useState<CategoryExpenseResponse[]>([]);
  const [cmpCats, setCmpCats] = useState<CategoryExpenseResponse[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  // Forecast state
  const [forecastDays, setForecastDays] = useState<7 | 30 | 90>(30);
  const [forecast, setForecast] = useState<ForecastResponse | null>(null);

  // Health state
  const [health, setHealth] = useState<HealthResponse | null>(null);

  // Monthly report state
  const [selectedMonth, setSelectedMonth] = useState<string | undefined>(undefined);
  const [monthly, setMonthly] = useState<MonthlyReportResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadActiveTab = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) setRefreshing(true);
        else setLoading(true);

        if (activeTab === 'overview') {
          const [cs, ps, cc, pc] = await Promise.all([
            analyticsService.getDashboardSummary(currentPeriod.month, currentPeriod.year),
            analyticsService.getDashboardSummary(comparePeriod.month, comparePeriod.year),
            analyticsService.getCategoryExpenses(undefined, currentPeriod.month, currentPeriod.year),
            analyticsService.getCategoryExpenses(undefined, comparePeriod.month, comparePeriod.year),
          ]);
          setCurSummary(cs);
          setCmpSummary(ps);
          setCurCats(cc ?? []);
          setCmpCats(pc ?? []);
        } else if (activeTab === 'forecast') {
          const res = await analyticsService.getForecast(forecastDays);
          setForecast(res);
        } else if (activeTab === 'health') {
          const res = await analyticsService.getHealth(false);
          setHealth(res);
        } else if (activeTab === 'monthly') {
          const res = await analyticsService.getMonthlyReport(selectedMonth);
          setMonthly(res);
        }
      } catch {
        if (activeTab === 'overview') {
          setCurSummary(null);
          setCmpSummary(null);
          setCurCats([]);
          setCmpCats([]);
        } else if (activeTab === 'forecast') {
          setForecast(null);
        } else if (activeTab === 'health') {
          setHealth(null);
        } else {
          setMonthly(null);
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [activeTab, currentPeriod, comparePeriod, forecastDays, selectedMonth],
  );

  useEffect(() => {
    void loadActiveTab();
  }, [loadActiveTab]);

  // Overview calculations
  const curIncome = curSummary?.totalIncome ?? 0;
  const cmpIncome = cmpSummary?.totalIncome ?? 0;
  const curExpense = curSummary?.totalExpense ?? 0;
  const cmpExpense = cmpSummary?.totalExpense ?? 0;
  const curNet = curIncome - curExpense;
  const cmpNet = cmpIncome - cmpExpense;
  const hasChartData = curIncome > 0 || cmpIncome > 0 || curExpense > 0 || cmpExpense > 0;

  const mergedCategories = useMemo(() => {
    const map = new Map<string, { name: string; color: string; current: number; compare: number }>();
    for (const c of curCats) {
      map.set(c.categoryName, {
        name: c.categoryName,
        color: c.categoryColor || colors.primary,
        current: c.amount,
        compare: 0,
      });
    }
    for (const c of cmpCats) {
      const existing = map.get(c.categoryName);
      if (existing) existing.compare = c.amount;
      else {
        map.set(c.categoryName, {
          name: c.categoryName,
          color: c.categoryColor || colors.primary,
          current: 0,
          compare: c.amount,
        });
      }
    }
    const q = searchQuery.trim().toLowerCase();
    return Array.from(map.values())
      .filter((item) => !q || item.name.toLowerCase().includes(q))
      .sort((a, b) => b.current - a.current || b.compare - a.compare);
  }, [curCats, cmpCats, searchQuery]);

  const maxCatAmount = useMemo(
    () => Math.max(...mergedCategories.map((c) => Math.max(c.current, c.compare)), 1),
    [mergedCategories],
  );

  const topCategory = useMemo(() => {
    if (curCats.length === 0) return null;
    return [...curCats].sort((a, b) => b.amount - a.amount)[0];
  }, [curCats]);

  const expenseDiffPct =
    cmpExpense > 0 ? Math.round(((curExpense - cmpExpense) / cmpExpense) * 100) : null;

  // Chart geometry
  const chartW = Math.max(width - 64, 250);
  const chartH = 165;
  const padL = 42;
  const padR = 14;
  const padT = 16;
  const padB = 28;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;

  const chartGroups = [
    { label: 'Thu nhập', cur: curIncome, cmp: cmpIncome },
    { label: 'Chi tiêu', cur: curExpense, cmp: cmpExpense },
    { label: 'Thu - chi', cur: Math.max(curNet, 0), cmp: Math.max(cmpNet, 0) },
  ];
  const maxVal = Math.max(...chartGroups.flatMap((g) => [g.cur, g.cmp]), 1);
  const slotW = innerW / chartGroups.length;
  const barW = Math.min(Math.max(slotW * 0.24, 12), 24);

  // Forecast line chart geometry
  const fDays = forecast?.days ?? [];
  const fValues = fDays.map((d) => Number(d.balance) || 0);
  const fMin = fValues.length > 0 ? Math.min(...fValues) : 0;
  const fMax = fValues.length > 0 ? Math.max(...fValues) : 1;
  const fSpan = Math.max(fMax - fMin, 1);
  const fPoints = fDays.map((d, i) => {
    const x = padL + (fDays.length > 1 ? (i / (fDays.length - 1)) * innerW : innerW / 2);
    const y = padT + innerH - (((Number(d.balance) || 0) - fMin) / fSpan) * innerH;
    return { x, y, date: d.date, balance: Number(d.balance) || 0 };
  });
  const fPolyline = fPoints.map((p) => `${p.x},${p.y}`).join(' ');

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/profile');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={goBack} style={styles.backBtn}>
          <ArrowLeft size={20} color={colors.onSurface} strokeWidth={1.75} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Báo cáo & Phân tích</Text>
          <Text style={styles.subtitle}>Theo dõi, dự báo & đánh giá tài chính.</Text>
        </View>
        <Pressable
          disabled={exporting}
          onPress={() => void exportExcel()}
          style={[styles.exportBtn, exporting && { opacity: 0.6 }]}>
          <Download size={16} color={colors.primary} strokeWidth={2} />
          <Text style={styles.exportText}>{exporting ? '...' : 'Excel'}</Text>
        </Pressable>
      </View>

      {/* 4 Tabs cố định ngang */}
      <View style={styles.tabBar}>
        {TABS.map((t) => {
          const active = activeTab === t.key;
          return (
            <Pressable
              key={t.key}
              onPress={() => setActiveTab(t.key)}
              style={[styles.tabItem, active && styles.tabItemActive]}>
              <Text style={[styles.tabText, active && styles.tabTextActive]}>
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void loadActiveTab(true)} />
        }>
        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : null}

        {/* ==================== TAB 1: TỔNG QUAN ==================== */}
        {!loading && activeTab === 'overview' ? (
          <>
            <Card style={styles.periodCard}>
              <View style={styles.periodRow}>
                <Text style={styles.periodLabel}>Kỳ báo cáo</Text>
                <View style={styles.stepper}>
                  <Pressable onPress={() => setCurrentPeriod((p) => shiftMonth(p, -1))} style={styles.stepBtn}>
                    <ChevronLeft size={16} color={colors.onSurface} />
                  </Pressable>
                  <Text style={styles.periodValue}>{formatPeriod(currentPeriod)}</Text>
                  <Pressable onPress={() => setCurrentPeriod((p) => shiftMonth(p, 1))} style={styles.stepBtn}>
                    <ChevronRight size={16} color={colors.onSurface} />
                  </Pressable>
                </View>
              </View>
              <View style={styles.periodDivider} />
              <View style={styles.periodRow}>
                <Text style={styles.periodLabel}>So sánh với</Text>
                <View style={styles.stepper}>
                  <Pressable onPress={() => setComparePeriod((p) => shiftMonth(p, -1))} style={styles.stepBtn}>
                    <ChevronLeft size={16} color={colors.onSurface} />
                  </Pressable>
                  <Text style={styles.periodValue}>{formatPeriod(comparePeriod)}</Text>
                  <Pressable onPress={() => setComparePeriod((p) => shiftMonth(p, 1))} style={styles.stepBtn}>
                    <ChevronRight size={16} color={colors.onSurface} />
                  </Pressable>
                </View>
              </View>
            </Card>

            <Card style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>So sánh thu chi</Text>
              {hasChartData ? (
                <>
                  <Svg width={chartW} height={chartH}>
                    {[0, 0.5, 1].map((f) => {
                      const y = padT + innerH - f * innerH;
                      return (
                        <FragmentKey key={`og-${f}`}>
                          <Line x1={padL} y1={y} x2={chartW - padR} y2={y} stroke={colors.outlineVariant} strokeDasharray="3,3" strokeWidth={1} />
                          <SvgText x={padL - 6} y={y + 4} fontSize={10} fill={colors.outline} textAnchor="end">
                            {formatShortMoney(maxVal * f)}
                          </SvgText>
                        </FragmentKey>
                      );
                    })}
                    {chartGroups.map((g, i) => {
                      const cx = padL + slotW * i + slotW / 2;
                      const hCur = (g.cur / maxVal) * innerH;
                      const hCmp = (g.cmp / maxVal) * innerH;
                      return (
                        <FragmentKey key={g.label}>
                          <Rect x={cx - barW - 3} y={padT + innerH - hCur} width={barW} height={Math.max(hCur, 2)} rx={4} fill={colors.primary} />
                          <Rect x={cx + 3} y={padT + innerH - hCmp} width={barW} height={Math.max(hCmp, 2)} rx={4} fill={colors.secondaryContainer} />
                          <SvgText x={cx} y={chartH - 8} fontSize={11} fill={colors.onSurfaceVariant} textAnchor="middle">{g.label}</SvgText>
                        </FragmentKey>
                      );
                    })}
                  </Svg>
                  <View style={styles.legendRow}>
                    <View style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: colors.primary }]} />
                      <Text style={styles.legendText}>{formatPeriod(currentPeriod)}</Text>
                    </View>
                    <View style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: colors.secondaryContainer }]} />
                      <Text style={styles.legendText}>{formatPeriod(comparePeriod)}</Text>
                    </View>
                  </View>
                </>
              ) : (
                <View style={styles.emptyBox}>
                  <Text style={styles.emptyText}>Hai kỳ chưa có số liệu thu chi để vẽ biểu đồ.</Text>
                </View>
              )}

              <View style={styles.compareStack}>
                {[
                  { label: 'Thu nhập', cur: curIncome, cmp: cmpIncome, icon: ArrowDownLeft, bg: colors.successContainer, fg: colors.success },
                  { label: 'Chi tiêu', cur: curExpense, cmp: cmpExpense, icon: ArrowUpRight, bg: colors.errorContainer, fg: colors.error },
                  { label: 'Thu − chi', cur: curNet, cmp: cmpNet, icon: Scale, bg: colors.secondaryContainer, fg: colors.primary },
                ].map((m) => (
                  <View key={m.label} style={styles.metricCard}>
                    <View style={styles.metricHead}>
                      <View style={[styles.metricIcon, { backgroundColor: m.bg }]}>
                        <m.icon size={16} color={m.fg} />
                      </View>
                      <Text style={styles.metricLabel}>{m.label}</Text>
                    </View>
                    <Text style={styles.metricValue}>{formatVnd(m.cur)}</Text>
                    <Text style={styles.metricCompare}>Kỳ đối chiếu: {formatVnd(m.cmp)}</Text>
                    <Text style={[styles.metricDelta, { color: colors.primary }]}>{formatDelta(m.cur - m.cmp)}</Text>
                  </View>
                ))}
              </View>
            </Card>

            <Card style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Chi tiêu theo danh mục</Text>
              <Text style={styles.sectionSub}>Đối chiếu số tiền và mức thay đổi giữa hai kỳ.</Text>
              <View style={styles.searchWrap}>
                <Search size={16} color={colors.outline} />
                <TextInput
                  style={styles.searchInput}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder="Tìm danh mục..."
                  placeholderTextColor={colors.outline}
                />
              </View>
              {mergedCategories.length === 0 ? (
                <View style={styles.emptyBoxPlain}>
                  <Text style={styles.emptyText}>Chưa có chi tiêu theo danh mục trong hai kỳ.</Text>
                </View>
              ) : (
                <View style={styles.catList}>
                  {mergedCategories.map((cat) => {
                    const diff = cat.current - cat.compare;
                    const ratio = Math.max(4, Math.round((cat.current / maxCatAmount) * 100));
                    return (
                      <View key={cat.name} style={styles.catItem}>
                        <View style={styles.catHead}>
                          <View style={styles.catNameRow}>
                            <View style={[styles.catDot, { backgroundColor: cat.color }]} />
                            <Text style={styles.catName}>{cat.name}</Text>
                          </View>
                          <Text style={styles.catAmount}>{formatVnd(cat.current)}</Text>
                        </View>
                        <View style={styles.barTrack}>
                          <View style={[styles.barFill, { width: `${ratio}%`, backgroundColor: cat.color }]} />
                        </View>
                        <View style={styles.catFoot}>
                          <Text style={styles.catMeta}>Kỳ trước: {formatVnd(cat.compare)}</Text>
                          <Text style={[styles.catDelta, { color: diff > 0 ? colors.error : diff < 0 ? colors.success : colors.outline }]}>
                            {formatDelta(diff)}
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}
            </Card>

            <Card style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Điểm đáng chú ý</Text>
              <Text style={styles.sectionSub}>{formatPeriod(currentPeriod)} so với {formatPeriod(comparePeriod)}</Text>
              <View style={[styles.insightCard, { backgroundColor: colors.surfaceContainerLow }]}>
                <Text style={[styles.insightTitle, { color: colors.primary }]}>Cân đối thu chi</Text>
                <Text style={styles.insightDesc}>
                  {curIncome === 0 && curExpense === 0
                    ? 'Chưa có thu nhập hoặc chi tiêu trong kỳ này.'
                    : curNet >= 0
                      ? `Bạn đang tiết kiệm được ${formatVnd(curNet)} trong kỳ này.`
                      : `Chi tiêu đang vượt thu nhập ${formatVnd(Math.abs(curNet))}.`}
                </Text>
              </View>
              <View style={[styles.insightCard, { backgroundColor: colors.successContainer }]}>
                <Text style={[styles.insightTitle, { color: colors.success }]}>Khoản chi lớn nhất</Text>
                <Text style={styles.insightDesc}>
                  {topCategory
                    ? `${topCategory.categoryName}: ${formatVnd(topCategory.amount)} (${Math.round(topCategory.percentage)}% tổng chi).`
                    : 'Chưa có chi tiêu theo danh mục trong kỳ này.'}
                </Text>
              </View>
              <View style={[styles.insightCard, { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.outlineVariant }]}>
                <Text style={[styles.insightTitle, { color: colors.onSurface }]}>So với kỳ đối chiếu</Text>
                <Text style={styles.insightDesc}>
                  {expenseDiffPct === null
                    ? 'Kỳ đối chiếu có tổng chi bằng 0 đ, chưa thể tính tỷ lệ thay đổi.'
                    : `Chi tiêu ${expenseDiffPct >= 0 ? 'tăng' : 'giảm'} ${Math.abs(expenseDiffPct)}% (${formatDelta(curExpense - cmpExpense)}) so với kỳ đối chiếu.`}
                </Text>
              </View>
            </Card>
          </>
        ) : null}

        {/* ==================== TAB 2: DỰ BÁO DÒNG TIỀN ==================== */}
        {!loading && activeTab === 'forecast' ? (
          <>
            <View style={styles.dayPills}>
              {([7, 30, 90] as (7 | 30 | 90)[]).map((d) => (
                <Pressable
                  key={d}
                  onPress={() => setForecastDays(d)}
                  style={[styles.dayPill, forecastDays === d && styles.dayPillActive]}>
                  <Text style={[styles.dayPillText, forecastDays === d && styles.dayPillTextActive]}>
                    {d} ngày
                  </Text>
                </Pressable>
              ))}
            </View>

            {forecast ? (
              <>
                <Card style={styles.sectionCard}>
                  <Text style={styles.sectionSub}>
                    Số dư dự kiến cuối kỳ ({shortDate(forecast.end)})
                  </Text>
                  <Text style={styles.bigMoney}>{formatVnd(forecast.projected?.closing ?? 0)}</Text>
                  <Text style={styles.metricCompare}>
                    Số dư đầu kỳ: {formatVnd(forecast.opening ?? 0)} · Chi sinh hoạt TB/ngày: {formatVnd(forecast.dailyLiving ?? 0)}
                  </Text>

                  {fPoints.length > 1 ? (
                    <Svg width={chartW} height={chartH} style={{ marginTop: 8 }}>
                      {[0, 0.5, 1].map((f) => {
                        const y = padT + innerH - f * innerH;
                        const val = fMin + fSpan * f;
                        return (
                          <FragmentKey key={`fg-${f}`}>
                            <Line x1={padL} y1={y} x2={chartW - padR} y2={y} stroke={colors.outlineVariant} strokeDasharray="3,3" strokeWidth={1} />
                            <SvgText x={padL - 6} y={y + 4} fontSize={9} fill={colors.outline} textAnchor="end">
                              {formatShortMoney(val)}
                            </SvgText>
                          </FragmentKey>
                        );
                      })}
                      <Polyline points={fPolyline} fill="none" stroke={colors.primary} strokeWidth={2.5} strokeLinejoin="round" />
                      <Circle cx={fPoints[0].x} cy={fPoints[0].y} r={3.5} fill={colors.primary} />
                      <Circle cx={fPoints[fPoints.length - 1].x} cy={fPoints[fPoints.length - 1].y} r={4} fill={colors.surface} stroke={colors.primary} strokeWidth={2} />
                      <SvgText x={fPoints[0].x} y={chartH - 8} fontSize={9} fill={colors.onSurfaceVariant} textAnchor="start">
                        {shortDate(fPoints[0].date)}
                      </SvgText>
                      <SvgText x={fPoints[fPoints.length - 1].x} y={chartH - 8} fontSize={9} fill={colors.onSurfaceVariant} textAnchor="end">
                        {shortDate(fPoints[fPoints.length - 1].date)}
                      </SvgText>
                    </Svg>
                  ) : null}
                </Card>

                <Card style={styles.sectionCard}>
                  <Text style={styles.sectionTitle}>Phân bổ dòng tiền dự kiến</Text>
                  {[
                    { label: 'Thu nhập dự kiến', value: forecast.projected?.income ?? 0, color: colors.success },
                    { label: 'Chi sinh hoạt ước tính', value: forecast.outflows?.living ?? 0, color: colors.primary },
                    { label: 'Khoản định kỳ', value: forecast.outflows?.recurring ?? 0, color: colors.tertiary },
                    { label: 'Trả nợ & tín dụng', value: forecast.outflows?.loans ?? 0, color: colors.error },
                    { label: 'Tiết kiệm mục tiêu', value: forecast.outflows?.savings ?? 0, color: colors.success },
                  ].map((row) => (
                    <View key={row.label} style={styles.kvRow}>
                      <Text style={styles.kvLabel}>{row.label}</Text>
                      <Text style={[styles.kvValue, { color: row.color }]}>{formatVnd(row.value)}</Text>
                    </View>
                  ))}
                </Card>

                {(forecast.loans?.length ?? 0) > 0 ? (
                  <Card style={styles.sectionCard}>
                    <Text style={styles.sectionTitle}>Khoản nợ sắp đến hạn</Text>
                    {forecast.loans.map((l) => (
                      <View key={l.id} style={styles.kvRow}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.catName}>{l.name}</Text>
                          <Text style={styles.catMeta}>Hạn: {shortDate(l.dueDate)}</Text>
                        </View>
                        <Text style={[styles.kvValue, { color: colors.error }]}>{formatVnd(l.remaining)}</Text>
                      </View>
                    ))}
                  </Card>
                ) : null}

                {(forecast.notices?.length ?? 0) > 0 ? (
                  <Card style={styles.sectionCard}>
                    <Text style={styles.sectionTitle}>Lưu ý dự báo</Text>
                    {forecast.notices.map((n, idx) => (
                      <Text key={idx} style={styles.insightDesc}>• {n}</Text>
                    ))}
                  </Card>
                ) : null}
              </>
            ) : (
              <Card style={styles.emptyBoxPlain}>
                <Text style={styles.emptyText}>Chưa có dữ liệu dự báo dòng tiền.</Text>
              </Card>
            )}
          </>
        ) : null}

        {/* ==================== TAB 3: SỨC KHỎE TÀI CHÍNH ==================== */}
        {!loading && activeTab === 'health' ? (
          health ? (
            <>
              <Card style={[styles.sectionCard, { alignItems: 'center', paddingVertical: 22 }]}>
                <View style={[styles.scoreCircle, { borderColor: (health.score ?? 0) >= 70 ? colors.success : (health.score ?? 0) >= 45 ? colors.tertiary : colors.error }]}>
                  <HeartPulse size={22} color={colors.primary} />
                  <Text style={styles.scoreNumber}>{health.score ?? '—'}</Text>
                  <Text style={styles.scoreMax}>/ 100</Text>
                </View>
                <Text style={styles.sectionTitle}>{health.level || 'Đánh giá sức khỏe'}</Text>
                <Text style={styles.sectionSub}>
                  Đạt {health.earned}/{health.available} điểm · Cập nhật {shortDate(health.asOf)}
                </Text>
              </Card>

              <Card style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>Chi tiết tiêu chí đánh giá</Text>
                {(health.criteria ?? []).map((c) => {
                  const pct = c.available > 0 ? Math.min(100, Math.round((c.earned / c.available) * 100)) : 0;
                  return (
                    <View key={c.name} style={styles.catItem}>
                      <View style={styles.catHead}>
                        <Text style={styles.catName}>{c.name}</Text>
                        <Text style={[styles.catAmount, { color: colors.primary }]}>
                          {c.earned}/{c.available}đ
                        </Text>
                      </View>
                      <View style={styles.barTrack}>
                        <View
                          style={[
                            styles.barFill,
                            {
                              width: `${Math.max(pct, 3)}%`,
                              backgroundColor: pct >= 70 ? colors.success : pct >= 40 ? colors.tertiary : colors.error,
                            },
                          ]}
                        />
                      </View>
                      <Text style={styles.insightDesc}>{c.detail}</Text>
                    </View>
                  );
                })}
              </Card>
            </>
          ) : (
            <Card style={styles.emptyBoxPlain}>
              <Text style={styles.emptyText}>Chưa tải được điểm sức khỏe tài chính.</Text>
            </Card>
          )
        ) : null}

        {/* ==================== TAB 4: TỔNG KẾT THÁNG ==================== */}
        {!loading && activeTab === 'monthly' ? (
          monthly ? (
            <>
              {(monthly.months?.length ?? 0) > 0 ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.monthStrip}>
                  {monthly.months.map((m) => {
                    const active = (selectedMonth ?? monthly.report?.month) === m;
                    return (
                      <Pressable
                        key={m}
                        onPress={() => setSelectedMonth(m)}
                        style={[styles.dayPill, { paddingHorizontal: 14 }, active && styles.dayPillActive]}>
                        <Text style={[styles.dayPillText, active && styles.dayPillTextActive]}>{m}</Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              ) : null}

              {monthly.report ? (
                <>
                  <Card style={styles.sectionCard}>
                    <Text style={styles.sectionTitle}>Tổng kết tháng {monthly.report.month}</Text>
                    <View style={styles.kvRow}>
                      <Text style={styles.kvLabel}>Thu nhập</Text>
                      <Text style={[styles.kvValue, { color: colors.success }]}>{formatVnd(monthly.report.income)}</Text>
                    </View>
                    <View style={styles.kvRow}>
                      <Text style={styles.kvLabel}>Chi tiêu</Text>
                      <Text style={[styles.kvValue, { color: colors.error }]}>{formatVnd(monthly.report.expense)}</Text>
                    </View>
                    <View style={styles.kvRow}>
                      <Text style={styles.kvLabel}>Chênh lệch (Thu − chi)</Text>
                      <Text style={[styles.kvValue, { color: colors.primary }]}>{formatVnd(monthly.report.net)}</Text>
                    </View>
                    <Text style={styles.catMeta}>
                      Tháng trước: Thu {formatVnd(monthly.report.previousIncome)} · Chi {formatVnd(monthly.report.previousExpense)}
                    </Text>
                  </Card>

                  {monthly.report.largestIncrease ? (
                    <Card style={styles.sectionCard}>
                      <View style={styles.metricHead}>
                        <TrendingUp size={17} color={colors.tertiary} />
                        <Text style={styles.sectionTitle}>Danh mục tăng mạnh nhất</Text>
                      </View>
                      <Text style={styles.catName}>{monthly.report.largestIncrease.name}</Text>
                      <Text style={styles.insightDesc}>
                        Tăng {formatVnd(monthly.report.largestIncrease.increase)} (từ {formatVnd(monthly.report.largestIncrease.previous)} lên {formatVnd(monthly.report.largestIncrease.current)}).
                      </Text>
                    </Card>
                  ) : null}

                  {(monthly.report.anomalies?.length ?? 0) > 0 ? (
                    <Card style={styles.sectionCard}>
                      <View style={styles.metricHead}>
                        <AlertTriangle size={17} color={colors.error} />
                        <Text style={styles.sectionTitle}>Chi tiêu bất thường</Text>
                      </View>
                      {monthly.report.anomalies.map((a) => (
                        <View key={a.name} style={styles.kvRow}>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.catName}>{a.name}</Text>
                            <Text style={styles.catMeta}>
                              TB {a.comparisonMonths} tháng: {formatVnd(a.average)}
                            </Text>
                          </View>
                          <Text style={[styles.kvValue, { color: colors.error }]}>
                            +{Math.round(a.growthPercent)}%
                          </Text>
                        </View>
                      ))}
                    </Card>
                  ) : null}

                  {(monthly.report.largestExpenses?.length ?? 0) > 0 ? (
                    <Card style={styles.sectionCard}>
                      <Text style={styles.sectionTitle}>Các khoản chi lớn nhất</Text>
                      {monthly.report.largestExpenses.map((e, idx) => (
                        <View key={`${e.description}-${idx}`} style={styles.kvRow}>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.catName}>{e.description || 'Khoản chi'}</Text>
                            <Text style={styles.catMeta}>{shortDate(e.date)}</Text>
                          </View>
                          <Text style={[styles.kvValue, { color: colors.onSurface }]}>{formatVnd(e.amount)}</Text>
                        </View>
                      ))}
                    </Card>
                  ) : null}
                </>
              ) : (
                <Card style={styles.emptyBoxPlain}>
                  <Text style={styles.emptyText}>Chưa có bản tổng kết tháng nào.</Text>
                </Card>
              )}
            </>
          ) : (
            <Card style={styles.emptyBoxPlain}>
              <Text style={styles.emptyText}>Chưa có dữ liệu tổng kết tháng.</Text>
            </Card>
          )
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function FragmentKey({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.control,
    backgroundColor: colors.surfaceContainerLow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontFamily: fonts.display, fontSize: 19, color: colors.onSurface },
  subtitle: { fontFamily: fonts.regular, fontSize: 12, color: colors.onSurfaceVariant, marginTop: 1 },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.control,
    backgroundColor: colors.secondaryContainer,
  },
  exportText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.primary },
  tabBar: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 6,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
  },
  tabItem: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  tabItemActive: { backgroundColor: colors.secondaryContainer },
  tabText: { fontFamily: fonts.medium, fontSize: 12, color: colors.onSurfaceVariant },
  tabTextActive: { fontFamily: fonts.bold, color: colors.primary },
  scroll: { padding: 16, gap: 14, paddingBottom: 36 },
  periodCard: { padding: 14, gap: 10 },
  periodRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  periodDivider: { height: 1, backgroundColor: colors.outlineVariant },
  periodLabel: { fontFamily: fonts.medium, fontSize: 13, color: colors.onSurfaceVariant },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surfaceContainerLow,
    borderRadius: 12,
    paddingHorizontal: 6,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  stepBtn: { padding: 4 },
  periodValue: { fontFamily: fonts.semibold, fontSize: 13, color: colors.onSurface, minWidth: 92, textAlign: 'center' },
  loadingWrap: { paddingVertical: 48, alignItems: 'center' },
  sectionCard: { padding: 16, gap: 10 },
  sectionTitle: { fontFamily: fonts.display, fontSize: 16, color: colors.onSurface },
  sectionSub: { fontFamily: fonts.regular, fontSize: 12, color: colors.onSurfaceVariant, marginTop: -4 },
  bigMoney: { fontFamily: fonts.display, fontSize: 26, color: colors.onSurface },
  emptyBox: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.outlineVariant,
    borderRadius: radius.control,
    paddingVertical: 22,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  emptyBoxPlain: { paddingVertical: 24, alignItems: 'center' },
  emptyText: { fontFamily: fonts.regular, fontSize: 13, color: colors.onSurfaceVariant, textAlign: 'center' },
  legendRow: { flexDirection: 'row', justifyContent: 'center', gap: 18 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontFamily: fonts.medium, fontSize: 11, color: colors.onSurfaceVariant },
  compareStack: { gap: 10, marginTop: 4 },
  metricCard: {
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: radius.control,
    padding: 13,
    gap: 3,
    backgroundColor: colors.surface,
  },
  metricHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 2 },
  metricIcon: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  metricLabel: { fontFamily: fonts.medium, fontSize: 13, color: colors.onSurfaceVariant },
  metricValue: { fontFamily: fonts.display, fontSize: 20, color: colors.onSurface },
  metricCompare: { fontFamily: fonts.regular, fontSize: 12, color: colors.onSurfaceVariant },
  metricDelta: { fontFamily: fonts.semibold, fontSize: 12 },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: 12,
    paddingHorizontal: 12,
    backgroundColor: colors.background,
  },
  searchInput: { flex: 1, paddingVertical: 9, fontFamily: fonts.regular, fontSize: 14, color: colors.onSurface },
  catList: { gap: 12, marginTop: 4 },
  catItem: { gap: 5 },
  catHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  catNameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  catDot: { width: 10, height: 10, borderRadius: 5 },
  catName: { fontFamily: fonts.semibold, fontSize: 14, color: colors.onSurface },
  catAmount: { fontFamily: fonts.bold, fontSize: 14, color: colors.onSurface },
  barTrack: { height: 7, borderRadius: 999, backgroundColor: colors.surfaceContainer, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 999 },
  catFoot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  catMeta: { fontFamily: fonts.regular, fontSize: 11, color: colors.onSurfaceVariant },
  catDelta: { fontFamily: fonts.semibold, fontSize: 11 },
  insightCard: { borderRadius: radius.control, padding: 13, gap: 4 },
  insightTitle: { fontFamily: fonts.bold, fontSize: 13 },
  insightDesc: { fontFamily: fonts.regular, fontSize: 12, color: colors.onSurfaceVariant, lineHeight: 18 },
  dayPills: { flexDirection: 'row', gap: 8 },
  monthStrip: { gap: 8 },
  dayPill: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  dayPillActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  dayPillText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.onSurfaceVariant },
  dayPillTextActive: { color: colors.onPrimary },
  kvRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
  },
  kvLabel: { fontFamily: fonts.medium, fontSize: 13, color: colors.onSurfaceVariant },
  kvValue: { fontFamily: fonts.bold, fontSize: 14 },
  scoreCircle: {
    width: 116,
    height: 116,
    borderRadius: 58,
    borderWidth: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    backgroundColor: colors.surfaceContainerLow,
  },
  scoreNumber: { fontFamily: fonts.display, fontSize: 32, color: colors.onSurface, lineHeight: 36 },
  scoreMax: { fontFamily: fonts.medium, fontSize: 11, color: colors.onSurfaceVariant },
});
