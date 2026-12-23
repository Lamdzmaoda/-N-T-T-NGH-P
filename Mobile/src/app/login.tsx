// Màn hình Đăng nhập
import { zodResolver } from '@hookform/resolvers/zod';
import { isAxiosError } from 'axios';
import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, router, type Href } from 'expo-router';
import { ArrowRight, Check, Eye, EyeOff, Server } from 'lucide-react-native';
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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { z } from 'zod';

import { ServerAddressModal } from '@/components/ui/server-address-modal';
import { getServerHost } from '@/config/api';
import { getErrorMessage } from '@/lib/errorHandler';
import {
  signInWithFacebookOAuth,
  signInWithGoogleOAuth,
} from '@/lib/socialAuth';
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
type FocusedField = 'identifier' | 'password' | null;

export default function LoginScreen() {
  const signIn = useAuthStore((s) => s.signIn);
  const loginWithGoogle = useAuthStore((s) => s.loginWithGoogle);
  const loginWithFacebook = useAuthStore((s) => s.loginWithFacebook);
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const isAdmin =
    user?.roles?.some((r) => r.name?.toUpperCase() === 'ADMIN') ?? false;

  const [focused, setFocused] = useState<FocusedField>(null);
  const [socialLoading, setSocialLoading] = useState<'google' | 'facebook' | null>(null);
  const [serverModalOpen, setServerModalOpen] = useState(false);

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
    return <Redirect href={(isAdmin ? '/admin-dashboard' : '/(tabs)') as Href} />;
  }

  const onSubmit = async (values: LoginForm) => {
    try {
      await signIn(values.identifier, values.password);
      const currentUser = useAuthStore.getState().user;
      const adminRole =
        currentUser?.roles?.some((r) => r.name?.toUpperCase() === 'ADMIN') ?? false;
      router.replace((adminRole ? '/admin-dashboard' : '/(tabs)') as Href);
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
          contentContainerStyle={[styles.scroll, styles.scrollLogin]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {/* Brand & Greeting */}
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
                <Text style={styles.secureText}>Bảo mật</Text>
              </View>
            </View>

            <View style={[styles.headline, styles.headlineLogin]}>
              <Text style={styles.heading}>Chào mừng trở lại</Text>
              <Text style={styles.subheading}>
                Đăng nhập để theo dõi dòng tiền và mục tiêu tiết kiệm.
              </Text>
            </View>
          </View>

          {/* Form đăng nhập */}
          <View style={styles.card}>
            <Controller
              control={control}
              name="identifier"
              render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
                <View style={styles.field}>
                  <Text style={styles.label}>Email hoặc Tên đăng nhập</Text>
                  <View
                    style={[
                      styles.inputWrap,
                      focused === 'identifier' && styles.inputWrapFocused,
                      !!error && styles.inputWrapError,
                    ]}>
                    <TextInput
                      style={styles.input}
                      placeholder="nam.nguyen@moniq.vn"
                      placeholderTextColor={colors.outline}
                      value={value}
                      onChangeText={onChange}
                      onFocus={() => setFocused('identifier')}
                      onBlur={() => {
                        setFocused(null);
                        onBlur();
                      }}
                      autoCapitalize="none"
                      autoCorrect={false}
                      keyboardType="email-address"
                      textContentType="username"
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
                  <View
                    style={[
                      styles.inputWrap,
                      focused === 'password' && styles.inputWrapFocused,
                      !!error && styles.inputWrapError,
                    ]}>
                    <TextInput
                      style={styles.input}
                      placeholder="Nhập mật khẩu"
                      placeholderTextColor={colors.outline}
                      value={value}
                      onChangeText={onChange}
                      onFocus={() => setFocused('password')}
                      onBlur={() => {
                        setFocused(null);
                        onBlur();
                      }}
                      secureTextEntry={!showPassword}
                      textContentType="password"
                    />
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      hitSlop={8}
                      onPress={() => setValue('showPassword', !showPassword)}
                      style={styles.eyeBtn}>
                      {showPassword ? (
                        <EyeOff size={18} color={colors.outline} strokeWidth={1.75} />
                      ) : (
                        <Eye size={18} color={colors.outline} strokeWidth={1.75} />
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
                onPress={() => router.push('/forgot-password')}>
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
                      'Đăng nhập Google thất bại',
                    );
                    Alert.alert('Đăng nhập Google thất bại', message);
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
                      'Đăng nhập Facebook thất bại',
                    );
                    Alert.alert('Đăng nhập Facebook thất bại', message);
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

          {/* Điều hướng sang đăng ký */}
          <View style={styles.footerRow}>
            <Text style={styles.footerText}>Chưa có tài khoản?</Text>
            <Pressable hitSlop={8} onPress={() => router.replace('/register')}>
              <Text style={styles.footerLink}>Đăng ký</Text>
            </Pressable>
          </View>

          {/* Cấu hình địa chỉ backend — cần trên máy thật vì IP máy chủ thay đổi theo mạng */}
          <Pressable
            onPress={() => setServerModalOpen(true)}
            style={({ pressed }) => [styles.serverRow, pressed && styles.pressed]}>
            <Server size={14} color={colors.onSurfaceVariant} strokeWidth={1.75} />
            <Text style={styles.serverText}>Máy chủ: {getServerHost()}</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>

      <ServerAddressModal
        visible={serverModalOpen}
        onClose={() => setServerModalOpen(false)}
      />
    </SafeAreaView>
  );
}
