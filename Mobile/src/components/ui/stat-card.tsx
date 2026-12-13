import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { IconChip } from '@/components/ui/icon-chip';
import { groupDigits } from '@/lib/format';
import { colors, type, type Tone } from '@/theme/tokens';

type Props = {
  icon: LucideIcon;
  tone: Tone;
  label: string;
  value: number;
  trend: string;
  trendTone: Tone;
  /** Nhãn nhỏ bên phải icon (ví dụ "3 ví"). */
  badge?: string;
  badgeTone?: Tone;
};

/** Stat card 2×2 ở dashboard: icon chip + nhãn + số tiền + % so với tháng trước. */
export function StatCard({
  icon,
  tone,
  label,
  value,
  trend,
  trendTone,
  badge,
  badgeTone = 'primary',
}: Props) {
  const trendColor =
    trendTone === 'success'
      ? colors.successText
      : trendTone === 'danger'
        ? colors.dangerText
        : trendTone === 'warning'
          ? colors.warningText
          : trendTone === 'purple'
            ? colors.purpleText
            : colors.primaryDark;

  return (
    <Card style={styles.card}>
      <View style={styles.top}>
        <IconChip icon={icon} tone={tone} />
        {badge ? <Badge label={badge} tone={badgeTone} /> : null}
      </View>

      <View style={styles.bottom}>
        <Text style={styles.label} numberOfLines={1}>
          {label}
        </Text>
        <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
          {groupDigits(value)} <Text style={styles.currency}>₫</Text>
        </Text>
        <Text style={[styles.trend, { color: trendColor }]} numberOfLines={1}>
          {trend}
        </Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 132,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  bottom: {
    gap: 4,
  },
  label: {
    ...type.fieldLabel,
    color: colors.label,
    textTransform: 'uppercase',
  },
  value: {
    ...type.titleLg,
    fontFamily: 'JetBrainsMono_800ExtraBold',
    color: colors.onSurface,
    letterSpacing: -0.25,
  },
  currency: {
    ...type.bodySm,
    fontFamily: 'JetBrainsMono_700Bold',
    color: colors.muted,
  },
  trend: {
    ...type.badge,
  },
});
