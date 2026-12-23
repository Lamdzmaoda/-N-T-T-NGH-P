// Màn hình Đăng ký tài khoản
import { zodResolver } from '@hookform/resolvers/zod';
import { Redirect, router } from 'expo-router';
import { ArrowLeft, Check, Eye, EyeOff } from 'lucide-react-native';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { z } from 'zod';

import { getErrorMessage } from '@/lib/errorHandler';
import {
  signInWithFacebookOAuth,
  signInWithGoogleOAuth,
} from '@/lib/socialAuth';
import { useAuthStore } from '@/stores/useAuthStore';
import { authStyles as styles } from '@/styles/auth.styles';
import { colors } from '@/theme/tokens';

const registerSchema = z
  .object({
    fullName: z.string().trim().min(1, 'Vui lòng nhập họ và tên'),
    username: z.string().trim().min(4, 'Tên đăng nhập tối thiểu 4 ký tự'),
    email: z.string().trim().pipe(z.email('Email chưa đúng định dạng')),
    phone: z
      .string()
      .trim()
      .regex(/^0\d{9}$/, 'Số điện thoại gồm 10 số, bắt đầu bằng 0'),
    password: z.string().min(8, 'Mật khẩu tối thiểu 8 ký tự'),
    confirmPassword: z.string().min(1, 'Vui lòng xác nhận mật khẩu'),
    agree: z
      .boolean()
      .refine((value) => value, 'Bạn cần đồng ý với điều khoản để tiếp tục'),
    // 2 field dưới chỉ phục vụ UI
    showPassword: z.boolean(),
    showConfirm: z.boolean(),
  })
  .superRefine((values, ctx) => {
    if (values.password !== values.confirmPassword) {
      ctx.addIssue({
        code: 'custom',
        path: ['confirmPassword'],
        message: 'Mật khẩu xác nhận không khớp',
      });
    }
  });

type RegisterForm = z.infer<typeof registerSchema>;

type FieldProps = {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  onBlur?: () => void;
  error?: string;
  secure?: boolean;
  showToggle?: boolean;
  shown?: boolean;
  onToggle?: () => void;
} & Pick<TextInputProps, 'placeholder' | 'keyboardType' | 'autoCapitalize'>;

function Field({
  label,
  value,
  onChangeText,
  onBlur,
  error,
  secure,
  showToggle,
  shown,
  onToggle,
  placeholder,
  keyboardType,
  autoCapitalize,
}: FieldProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View
        style={[
          styles.inputWrap,
          focused && styles.inputWrapFocused,
          !!error && styles.inputWrapError,
        ]}>
        <TextInput
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor={colors.outline}
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            onBlur?.();
          }}
          secureTextEntry={secure && !shown}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize ?? 'none'}
          autoCorrect={false}
        />
        {showToggle ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={shown ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            hitSlop={8}
            onPress={onToggle}
            style={styles.eyeBtn}>
            {shown ? (
              <EyeOff size={18} color={colors.outline} strokeWidth={1.75} />
            ) : (
              <Eye size={18} color={colors.outline} strokeWidth={1.75} />
            )}
          </Pressable>
        ) : null}
      </View>
      {!!error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
}

export default function RegisterScreen() {
  const signUp = useAuthStore((s) => s.signUp);
  const loginWithGoogle = useAuthStore((s) => s.loginWithGoogle);
  const loginWithFacebook = useAuthStore((s) => s.loginWithFacebook);
  const token = useAuthStore((s) => s.token);
  const [socialLoading, setSocialLoading] = useState<'google' | 'facebook' | null>(null);

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    mode: 'onTouched',
    defaultValues: {
      fullName: '',
      username: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
      agree: false,
      showPassword: false,
      showConfirm: false,
    },
  });

  const agree = useWatch({ control, name: 'agree' });
  const showPassword = useWatch({ control, name: 'showPassword' });
  const showConfirm = useWatch({ control, name: 'showConfirm' });

  if (token) {
    return <Redirect href="/" />;
  }

  const onSubmit = async (values: RegisterForm) => {
    try {
      await signUp(
        values.username,
        values.password,
        values.email,
        values.phone,
        values.fullName,
      );

      // Chuyển sang màn nhập OTP kích hoạt tài khoản.
      router.push({
        pathname: '/verify-otp',
        params: { email: values.email },
      });
    } catch (error) {
      Alert.alert(
        'Đăng ký thất bại',
        getErrorMessage(error, 'Không kết nối được máy chủ'),
      );
    }
  };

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
          {/* Nút quay lại + tiêu đề */}
          <View style={styles.header}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Quay lại đăng nhập"
              onPress={() => router.replace('/login')}
              style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}>
              <ArrowLeft size={20} color={colors.onSurface} strokeWidth={1.75} />
            </Pressable>

            <View style={styles.headline}>
              <Text style={styles.heading}>Tạo tài khoản mới</Text>
              <Text style={styles.subheading}>
                Bắt đầu quản lý chi tiêu thông minh chỉ trong 30 giây.
              </Text>
            </View>
          </View>

          {/* Form đăng ký */}
          <View style={styles.card}>
            <Controller
              control={control}
              name="fullName"
              render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
                <Field
                  label="Họ và tên"
                  placeholder="Nguyễn Văn Nam"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  autoCapitalize="words"
                  error={error?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
                <Field
                  label="Email"
                  placeholder="nam.nguyen@moniq.vn"
                  keyboardType="email-address"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={error?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="password"
              render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
                <Field
                  label="Mật khẩu mới"
                  placeholder="Tối thiểu 8 ký tự"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  secure
                  showToggle
                  shown={showPassword}
                  onToggle={() => setValue('showPassword', !showPassword)}
                  error={error?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="confirmPassword"
              render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
                <Field
                  label="Xác nhận mật khẩu"
                  placeholder="Nhập lại mật khẩu"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  secure
                  showToggle
                  shown={showConfirm}
                  onToggle={() => setValue('showConfirm', !showConfirm)}
                  error={error?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="username"
              render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
                <Field
                  label="Tên đăng nhập"
                  placeholder="namnguyen"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={error?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="phone"
              render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
                <Field
                  label="Số điện thoại"
                  placeholder="0912345678"
                  keyboardType="phone-pad"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={error?.message}
                />
              )}
            />

            <Pressable
              onPress={() => setValue('agree', !agree, { shouldValidate: true })}
              style={styles.agreeRow}>
              <View
                style={[
                  styles.checkbox,
                  styles.agreeCheckbox,
                  agree && styles.checkboxActive,
                ]}>
                {agree ? (
                  <Check size={12} color={colors.onPrimary} strokeWidth={3} />
                ) : null}
              </View>
              <Text style={styles.agreeText}>
                Tôi đồng ý với <Text style={styles.agreeLink}>Điều khoản dịch vụ</Text> và{' '}
                <Text style={styles.agreeLink}>Chính sách bảo mật</Text> của MoniQ.
              </Text>
            </Pressable>
            {!!errors.agree && (
              <Text style={styles.errorText}>{errors.agree.message}</Text>
            )}

            <Pressable
              disabled={isSubmitting}
              onPress={() => void handleSubmit(onSubmit)()}
              style={({ pressed }) => [
                styles.submit,
                (pressed || isSubmitting) && styles.pressed,
                isSubmitting && styles.submitDisabled,
              ]}>
              <Text style={styles.submitText}>
                {isSubmitting ? 'Đang đăng ký...' : 'Tạo tài khoản →'}
              </Text>
            </Pressable>

            <View style={styles.dividerRow}>
              <View style={styles.divider} />
              <Text style={styles.orText}>HOẶC</Text>
              <View style={styles.divider} />
            </View>

            <View style={styles.socialRow}>
              <Pressable
                disabled={socialLoading !== null || isSubmitting}
                onPress={async () => {
                  try {
                    setSocialLoading('google');
                    const oauth = await signInWithGoogleOAuth();
                    if (!oauth) return;
                    await loginWithGoogle(oauth.code, oauth.redirectUri);
                    router.replace('/(tabs)');
                  } catch (error) {
                    const message = getErrorMessage(
                      error,
                      'Đăng ký Google thất bại',
                    );
                    Alert.alert('Đăng ký Google thất bại', message);
                  } finally {
                    setSocialLoading(null);
                  }
                }}
                style={({ pressed }) => [
                  styles.socialBtn,
                  (pressed || socialLoading === 'google') && styles.pressed,
                ]}>
                <Text style={styles.socialText}>
                  {socialLoading === 'google' ? 'Đang mở...' : 'Google'}
                </Text>
              </Pressable>
              <Pressable
                disabled={socialLoading !== null || isSubmitting}
                onPress={async () => {
                  try {
                    setSocialLoading('facebook');
                    const oauth = await signInWithFacebookOAuth();
                    if (!oauth) return;
                    await loginWithFacebook(oauth);
                    router.replace('/(tabs)');
                  } catch (error) {
                    const message = getErrorMessage(
                      error,
                      'Đăng ký Facebook thất bại',
                    );
                    Alert.alert('Đăng ký Facebook thất bại', message);
                  } finally {
                    setSocialLoading(null);
                  }
                }}
                style={({ pressed }) => [
                  styles.socialBtn,
                  (pressed || socialLoading === 'facebook') && styles.pressed,
                ]}>
                <Text style={styles.socialText}>
                  {socialLoading === 'facebook' ? 'Đang mở...' : 'Facebook'}
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Điều hướng sang đăng nhập */}
          <View style={styles.footerRow}>
            <Text style={styles.footerText}>Đã có tài khoản?</Text>
            <Pressable hitSlop={8} onPress={() => router.replace('/login')}>
              <Text style={styles.footerLink}>Đăng nhập</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
