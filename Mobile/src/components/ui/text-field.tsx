import type { LucideIcon } from 'lucide-react-native';
import { forwardRef, type ComponentRef, type ReactNode } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import { colors, radius, type } from '@/theme/tokens';

type Props = TextInputProps & {
  label?: string;
  icon?: LucideIcon;
  error?: string;
  /** Nút/nhãn bên phải input (ví dụ icon mắt). */
  right?: ReactNode;
  containerStyle?: ViewStyle;
};

export const TextField = forwardRef<ComponentRef<typeof TextInput>, Props>(function TextField(
  { label, icon: Icon, error, right, containerStyle, style, ...rest },
  ref,
) {
  return (
    <View style={[styles.container, containerStyle]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}

      <View style={[styles.box, !!error && styles.boxError]}>
        {Icon ? <Icon size={20} color={colors.muted} strokeWidth={1.75} /> : null}
        <TextInput
          ref={ref}
          placeholderTextColor={colors.faint}
          style={[styles.input, style]}
          {...rest}
        />
        {right}
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    gap: 4,
  },
  label: {
    ...type.fieldLabel,
    color: colors.label,
    textTransform: 'uppercase',
  },
  box: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.control,
  },
  boxError: {
    borderColor: colors.danger,
  },
  input: {
    flex: 1,
    ...type.bodyMd,
    color: colors.onSurface,
    paddingVertical: 10,
  },
  error: {
    ...type.badge,
    color: colors.dangerText,
  },
});
