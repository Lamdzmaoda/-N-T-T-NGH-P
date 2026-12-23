import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius, shadow } from '@/theme/tokens';

type Props = {
  children: ReactNode;
  /** Thẻ có padding 16 mặc định giống p-lg trong thiết kế. */
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Thẻ trắng bo 20px, đổ bóng nhẹ — khối nội dung chính của toàn app. */
export function The({ children, padded = true, style }: Props) {
  return <View style={[styles.card, padded && styles.padded, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    ...shadow.card,
  },
  padded: {
    padding: 16,
  },
});
