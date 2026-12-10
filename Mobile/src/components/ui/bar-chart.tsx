import { StyleSheet, Text, View } from 'react-native';
import Svg, { G, Rect } from 'react-native-svg';

import { colors, type } from '@/theme/tokens';

export type CashFlowPoint = {
  label: string;
  income: number;
  expense: number;
};

type Props = {
  data: CashFlowPoint[];
  height?: number;
};

const BAR_W = 10;
const BAR_GAP = 4;
const GROUP_W = 44;
const TOP_PAD = 8;

/** Biểu đồ cột nhóm Thu / Chi, không lưới, đầu cột bo nhẹ. */
export function BarChart({ data, height = 112 }: Props) {
  const max = Math.max(1, ...data.flatMap((d) => [d.income, d.expense]));
  const plotH = height - TOP_PAD;
  const width = Math.max(data.length * GROUP_W, 1);
  const pairW = BAR_W * 2 + BAR_GAP;

  return (
    <View>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        {data.map((d, i) => {
          const x = i * GROUP_W + (GROUP_W - pairW) / 2;
          const incomeH = (d.income / max) * plotH;
          const expenseH = (d.expense / max) * plotH;

          return (
            <G key={d.label}>
              <Rect
                x={x}
                y={height - incomeH}
                width={BAR_W}
                height={incomeH}
                rx={2}
                fill={colors.primary}
              />
              <Rect
                x={x + BAR_W + BAR_GAP}
                y={height - expenseH}
                width={BAR_W}
                height={expenseH}
                rx={2}
                fill={colors.tertiary}
              />
            </G>
          );
        })}
      </Svg>

      <View style={styles.labels}>
        {data.map((d) => (
          <Text key={d.label} style={styles.label}>
            {d.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  labels: {
    flexDirection: 'row',
    marginTop: 4,
  },
  label: {
    ...type.badge,
    color: colors.muted,
    flex: 1,
    textAlign: 'center',
  },
});
