import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { colors } from '@/theme/tokens';

export type DonutSlice = {
  value: number;
  color: string;
};

type Props = {
  data: DonutSlice[];
  size?: number;
  strokeWidth?: number;
  /** Nội dung ở giữa vòng donut. */
  children?: ReactNode;
};

const R = 38;
const CIRCUMFERENCE = 2 * Math.PI * R;

/** Donut chart vẽ bằng SVG, giữ đúng tỉ lệ như file HTML. */
export function DonutChart({ data, size = 144, strokeWidth = 14, children }: Props) {
  const total = data.reduce((sum, item) => sum + item.value, 0) || 1;

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Circle
          cx={50}
          cy={50}
          r={R}
          fill="none"
          stroke={colors.border}
          strokeWidth={strokeWidth}
        />

        {data.map((item, index) => {
          const length = (item.value / total) * CIRCUMFERENCE;
          const previous = data
            .slice(0, index)
            .reduce((sum, slice) => sum + slice.value, 0);
          const dashOffset = -(previous / total) * CIRCUMFERENCE;

          return (
            <Circle
              key={index}
              cx={50}
              cy={50}
              r={R}
              fill="none"
              stroke={item.color}
              strokeWidth={strokeWidth}
              strokeDasharray={`${length} ${CIRCUMFERENCE - length}`}
              strokeDashoffset={dashOffset}
              transform="rotate(-90 50 50)"
            />
          );
        })}
      </Svg>

      <View style={styles.center}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
