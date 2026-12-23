// Cấu hình thanh Tab điều hướng dưới cùng (Tổng quan, Ví, Giao dịch, Cộng đồng, Tôi)
import { Redirect, useGlobalSearchParams, type Href } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';

import { BottomTabs } from '@/components/ui/bottom-tabs';
import { useAuthStore } from '@/stores/useAuthStore';

export default function TabsLayout() {
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const { asUser } = useGlobalSearchParams<{ asUser?: string }>();

  // Chưa đăng nhập thì đẩy về màn hình login.
  if (!token) {
    return <Redirect href="/login" />;
  }

  // Tài khoản ADMIN mặc định vào giao diện Quản trị riêng (trừ khi bấm "Về MoniQ").
  const isAdmin =
    user?.roles?.some((r) => r.name?.toUpperCase() === 'ADMIN') ?? false;
  if (isAdmin && asUser !== '1') {
    return <Redirect href={'/admin-dashboard' as Href} />;
  }

  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <BottomTabs {...props} />}>
      <Tabs.Screen name="index" options={{ title: 'Tổng quan' }} />
      <Tabs.Screen name="wallets" options={{ title: 'Ví' }} />
      <Tabs.Screen name="transactions" options={{ title: 'Giao dịch' }} />
      <Tabs.Screen name="community" options={{ title: 'Cộng đồng' }} />
      <Tabs.Screen name="profile" options={{ title: 'Tôi' }} />
    </Tabs>
  );
}
