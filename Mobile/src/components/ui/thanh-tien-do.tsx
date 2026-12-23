import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius, toneMap, type Tone } from '@/theme/tokens';

type Props = {
  /** Phần trăm 0..100+ (tự kẹp khi tô màu). */
  percent: number;
  tone?: Tone;
  color?: string;
  /** Độ dày thanh (mặc định 8). */
  height?: number;
  trackColor?: string;
  style?: StyleProp<ViewStyle>;
};

/** Thanh tiến độ bo tròn như progress trong thiết kế. */
export function ThanhTienDo({
  percent,
  tone = 'primary',
  color,
  height = 8,
  trackColor = colors.surfaceContainer,
  style,
}: Props) {
  const safe = Number.isFinite(percent) ? Math.max(0, Math.min(100, percent)) : 0;
  const fill = color ?? (tone === 'primary' ? colors.primary : toneMap[tone].fg);

  return (
    <View style={[styles.track, { height, backgroundColor: trackColor }, style]}>
      <View style={[styles.fill, { width: `${safe}%`, backgroundColor: fill }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radius.full,
  },
});
