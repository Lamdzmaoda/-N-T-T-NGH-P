// Cấu hình điều hướng tổng (Root Layout) của ứng dụng
import { DarkTheme, DefaultTheme, ThemeProvider, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { ActivityIndicator, useColorScheme, View } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { AIFloatingButton } from '@/components/ui/ai-floating-button';
import { NotificationBanner } from '@/components/ui/notification-banner';
import { ensureServerUrlLoaded } from '@/config/api';
import { webSocketService } from '@/services/WebSocketService';
import { useAuthStore } from '@/stores/useAuthStore';
import { useAppFonts } from '@/theme/fonts';
import Toast from 'react-native-toast-message';

// Giữ splash native hiển thị cho đến khi bootstrap xong
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const bootstrapped = useAuthStore((s) => s.bootstrapped);
  const bootstrap = useAuthStore((s) => s.bootstrap);
  const token = useAuthStore((s) => s.token);
  const [fontsLoaded, fontError] = useAppFonts();

  useEffect(() => {
    // Nạp địa chỉ máy chủ đã lưu trước khi phiên đăng nhập được khôi phục.
    void ensureServerUrlLoaded();
    bootstrap();
  }, [bootstrap]);

  // Kết nối/ngắt WebSocket realtime theo token (bao phủ login, refresh, logout)
  useEffect(() => {
    if (token) {
      webSocketService.connect(token);
    } else {
      webSocketService.disconnect();
    }
  }, [token]);

  // Chưa khôi phục phiên xong hoặc font chưa sẵn sàng → hiển thị màn hình chờ thay vì trắng tinh
  if (!bootstrapped || (!fontsLoaded && !fontError)) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F8FAFC' }}>
        <ActivityIndicator size="large" color="#1D4ED8" />
      </View>
    );
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AnimatedSplashOverlay />
      <Stack screenOptions={{ headerShown: false }} />
      <AIFloatingButton />
      <NotificationBanner />
      <Toast />
    </ThemeProvider>
  );
}