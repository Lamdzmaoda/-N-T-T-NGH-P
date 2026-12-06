import { zodResolver } from '@hookform/resolvers/zod';
import { Redirect, router } from 'expo-router';
import {
  ArrowRight,
  AtSign,
  Check,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  User,
  type LucideIcon,
} from 'lucide-react-native';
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
  icon: LucideIcon;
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
  icon: Icon,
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
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputWrap, !!error && styles.inputWrapError]}>
        <Icon size={18} color={colors.muted} strokeWidth={1.75} />
        <TextInput
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor={colors.faint}
          value={value}
          onChangeText={onChangeText}
          onBlur={onBlur}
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
              <EyeOff size={18} color={colors.muted} strokeWidth={1.75} />
            ) : (
              <Eye size={18} color={colors.muted} strokeWidth={1.75} />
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
  const token = useAuthStore((s) => s.token);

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
          <View style={styles.brandRow}>
            <View style={styles.brandLeft}>
              <View style={styles.logo}>
                <Text style={styles.logoText}>P</Text>
              </View>
              <View style={styles.brandInfo}>
                <Text style={styles.brandName}>PFT FINANCE</Text>
                <Text style={styles.brandSub}>Tài chính thông minh</Text>
              </View>
            </View>

            <View style={styles.secureBadge}>
              <View style={styles.secureDot} />
              <Text style={styles.secureText}>Bảo mật</Text>
            </View>
          </View>

          <View style={styles.headline}>
            <Text style={styles.heading}>Tạo tài khoản mới</Text>
            <Text style={styles.subheading}>
              Bắt đầu quản lý chi tiêu thông minh chỉ trong 30 giây.
            </Text>
          </View>

          <View style={styles.segmented}>
            <Pressable
              onPress={() => router.replace('/login')}
              style={({ pressed }) => [styles.segment, pressed && styles.pressed]}>
              <Text style={styles.segmentText}>Đăng nhập</Text>
            </Pressable>
            <View style={[styles.segment, styles.segmentActive]}>
              <Text style={[styles.segmentText, styles.segmentTextActive]}>
                Đăng ký
              </Text>
            </View>
          </View>

          <View style={styles.card}>
            <Controller
              control={control}
              name="fullName"
              render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
                <Field
                  label="Họ và tên"
                  icon={User}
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
              name="username"
              render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
                <Field
                  label="Tên đăng nhập"
                  icon={AtSign}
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
              name="email"
              render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
                <Field
                  label="Email"
                  icon={Mail}
                  placeholder="nam.nguyen@pft.vn"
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
              name="phone"
              render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
                <Field
                  label="Số điện thoại"
                  icon={Phone}
                  placeholder="0912345678"
                  keyboardType="phone-pad"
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
                  icon={Lock}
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
                  icon={Lock}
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
                <Text style={styles.agreeLink}>Chính sách bảo mật</Text> của PFT.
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
                {isSubmitting ? 'Đang đăng ký...' : 'Tạo tài khoản'}
              </Text>
              <ArrowRight size={16} color={colors.onPrimary} strokeWidth={2} />
            </Pressable>

            <View style={styles.dividerRow}>
              <View style={styles.divider} />
              <Text style={styles.orText}>HOẶC</Text>
              <View style={styles.divider} />
            </View>

            <Pressable
              onPress={() =>
                Alert.alert('Google', 'Đăng ký Google sẽ được tích hợp sau.')
              }
              style={({ pressed }) => [styles.googleBtn, pressed && styles.pressed]}>
              <Text style={styles.googleIcon}>G</Text>
              <Text style={styles.googleText}>Tiếp tục với Google</Text>
            </Pressable>
          </View>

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
