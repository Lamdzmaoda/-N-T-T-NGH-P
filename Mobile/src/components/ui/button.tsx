import type { LucideIcon } from 'lucide-react-native';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  type PressableProps,
  type ViewStyle,
} from 'react-native';

import { BouncingPressable } from '@/components/ui/bouncing-pressable';
import { colors, radius, shadow, type } from '@/theme/tokens';

type Variant = 'primary' | 'outline' | 'dashed' | 'ghost';

type Props = Omit<PressableProps, 'children'> & {
  label: string;
  variant?: Variant;
  icon?: LucideIcon;
  loading?: boolean;
  style?: ViewStyle;
};

export function Button({
  label,
  variant = 'primary',
  icon: Icon,
  loading = false,
  disabled,
  style,
  ...rest
}: Props) {
  const isPrimary = variant === 'primary';
  const fg = isPrimary ? colors.onPrimary : colors.onSurface;
  const isDisabled = disabled || loading;

  return (
    <BouncingPressable
      accessibilityRole="button"
      disabled={isDisabled}
      scaleTo={0.96}
      rippleColor={isPrimary ? 'rgba(255, 255, 255, 0.25)' : 'rgba(15, 118, 110, 0.14)'}
      style={[
        styles.base,
        variantStyles[variant],
        isPrimary && shadow.primaryButton,
        isDisabled && styles.disabled,
        style,
      ]}
      {...rest}>
      {loading ? (
        <ActivityIndicator size="small" color={fg} />
      ) : Icon ? (
        <Icon size={16} color={fg} strokeWidth={2} />
      ) : null}
      <Text style={[styles.label, { color: fg }]}>{label}</Text>
    </BouncingPressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 20,
    borderRadius: radius.control,
    borderWidth: 1,
  },
  label: {
    ...type.labelLg,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  disabled: {
    opacity: 0.6,
  },
});

const variantStyles: Record<Variant, ViewStyle> = {
  primary: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  outline: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  },
  dashed: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderStyle: 'dashed',
  },
  ghost: {
    backgroundColor: 'transparent',
    borderColor: 'transparent',
  },
};
