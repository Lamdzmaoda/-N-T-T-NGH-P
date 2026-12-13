import { StyleSheet, View } from 'react-native';

import { colors, radius } from '@/theme/tokens';
import type { Tone } from '@/theme/tokens';

type Props = {
  /** 0..100 (lớn hơn 100 sẽ bị kẹp khi vẽ). */
  percent: number;
  height?: number;
  /** Bỏ trống để tự chọn màu: <80 xanh, 80–99 cam, ≥100 đỏ. */
  tone?: Tone;
};

export function ProgressBar({ percent, height = 8, tone }: Props) {
  const safe = Math.max(0, Math.min(percent, 100));
  const auto: Tone = percent >= 100 ? 'danger' : percent >= 80 ? 'warning' : 'primary';
  const barColor = colors[tone ?? auto] as string;

  return (
    <View style={[styles.track, { height, borderRadius: height / 2 }]}>
      <View
        style={{
          width: `${safe}%`,
          height: '100%',
          borderRadius: height / 2,
          backgroundColor: barColor,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    backgroundColor: colors.background,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
});
