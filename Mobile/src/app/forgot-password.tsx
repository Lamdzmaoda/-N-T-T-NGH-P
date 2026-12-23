// Màn hình Quên mật khẩu (3 bước: Nhập Email -> Xác thực OTP -> Đặt mật khẩu mới)
import { zodResolver } from '@hookform/resolvers/zod';
import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, router } from 'expo-router';
import { ArrowLeft, ArrowRight, Eye, EyeOff, KeyRound, Mail, ShieldCheck } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { z } from 'zod';

import { getErrorMessage } from '@/lib/errorHandler';
import { toast } from '@/lib/toast';
import { authService } from '@/services/authService';
import { useAuthStore } from '@/stores/useAuthStore';
import { authStyles as styles } from '@/styles/auth.styles';
import { otpStyles } from '@/styles/otp.styles';
import { colors, radius, type } from '@/theme/tokens';

const OTP_LENGTH = 6;
const RESEND_SECONDS = 45;
const EMPTY_CODE = Array.from({ length: OTP_LENGTH }, () => '');

const emailSchema = z.object({
  email: z.string().trim().min(1, 'Vui lòng nhập email').email('Email không hợp lệ'),
});
type EmailForm = z.infer<typeof emailSchema>;

const resetSchema = z
  .object({
    password: z.string().min(8, 'Mật khẩu phải có ít nhất 8 ký tự'),
    confirmPassword: z.string().min(1, 'Vui lòng xác nhận lại mật khẩu'),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: 'Mật khẩu xác nhận không khớp',
    path: ['confirmPassword'],
  });
type ResetForm = z.infer<typeof resetSchema>;

function getPasswordStrength(pw: string): { label: string; color: string; level: number } {
  if (!pw) return { label: '', color: colors.outlineVariant, level: 0 };
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 1) return { label: 'Yếu', color: colors.error, level: 1 };
  if (score <= 2) return { label: 'Trung bình', color: colors.warning, level: 2 };
  return { label: 'Mạnh', color: colors.success, level: 3 };
}

export default function ForgotPasswordScreen() {
  const token = useAuthStore((s) => s.token);

  const [step, setStep] = useState<'email' | 'verify' | 'reset'>('email');
  const [email, setEmail] = useState('');
  const [verifiedOtp, setVerifiedOtp] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // OTP state
  const [digits, setDigits] = useState<string[]>(EMPTY_CODE);
  const [otpFocused, setOtpFocused] = useState<number | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const otpInputs = useRef<(TextInputInstance | null)[]>([]);

  // Password visibility & focus
  const [focusedField, setFocusedField] = useState<'email' | 'password' | 'confirmPassword' | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const emailForm = useForm<EmailForm>({
    resolver: zodResolver(emailSchema),
    mode: 'onTouched',
    defaultValues: { email: '' },
  });

  const resetForm = useForm<ResetForm>({
    resolver: zodResolver(resetSchema),
    mode: 'onTouched',
    defaultValues: { password: '', confirmPassword: '' },
  });

  const watchedPassword = useWatch({ control: resetForm.control, name: 'password' }) ?? '';
  const strength = getPasswordStrength(watchedPassword);

  useEffect(() => {
    if (seconds <= 0) return;
    const timer = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  if (token) {
    return <Redirect href="/" />;
  }

  const onSendOtp = emailForm.handleSubmit(async (values) => {
    setSubmitting(true);
    try {
      await authService.forgotPassword(values.email);
      setEmail(values.email);
      setDigits(EMPTY_CODE);
      setOtpError(null);
      setSeconds(RESEND_SECONDS);
      setStep('verify');
      toast.success('Mã OTP đã được gửi tới email của bạn');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Không thể gửi mã OTP'));
    } finally {
      setSubmitting(false);
    }
  });

  const handleOtpChange = (text: string, index: number) => {
    const digitsOnly = text.replace(/\D/g, '');
    setOtpError(null);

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
      const start = digitsOnly.length >= OTP_LENGTH ? 0 : index;
      setDigits((prev) => {
        const next = [...prev];
        for (let i = 0; i < digitsOnly.length && start + i < OTP_LENGTH; i++) {
          next[start + i] = digitsOnly[i];
        }
        return next;
      });
      const last = Math.min(start + digitsOnly.length, OTP_LENGTH) - 1;
      otpInputs.current[last]?.focus();
      return;
    }

    const digit = digitsOnly.slice(-1);
    setDigits((prev) => {
      const next = [...prev];
      next[index] = digit;
      return next;
    });
    if (index < OTP_LENGTH - 1) {
      otpInputs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyPress = (key: string, index: number) => {
    if (key === 'Backspace' && !digits[index] && index > 0) {
      otpInputs.current[index - 1]?.focus();
    }
  };

  const onVerifyOtp = async () => {
    const code = digits.join('');
    if (code.length < OTP_LENGTH) {
      setOtpError('Vui lòng nhập đủ 6 chữ số OTP.');
      const firstEmpty = digits.findIndex((d) => !d);
      otpInputs.current[firstEmpty === -1 ? 0 : firstEmpty]?.focus();
      return;
    }

    setSubmitting(true);
    setOtpError(null);
    try {
      await authService.verifyResetOtp(email, code);
      setVerifiedOtp(code);
      setStep('reset');
      toast.success('Xác thực OTP thành công, hãy đặt mật khẩu mới');
    } catch (error) {
      const msg = getErrorMessage(error, 'Mã OTP không chính xác hoặc đã hết hạn');
      setOtpError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const onResendOtp = async () => {
    if (seconds > 0 || resending) return;
    setResending(true);
    try {
      await authService.forgotPassword(email);
      setSeconds(RESEND_SECONDS);
      toast.success('Đã gửi lại mã OTP mới');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Không thể gửi lại mã OTP'));
    } finally {
      setResending(false);
    }
  };

  const onResetPassword = resetForm.handleSubmit(async (values) => {
    setSubmitting(true);
    try {
      await authService.resetPassword({
        email,
        otp: verifiedOtp,
        newPassword: values.password,
      });
      toast.success('Đặt lại mật khẩu thành công, hãy đăng nhập lại');
      router.replace('/login');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Không thể đặt lại mật khẩu'));
    } finally {
      setSubmitting(false);
    }
  });

  const handleChangeEmail = () => {
    emailForm.setValue('email', email);
    setStep('email');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <StatusBar barStyle="dark-content" />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={[styles.scroll, styles.scrollLogin]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <View style={styles.brandRow}>
              <View style={styles.brandLeft}>
                <LinearGradient
                  colors={[colors.primary, colors.primaryContainer]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.logo}>
                  <Text style={styles.logoText}>M</Text>
                </LinearGradient>
                <Text style={styles.brandName}>MoniQ</Text>
              </View>
              <View style={styles.secureBadge}>
                <Text style={styles.secureText}>Khôi phục</Text>
              </View>
            </View>

            <View style={[styles.headline, styles.headlineLogin]}>
              <Text style={styles.heading}>
                {step === 'email'
                  ? 'Quên mật khẩu'
                  : step === 'verify'
                    ? 'Xác thực OTP'
                    : 'Đặt mật khẩu mới'}
              </Text>
              <Text style={styles.subheading}>
                {step === 'email'
                  ? 'Nhập email đã đăng ký, chúng tôi sẽ gửi mã OTP 6 chữ số để đặt lại mật khẩu.'
                  : step === 'verify'
                    ? `Mã OTP đã gửi tới ${email}. Mã có hiệu lực 10 phút.`
                    : `OTP đã được xác thực. Nhập mật khẩu mới cho tài khoản ${email}.`}
              </Text>
            </View>
          </View>

          {step === 'email' && (
            <View style={styles.card}>
              <View style={styles.field}>
                <Text style={styles.label}>Email</Text>
                <Controller
                  control={emailForm.control}
                  name="email"
                  render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
                    <>
                      <View
                        style={[
                          styles.inputWrap,
                          focusedField === 'email' && styles.inputWrapFocused,
                          error && styles.inputWrapError,
                        ]}>
                        <Mail size={18} color={colors.outline} />
                        <TextInput
                          style={styles.input}
                          placeholder="nhapemail@domain.com"
                          placeholderTextColor={colors.outline}
                          keyboardType="email-address"
                          autoCapitalize="none"
                          autoCorrect={false}
                          returnKeyType="done"
                          value={value}
                          onChangeText={onChange}
                          onFocus={() => setFocusedField('email')}
                          onBlur={() => {
                            setFocusedField(null);
                            onBlur();
                          }}
                          onSubmitEditing={() => void onSendOtp()}
                        />
                      </View>
                      {error?.message ? (
                        <Text style={styles.errorText}>{error.message}</Text>
                      ) : null}
                    </>
                  )}
                />
              </View>

              <Pressable
                disabled={submitting}
                onPress={() => void onSendOtp()}
                style={({ pressed }) => [
                  styles.submit,
                  (pressed || submitting) && styles.pressed,
                  submitting && styles.submitDisabled,
                ]}>
                {submitting ? (
                  <ActivityIndicator size="small" color={colors.onPrimary} />
                ) : (
                  <>
                    <Text style={styles.submitText}>Gửi mã OTP</Text>
                    <ArrowRight size={16} color={colors.onPrimary} strokeWidth={2.5} />
                  </>
                )}
              </Pressable>
            </View>
          )}

          {step === 'verify' && (
            <View style={styles.card}>
              <View style={localStyles.otpIconRow}>
                <View style={localStyles.otpIconBadge}>
                  <ShieldCheck size={24} color={colors.primary} />
                </View>
                <Text style={localStyles.otpHint}>Nhập 6 chữ số trong email của bạn</Text>
              </View>

              <View style={otpStyles.otpRow}>
                {digits.map((digit, index) => (
                  <TextInput
                    key={index}
                    ref={(el) => {
                      otpInputs.current[index] = el;
                    }}
                    style={[
                      otpStyles.otpInput,
                      otpFocused === index && otpStyles.otpInputFocused,
                      otpError ? { borderColor: colors.error } : null,
                    ]}
                    keyboardType="number-pad"
                    maxLength={index === 0 ? OTP_LENGTH : 1}
                    value={digit}
                    onChangeText={(text) => handleOtpChange(text, index)}
                    onKeyPress={({ nativeEvent }) => handleOtpKeyPress(nativeEvent.key, index)}
                    onFocus={() => setOtpFocused(index)}
                    onBlur={() => setOtpFocused(null)}
                    textContentType="oneTimeCode"
                    autoFocus={index === 0}
                  />
                ))}
              </View>

              {otpError ? <Text style={otpStyles.errorText}>{otpError}</Text> : null}

              <Pressable
                disabled={submitting}
                onPress={() => void onVerifyOtp()}
                style={({ pressed }) => [
                  styles.submit,
                  (pressed || submitting) && styles.pressed,
                  submitting && styles.submitDisabled,
                ]}>
                {submitting ? (
                  <ActivityIndicator size="small" color={colors.onPrimary} />
                ) : (
                  <>
                    <Text style={styles.submitText}>Xác nhận</Text>
                    <ArrowRight size={16} color={colors.onPrimary} strokeWidth={2.5} />
                  </>
                )}
              </Pressable>

              <View style={localStyles.verifyActions}>
                <Pressable onPress={onResendOtp} disabled={seconds > 0 || resending}>
                  <Text
                    style={[
                      styles.forgotText,
                      (seconds > 0 || resending) && { color: colors.outline },
                    ]}>
                    {seconds > 0
                      ? `Gửi lại mã (${seconds}s)`
                      : resending
                        ? 'Đang gửi...'
                        : 'Gửi lại mã'}
                  </Text>
                </Pressable>

                <Pressable onPress={handleChangeEmail}>
                  <Text style={styles.forgotText}>Đổi email</Text>
                </Pressable>
              </View>
            </View>
          )}

          {step === 'reset' && (
            <View style={styles.card}>
              <View style={styles.field}>
                <Text style={styles.label}>Mật khẩu mới</Text>
                <Controller
                  control={resetForm.control}
                  name="password"
                  render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
                    <>
                      <View
                        style={[
                          styles.inputWrap,
                          focusedField === 'password' && styles.inputWrapFocused,
                          error && styles.inputWrapError,
                        ]}>
                        <KeyRound size={18} color={colors.outline} />
                        <TextInput
                          style={styles.input}
                          placeholder="Tối thiểu 8 ký tự"
                          placeholderTextColor={colors.outline}
                          secureTextEntry={!showPassword}
                          autoCapitalize="none"
                          autoCorrect={false}
                          returnKeyType="next"
                          value={value}
                          onChangeText={onChange}
                          onFocus={() => setFocusedField('password')}
                          onBlur={() => {
                            setFocusedField(null);
                            onBlur();
                          }}
                        />
                        <Pressable hitSlop={8} onPress={() => setShowPassword((v) => !v)}>
                          {showPassword ? (
                            <EyeOff size={18} color={colors.outline} />
                          ) : (
                            <Eye size={18} color={colors.outline} />
                          )}
                        </Pressable>
                      </View>
                      {error?.message ? (
                        <Text style={styles.errorText}>{error.message}</Text>
                      ) : null}
                    </>
                  )}
                />

                {strength.level > 0 && (
                  <View style={localStyles.strengthRow}>
                    <View style={localStyles.strengthBars}>
                      {[1, 2, 3].map((lvl) => (
                        <View
                          key={lvl}
                          style={[
                            localStyles.strengthBar,
                            {
                              backgroundColor:
                                strength.level >= lvl ? strength.color : colors.outlineVariant,
                            },
                          ]}
                        />
                      ))}
                    </View>
                    <Text style={[localStyles.strengthLabel, { color: strength.color }]}>
                      {strength.label}
                    </Text>
                  </View>
                )}
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Nhập lại mật khẩu mới</Text>
                <Controller
                  control={resetForm.control}
                  name="confirmPassword"
                  render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
                    <>
                      <View
                        style={[
                          styles.inputWrap,
                          focusedField === 'confirmPassword' && styles.inputWrapFocused,
                          error && styles.inputWrapError,
                        ]}>
                        <KeyRound size={18} color={colors.outline} />
                        <TextInput
                          style={styles.input}
                          placeholder="Nhập lại mật khẩu mới"
                          placeholderTextColor={colors.outline}
                          secureTextEntry={!showConfirm}
                          autoCapitalize="none"
                          autoCorrect={false}
                          returnKeyType="done"
                          value={value}
                          onChangeText={onChange}
                          onFocus={() => setFocusedField('confirmPassword')}
                          onBlur={() => {
                            setFocusedField(null);
                            onBlur();
                          }}
                          onSubmitEditing={() => void onResetPassword()}
                        />
                        <Pressable hitSlop={8} onPress={() => setShowConfirm((v) => !v)}>
                          {showConfirm ? (
                            <EyeOff size={18} color={colors.outline} />
                          ) : (
                            <Eye size={18} color={colors.outline} />
                          )}
                        </Pressable>
                      </View>
                      {error?.message ? (
                        <Text style={styles.errorText}>{error.message}</Text>
                      ) : null}
                    </>
                  )}
                />
              </View>

              <Pressable
                disabled={submitting}
                onPress={() => void onResetPassword()}
                style={({ pressed }) => [
                  styles.submit,
                  (pressed || submitting) && styles.pressed,
                  submitting && styles.submitDisabled,
                ]}>
                {submitting ? (
                  <ActivityIndicator size="small" color={colors.onPrimary} />
                ) : (
                  <>
                    <Text style={styles.submitText}>Đặt lại mật khẩu</Text>
                    <ArrowRight size={16} color={colors.onPrimary} strokeWidth={2.5} />
                  </>
                )}
              </Pressable>
            </View>
          )}

          <Pressable
            onPress={() => router.replace('/login')}
            style={localStyles.backLoginRow}
            hitSlop={8}>
            <ArrowLeft size={16} color={colors.onSurfaceVariant} />
            <Text style={localStyles.backLoginText}>Quay lại đăng nhập</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const localStyles = StyleSheet.create({
  otpIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 4,
  },
  otpIconBadge: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpHint: {
    ...type.bodyMd,
    color: colors.onSurfaceVariant,
    flex: 1,
  },
  verifyActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  strengthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  strengthBars: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
  },
  strengthBar: {
    flex: 1,
    height: 4,
    borderRadius: radius.full,
  },
  strengthLabel: {
    ...type.labelSm,
    minWidth: 68,
    textAlign: 'right',
  },
  backLoginRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
  },
  backLoginText: {
    ...type.labelMd,
    color: colors.onSurfaceVariant,
  },
});
