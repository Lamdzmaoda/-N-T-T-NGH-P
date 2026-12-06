import { router } from 'expo-router';
import { useEffect } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card } from '@/components/ui/card';
import { IconChip } from '@/components/ui/icon-chip';
import { ProgressBar } from '@/components/ui/progress-bar';
import { ScreenHeader } from '@/components/ui/screen-header';
import { categoryVisual } from '@/lib/category-visual';
import { groupDigits } from '@/lib/format';
import { useBudgetStore } from '@/stores/useBudgetStore';
import { budgetsStyles as styles } from '@/styles/budgets.styles';
import { toneMap, type Tone } from '@/theme/tokens';

type BudgetView = {
  id: string;
  name: string;
  spent: number;
  limit: number;
  percent: number;
  tone: Tone;
  exceeded: boolean;
};

const FALLBACK_BUDGETS: BudgetView[] = [
  { id: 'b1', name: 'Ăn uống', spent: 2160000, limit: 3000000, percent: 72, tone: 'success', exceeded: false },
  { id: 'b2', name: 'Mua sắm', spent: 1480000, limit: 1400000, percent: 106, tone: 'danger', exceeded: true },
  { id: 'b3', name: 'Hoá đơn & Tiện ích', spent: 1184000, limit: 2000000, percent: 59, tone: 'primary', exceeded: false },
  { id: 'b4', name: 'Di chuyển', spent: 720000, limit: 1500000, percent: 48, tone: 'warning', exceeded: false },
];

function toneFromBarColor(barColor?: string): Tone {
  const value = (barColor ?? '').toLowerCase();
  if (value.includes('rose') || value.includes('red')) return 'danger';
  if (value.includes('emerald') || value.includes('green')) return 'success';
  if (value.includes('orange') || value.includes('amber') || value.includes('yellow')) {
    return 'warning';
  }
  if (value.includes('purple') || value.includes('violet')) return 'purple';
  return 'primary';
}

export default function BudgetsScreen() {
  const budgets = useBudgetStore((s) => s.budgets);
  const fetchBudgetProgress = useBudgetStore((s) => s.fetchBudgetProgress);

  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();

  useEffect(() => {
    void fetchBudgetProgress(month, year);
  }, [fetchBudgetProgress, month, year]);

  const usingFallback = budgets.length === 0;

  const list: BudgetView[] = usingFallback
    ? FALLBACK_BUDGETS
    : budgets.map((b) => ({
        id: b.id,
        name: b.categoryName,
        spent: b.spent,
        limit: b.limit,
        percent: Math.round(b.percent),
        tone: toneFromBarColor(b.barColor),
        exceeded: b.isExceeded || b.percent >= 100,
      }));

  const totalSpent = usingFallback ? 9870000 : list.reduce((sum, b) => sum + b.spent, 0);
  const totalLimit = usingFallback ? 12000000 : list.reduce((sum, b) => sum + b.limit, 0);
  const totalPercent = usingFallback
    ? 82
    : totalLimit > 0
      ? Math.round((totalSpent / totalLimit) * 100)
      : 0;
  const remaining = Math.max(totalLimit - totalSpent, 0);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title="Ngân sách" onBack={goBack} />

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Card tinted style={styles.summary}>
          <View style={styles.summaryTop}>
            <Text style={styles.summaryLabel} numberOfLines={1}>
              Ngân sách tháng {month}/{year}
            </Text>
            <View style={styles.summaryBadge}>
              <Text style={styles.summaryBadgeText}>{totalPercent}%</Text>
            </View>
          </View>

          <Text style={styles.summaryValue} numberOfLines={1} adjustsFontSizeToFit>
            {groupDigits(totalSpent)}{' '}
            <Text style={styles.summaryTotal}>/ {groupDigits(totalLimit)} ₫</Text>
          </Text>

          <ProgressBar percent={totalPercent} tone={totalPercent >= 100 ? 'danger' : 'primary'} />

          <View style={styles.summaryFooter}>
            <Text style={styles.summaryFooterText}>Còn lại khả dụng</Text>
            <Text style={styles.summaryRemaining}>{groupDigits(remaining)} ₫</Text>
          </View>
        </Card>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Chi tiết theo danh mục</Text>
          <Text style={styles.sectionCount}>{list.length} hạng mục</Text>
        </View>

        <View style={styles.list}>
          {list.map((item) => {
            const visual = categoryVisual(item.name);
            const tone = toneMap[item.tone];

            return (
              <Card
                key={item.id}
                style={[styles.card, item.exceeded && styles.cardExceeded]}>
                <View style={styles.row}>
                  <View style={styles.identity}>
                    <IconChip icon={visual.icon} tone={item.tone} />
                    <View style={styles.identityText}>
                      <Text style={styles.name} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <Text
                        style={[styles.meta, item.exceeded && styles.metaExceeded]}
                        numberOfLines={1}>
                        {groupDigits(item.spent)} / {groupDigits(item.limit)} ₫
                      </Text>
                    </View>
                  </View>

                  <View
                    style={[
                      styles.percentBadge,
                      { backgroundColor: tone.bg, borderColor: tone.border },
                    ]}>
                    <Text style={[styles.percentBadgeText, { color: tone.fg }]}>
                      {item.percent}%
                    </Text>
                  </View>
                </View>

                <ProgressBar percent={item.percent} tone={item.tone} />
              </Card>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
