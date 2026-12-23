import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { radius, toneMap, type Tone } from '@/theme/tokens';

type Props = {
  icon: LucideIcon;
  tone?: Tone;
  /** Cạnh của ô vuông, mặc định 40. */
  size?: number;
  style?: ViewStyle;
};

/** Ô icon nền tint 40×40 (dùng khắp các card/list). */
export function IconChip({ icon: Icon, tone = 'primary', size = 40, style }: Props) {
  const t = toneMap[tone];

  return (
    <View
      style={[
        styles.base,
        { width: size, height: size, backgroundColor: t.bg, borderColor: t.border },
        style,
      ]}>
      <Icon size={size * 0.5} color={t.fg} strokeWidth={1.75} />
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.control,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});
