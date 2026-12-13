// Màn hình Xác thực mã OTP
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { ShieldCheck, X } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  View,
  type TextInputInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getErrorMessage } from '@/lib/errorHandler';
import { useAuthStore } from '@/stores/useAuthStore';
import { otpStyles as styles } from '@/styles/otp.styles';
import { colors } from '@/theme/tokens';

const OTP_LENGTH = 6;
const RESEND_SECONDS = 45;
const EMPTY_CODE = Array.from({ length: OTP_LENGTH }, () => '');

export default function VerifyOtpScreen() {
  const { email: emailParam } = useLocalSearchParams<{ email?: string }>();
  const verifyOtp = useAuthStore((s) => s.verifyOtp);
  const resendOtp = useAuthStore((s) => s.resendOtp);
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);

  const email = emailParam || user?.email || '';

  const [digits, setDigits] = useState<string[]>(EMPTY_CODE);
  const [focused, setFocused] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sending, setSending] = useState(false);
  const [seconds, setSeconds] = useState(RESEND_SECONDS);

  const inputs = useRef<(TextInputInstance | null)[]>([]);

  // Đếm ngược thời gian được gửi lại mã.
  useEffect(() => {
    if (seconds <= 0) return;
    const timer = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  if (token) {
    return <Redirect href="/" />;
  }

  const focusAt = (index: number) => {
    inputs.current[index]?.focus();
  };

  const handleChange = (text: string, index: number) => {
    const digitsOnly = text.replace(/\D/g, '');
    setError(null);

    if (!digitsOnly) {
      setDigits((prev) => {
        const next = [...prev];
        next[index] = '';
        return next;
      });
      return;
    }

    const isPaste =
      digitsOnly.length >= OTP_LENGTH ||
      (digitsOnly.length > 1 && digits[index] === '');

    if (isPaste) {
      // Dán / autofill mã OTP: rải các chữ số vào ô tương ứng.
      const start = digitsOnly.length >= OTP_LENGTH ? 0 : index;
      setDigits((prev) => {
        const next = [...prev];
        for (let i = 0; i < digitsOnly.length && start + i < OTP_LENGTH; i++) {
          next[start + i] = digitsOnly[i];
        }
        return next;
      });
      const last = Math.min(start + digitsOnly.length, OTP_LENGTH) - 1;
      focusAt(last);
      return;
    }

    const digit = digitsOnly.slice(-1);
    setDigits((prev) => {
      const next = [...prev];
      next[index] = digit;
      return next;
    });
    if (index < OTP_LENGTH - 1) {
      focusAt(index + 1);
    }
  };

  const handleKeyPress = (key: string, index: number) => {
    if (key === 'Backspace' && !digits[index] && index > 0) {
      focusAt(index - 1);
    }
  };

  const onSubmit = async () => {
    const code = digits.join('');

    if (code.length < OTP_LENGTH) {
      setError('Vui lòng nhập đủ 6 chữ số OTP.');
      const firstEmpty = digits.findIndex((digit) => !digit);
      focusAt(firstEmpty === -1 ? 0 : firstEmpty);
      return;
    }

    if (!email) {
      setError('Không tìm thấy email. Vui lòng đăng ký lại.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await verifyOtp(email, code);
      router.replace('/');
    } catch (err) {
      setError(
        getErrorMessage(err, 'Mã OTP không chính xác hoặc đã hết hạn.'),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const onResend = async () => {
    if (seconds > 0 || sending || !email) return;

    setSending(true);
    setDigits(EMPTY_CODE);
    setError(null);
    setSeconds(RESEND_SECONDS);
    focusAt(0);

    try {
      await resendOtp(email);
    } catch {
      // Store đã hiển thị toast lỗi.
    } finally {
      setSending(false);
    }
  };

  const timerLabel =
    seconds > 0 ? `00:${String(seconds).padStart(2, '0')}` : 'Hết hạn';

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <StatusBar barStyle="dark-content" />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.wrap}>
            <View style={styles.card}>
              <View style={styles.topRow}>
                <View style={styles.topLeft}>
                  <View style={styles.iconTile}>
                    <ShieldCheck
                      size={18}
                      color={colors.onSecondaryContainer}
                      strokeWidth={1.75}
                    />
                  </View>
                  <Text style={styles.title}>Xác thực OTP</Text>
                </View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Quay lại đăng ký"
                  hitSlop={8}
                  onPress={() => router.replace('/register')}
                  style={({ pressed }) => [
                    styles.closeBtn,
                    pressed && styles.pressed,
                  ]}>
                  <X size={18} color={colors.onSurfaceVariant} strokeWidth={1.75} />
                </Pressable>
              </View>

              <Text style={styles.desc}>
                Nhập 6 số gửi đến{' '}
                <Text style={styles.descEmail}>
                  {email || 'email đăng ký của bạn'}
                </Text>
              </Text>

              <View style={styles.fieldGroup}>
                <View style={styles.otpRow}>
                  {digits.map((digit, index) => (
                    <TextInput
                      key={index}
                      ref={(node) => {
                        inputs.current[index] = node;
                      }}
                      value={digit}
                      onChangeText={(text) => handleChange(text, index)}
                      onKeyPress={(event) =>
                        handleKeyPress(event.nativeEvent.key, index)
                      }
                      onFocus={() => setFocused(index)}
                      onBlur={() =>
                        setFocused((current) =>
                          current === index ? null : current,
                        )
                      }
                      maxLength={OTP_LENGTH}
                      keyboardType="number-pad"
                      inputMode="numeric"
                      textContentType="oneTimeCode"
                      autoComplete="one-time-code"
                      selectTextOnFocus
                      placeholder="•"
                      placeholderTextColor={colors.outline}
                      accessibilityLabel={`Chữ số OTP thứ ${index + 1}`}
                      style={[
                        styles.otpInput,
                        focused === index && styles.otpInputFocused,
                      ]}
                    />
                  ))}
                </View>

                {!!error && <Text style={styles.errorText}>{error}</Text>}
              </View>

              <View style={styles.resendRow}>
                <Text style={styles.timer}>{timerLabel}</Text>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Gửi lại mã"
                  disabled={seconds > 0 || sending}
                  hitSlop={8}
                  onPress={() => void onResend()}
                  style={styles.resendBtn}>
                  <Text
                    style={[
                      styles.resendText,
                      seconds <= 0 && !sending && styles.resendTextActive,
                    ]}>
                    {sending ? 'Đang gửi...' : 'Gửi lại mã'}
                  </Text>
                </Pressable>
              </View>

              <Pressable
                accessibilityRole="button"
                disabled={submitting}
                onPress={() => void onSubmit()}
                style={({ pressed }) => [
                  styles.submit,
                  (pressed || submitting) && styles.pressed,
                  submitting && styles.submitDisabled,
                ]}>
                <Text style={styles.submitText}>
                  {submitting ? 'Đang xác thực...' : 'Xác nhận'}
                </Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
