import { zodResolver } from '@hookform/resolvers/zod';
import { Redirect, router } from 'expo-router';
import { ArrowRight, Check, Eye, EyeOff, Lock, Mail } from 'lucide-react-native';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { isAxiosError } from 'axios';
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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { z } from 'zod';

import { getErrorMessage } from '@/lib/errorHandler';
import { useAuthStore } from '@/stores/useAuthStore';
import { authStyles as styles } from '@/styles/auth.styles';
import { colors } from '@/theme/tokens';

const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Vui lòng nhập tên đăng nhập hoặc email'),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
  // 2 field dưới chỉ phục vụ UI, không gửi lên server
  remember: z.boolean(),
  showPassword: z.boolean(),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginScreen() {
  const signIn = useAuthStore((s) => s.signIn);
  const token = useAuthStore((s) => s.token);

  const {
    control,
    handleSubmit,
    setValue,
    formState: { isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    mode: 'onTouched',
    defaultValues: {
      identifier: '',
      password: '',
      remember: true,
      showPassword: false,
    },
  });

  const remember = useWatch({ control, name: 'remember' });
  const showPassword = useWatch({ control, name: 'showPassword' });

  if (token) {
    return <Redirect href="/" />;
  }

  const onSubmit = async (values: LoginForm) => {
    try {
      await signIn(values.identifier, values.password);
      router.replace('/');
    } catch (error) {
      // Tài khoản chưa xác thực email → đưa thẳng sang màn nhập OTP.
      if (isAxiosError(error) && error.response?.data?.code === 1034) {
        const email =
          typeof error.response.data.result === 'string'
            ? error.response.data.result
            : values.identifier;
        router.push({ pathname: '/verify-otp', params: { email } });
        return;
      }
      Alert.alert(
        'Đăng nhập thất bại',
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
            <Text style={styles.heading}>Chào mừng trở lại</Text>
            <Text style={styles.subheading}>
              Đăng nhập để theo dõi dòng tiền và mục tiêu tiết kiệm.
            </Text>
          </View>

          <View style={styles.segmented}>
            <View style={[styles.segment, styles.segmentActive]}>
              <Text style={[styles.segmentText, styles.segmentTextActive]}>
                Đăng nhập
              </Text>
            </View>
            <Pressable
              onPress={() => router.replace('/register')}
              style={({ pressed }) => [styles.segment, pressed && styles.pressed]}>
              <Text style={styles.segmentText}>Đăng ký</Text>
            </Pressable>
          </View>

          <View style={styles.card}>
            <Controller
              control={control}
              name="identifier"
              render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
                <View style={styles.field}>
                  <Text style={styles.label}>Email hoặc tên đăng nhập</Text>
                  <View style={[styles.inputWrap, !!error && styles.inputWrapError]}>
                    <Mail size={18} color={colors.muted} strokeWidth={1.75} />
                    <TextInput
                      style={styles.input}
                      placeholder="name@company.com"
                      placeholderTextColor={colors.faint}
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      autoCapitalize="none"
                      autoCorrect={false}
                      keyboardType="email-address"
                    />
                  </View>
                  {!!error && <Text style={styles.errorText}>{error.message}</Text>}
                </View>
              )}
            />

            <Controller
              control={control}
              name="password"
              render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
                <View style={styles.field}>
                  <Text style={styles.label}>Mật khẩu</Text>
                  <View style={[styles.inputWrap, !!error && styles.inputWrapError]}>
                    <Lock size={18} color={colors.muted} strokeWidth={1.75} />
                    <TextInput
                      style={styles.input}
                      placeholder="Nhập mật khẩu"
                      placeholderTextColor={colors.faint}
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      secureTextEntry={!showPassword}
                    />
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      hitSlop={8}
                      onPress={() => setValue('showPassword', !showPassword)}
                      style={styles.eyeBtn}>
                      {showPassword ? (
                        <EyeOff size={18} color={colors.muted} strokeWidth={1.75} />
                      ) : (
                        <Eye size={18} color={colors.muted} strokeWidth={1.75} />
                      )}
                    </Pressable>
                  </View>
                  {!!error && <Text style={styles.errorText}>{error.message}</Text>}
                </View>
              )}
            />

            <View style={styles.rowBetween}>
              <Pressable
                onPress={() => setValue('remember', !remember)}
                style={styles.rememberRow}>
                <View style={[styles.checkbox, remember && styles.checkboxActive]}>
                  {remember ? (
                    <Check size={12} color={colors.onPrimary} strokeWidth={3} />
                  ) : null}
                </View>
                <Text style={styles.rememberText}>Ghi nhớ tôi</Text>
              </Pressable>

              <Pressable
                hitSlop={8}
                onPress={() =>
                  Alert.alert('Quên mật khẩu', 'Chức năng sẽ được xây dựng sau.')
                }>
                <Text style={styles.forgotText}>Quên mật khẩu?</Text>
              </Pressable>
            </View>

            <Pressable
              disabled={isSubmitting}
              onPress={() => void handleSubmit(onSubmit)()}
              style={({ pressed }) => [
                styles.submit,
                (pressed || isSubmitting) && styles.pressed,
                isSubmitting && styles.submitDisabled,
              ]}>
              <Text style={styles.submitText}>
                {isSubmitting ? 'Đang đăng nhập...' : 'Đăng nhập ngay'}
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
                Alert.alert('Google', 'Đăng nhập Google sẽ được tích hợp sau.')
              }
              style={({ pressed }) => [styles.googleBtn, pressed && styles.pressed]}>
              <Text style={styles.googleIcon}>G</Text>
              <Text style={styles.googleText}>Tiếp tục với Google</Text>
            </Pressable>
          </View>

          <View style={styles.footerRow}>
            <Text style={styles.footerText}>Chưa có tài khoản?</Text>
            <Pressable hitSlop={8} onPress={() => router.replace('/register')}>
              <Text style={styles.footerLink}>Đăng ký ngay</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
