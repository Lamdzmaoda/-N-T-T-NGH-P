// Cấu hình điều hướng tổng (Root Layout) của ứng dụng
import { DarkTheme, DefaultTheme, ThemeProvider, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { AIFloatingButton } from '@/components/ui/ai-floating-button';
import { NotificationBanner } from '@/components/ui/notification-banner';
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

  // Chưa khôi phục phiên xong hoặc font chưa sẵn sàng → native splash vẫn đang che màn hình
  if (!bootstrapped || (!fontsLoaded && !fontError)) {
    return null;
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