import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, type } from '@/theme/tokens';

export type DiemDongTien = {
  label: string;
  income: number;
  expense: number;
};

type Props = {
  data: DiemDongTien[];
  /** Chiều cao vùng cột (mặc định 80). */
  height?: number;
  incomeColor?: string;
  expenseColor?: string;
};

/**
 * Biểu đồ cột đôi Thu / Chi đúng thiết kế: cột mảnh bo tròn, không lưới,
 * nhãn tháng bên dưới, tháng hiện tại tô màu primary.
 */
export function BieuDoDongTien({
  data,
  height = 80,
  incomeColor = colors.primary,
  expenseColor = colors.tertiary,
}: Props) {
  const max = Math.max(1, ...data.flatMap((d) => [d.income, d.expense]));

  return (
    <View style={styles.row}>
      {data.map((item, index) => {
        const active = index === data.length - 1;
        const incomeH = Math.max(3, (item.income / max) * height);
        const expenseH = Math.max(3, (item.expense / max) * height);

        return (
          <View key={`${item.label}-${index}`} style={styles.col}>
            <View style={[styles.bars, { height }]}>
              <View
                style={[
                  styles.bar,
                  { height: incomeH, backgroundColor: incomeColor },
                ]}
              />
              <View
                style={[
                  styles.bar,
                  { height: expenseH, backgroundColor: expenseColor },
                ]}
              />
            </View>
            <Text style={[styles.label, active && styles.labelActive]} numberOfLines={1}>
              {item.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  col: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  bars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
  },
  bar: {
    width: 10,
    borderRadius: radius.full,
  },
  label: {
    ...type.labelSm,
    color: colors.onSurfaceVariant,
  },
  labelActive: {
    color: colors.primary,
    fontFamily: type.labelMd.fontFamily,
  },
});
