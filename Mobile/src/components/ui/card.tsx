import { StyleSheet, View, type ViewProps } from 'react-native';

import { colors, radius, shadow } from '@/theme/tokens';

type Props = ViewProps & {
  /** Bỏ padding mặc định khi card cần tự chia layout. */
  padded?: boolean;
  /** Card nền tint thay vì trắng. */
  tinted?: boolean;
};

/** Card trắng, viền 1px #E2E8F0, bo 16, shadow rất nhẹ — giống HTML. */
export function Card({ style, padded = true, tinted = false, ...rest }: Props) {
  return (
    <View
      style={[
        styles.base,
        padded && styles.padded,
        tinted && styles.tinted,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.card,
    ...shadow.card,
  },
  padded: {
    padding: 16,
  },
  tinted: {
    backgroundColor: colors.primaryTint,
    borderColor: 'rgba(37,99,235,0.20)',
  },
});
