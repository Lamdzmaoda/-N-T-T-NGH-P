import { StyleSheet, Text, TextInput, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';

import { describeVndAmount, formatMoneyInput } from '@/lib/format';
import { colors, radius, type } from '@/theme/tokens';

type MoneyInputProps = {
  value: string;
  onChangeDigits: (digits: string) => void;
  placeholder?: string;
  inputStyle?: StyleProp<TextStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  maxLength?: number;
  suffix?: string;
};

/**
 * Ô nhập số tiền tự động phân tách hàng nghìn và hiển thị nhận diện bằng chữ
 * (VD: 500.000 → "500 nghìn đồng", 20.000.000 → "20 triệu đồng").
 */
export function MoneyInput({
  value,
  onChangeDigits,
  placeholder = '0',
  inputStyle,
  containerStyle,
  maxLength = 15,
  suffix = '₫',
}: MoneyInputProps) {
  const formatted = formatMoneyInput(value);
  const hint = describeVndAmount(value);

  const handleChange = (text: string) => {
    const raw = text.replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, '');
    onChangeDigits(raw.slice(0, maxLength));
  };

  return (
    <View style={[styles.wrap, containerStyle]}>
      <View style={styles.inputRow}>
        <TextInput
          value={formatted}
          onChangeText={handleChange}
          placeholder={placeholder}
          placeholderTextColor={colors.faint}
          keyboardType="number-pad"
          style={[styles.input, inputStyle]}
          maxLength={maxLength + 4}
        />
        {suffix ? <Text style={styles.suffix}>{suffix}</Text> : null}
      </View>
      {hint ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>Nhận diện: {hint}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 6,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  input: {
    flex: 1,
    minHeight: 48,
    paddingHorizontal: 14,
    paddingRight: 36,
    borderRadius: radius.control,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    ...type.titleMd,
    color: colors.onSurface,
    fontVariant: ['tabular-nums'],
  },
  suffix: {
    position: 'absolute',
    right: 14,
    ...type.titleMd,
    color: colors.onSurfaceVariant,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: colors.secondaryContainer,
  },
  badgeText: {
    ...type.labelSm,
    color: colors.onSecondaryContainer,
  },
});
