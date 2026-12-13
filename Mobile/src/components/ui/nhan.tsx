import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius, toneMap, type, type Tone } from '@/theme/tokens';

type Variant = Tone | 'neutral' | 'onPrimary';

type Props = {
  children: ReactNode;
  variant?: Variant;
  style?: StyleProp<ViewStyle>;
};

/** Nhãn nhỏ dạng pill: "3 ví", "82%", "PRO", "Cần thu"… */
export function Nhan({ children, variant = 'neutral', style }: Props) {
  const palette =
    variant === 'onPrimary'
      ? { bg: colors.whiteSoft, fg: colors.onPrimary }
      : variant === 'neutral'
        ? { bg: colors.surfaceContainer, fg: colors.onSurfaceVariant }
        : { bg: toneMap[variant].bg, fg: toneMap[variant].fg };

  return (
    <View style={[styles.pill, { backgroundColor: palette.bg }, style]}>
      <Text style={[styles.text, { color: palette.fg }]} numberOfLines={1}>
        {children}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radius.full,
    alignSelf: 'flex-start',
  },
  text: {
    ...type.labelSm,
  },
});
