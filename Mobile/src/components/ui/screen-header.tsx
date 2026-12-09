import { ArrowLeft } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, type } from '@/theme/tokens';

type Props = {
  title: string;
  onBack?: () => void;
  /** Nút bên phải (tuỳ chọn). */
  right?: React.ReactNode;
};

/** Header 56px cho các màn stack: nút quay lại (nếu có) + tiêu đề giữa. */
export function ScreenHeader({ title, onBack, right }: Props) {
  return (
    <View style={styles.bar}>
      {onBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Quay lại"
          onPress={onBack}
          style={({ pressed }) => [styles.side, pressed && styles.pressed]}>
          <ArrowLeft size={20} color={colors.onSurface} strokeWidth={1.75} />
        </Pressable>
      ) : (
        <View style={styles.side} />
      )}

      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>

      <View style={[styles.side, styles.sideRight]}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  side: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sideRight: {
    width: 'auto',
    minWidth: 44,
    alignItems: 'flex-end',
  },
  title: {
    ...type.titleSm,
    color: colors.onSurface,
    flex: 1,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.8,
  },
});
