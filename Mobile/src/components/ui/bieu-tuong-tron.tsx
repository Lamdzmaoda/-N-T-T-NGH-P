import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { colors, radius, toneMap, type Tone } from '@/theme/tokens';

type Props = {
  icon: LucideIcon;
  tone?: Tone;
  /** Kích thước vòng tròn (mặc định 40). */
  size?: number;
  /** Nền đặc màu primary thay vì nền tonal. */
  solid?: boolean;
};

const SOLID: Record<Tone, string> = {
  primary: colors.primary,
  success: colors.success,
  danger: colors.error,
  warning: colors.tertiary,
  purple: colors.secondary,
};

/** Vòng tròn chứa icon, dùng cho danh sách giao dịch, ví, tiện ích… */
export function BieuTuongTron({ icon: Icon, tone = 'primary', size = 40, solid = false }: Props) {
  const palette = toneMap[tone];
  const backgroundColor = solid ? SOLID[tone] : palette.bg;
  const color = solid ? colors.onPrimary : palette.fg;
  const iconSize = Math.round(size * 0.5);

  return (
    <View
      style={[
        styles.base,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor,
        },
      ]}>
      <Icon size={iconSize} color={color} strokeWidth={1.75} />
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    flexShrink: 0,
  },
});
