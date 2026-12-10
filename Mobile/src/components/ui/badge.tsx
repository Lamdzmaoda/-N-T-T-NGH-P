import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, type } from '@/theme/tokens';
import { toneMap, type Tone } from '@/theme/tokens';

type Props = {
  label: string;
  tone?: Tone;
  /** Hiện chấm tròn nhỏ trước chữ. */
  dot?: boolean;
};

/** Badge nhỏ 11px, bo 6, nền tint + viền cùng tông. */
export function Badge({ label, tone = 'primary', dot = false }: Props) {
  const t = toneMap[tone];

  return (
    <View style={[styles.base, { backgroundColor: t.bg, borderColor: t.border }]}>
      {dot ? <View style={[styles.dot, { backgroundColor: t.fg }]} /> : null}
      <Text style={[styles.text, { color: t.fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.badge,
    borderWidth: 1,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  text: {
    ...type.badge,
    color: colors.onSurface,
  },
});
