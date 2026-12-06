import { router, type Href } from 'expo-router';
import {
  Banknote,
  CreditCard,
  Shield,
  Wallet as WalletIcon,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppBar } from '@/components/ui/app-bar';
import { Card } from '@/components/ui/card';
import { IconChip } from '@/components/ui/icon-chip';
import { groupDigits } from '@/lib/format';
import { useAuthStore } from '@/stores/useAuthStore';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { useWalletStore } from '@/stores/useWalletStore';
import { walletsStyles as styles } from '@/styles/wallets.styles';
import { colors, toneMap, type Tone } from '@/theme/tokens';
import type { Wallet, WalletType } from '@/types/wallet';

type WalletVisual = { icon: LucideIcon; tone: Tone; label: string };

const VISUALS: Record<WalletType, WalletVisual> = {
  BANK: { icon: CreditCard, tone: 'primary', label: 'BANK' },
  CASH: { icon: Banknote, tone: 'success', label: 'CASH' },
  E_WALLET: { icon: WalletIcon, tone: 'warning', label: 'E_WALLET' },
  CREDIT: { icon: CreditCard, tone: 'danger', label: 'CREDIT' },
  SAVING: { icon: Shield, tone: 'purple', label: 'SAVING' },
};

const FALLBACK_WALLETS: Wallet[] = [
  {
    id: 'w1',
    name: 'Vietcombank',
    balance: 48200000,
    currency: 'VND',
    type: 'BANK',
    includeInTotal: true,
    isActive: true,
  },
  {
    id: 'w2',
    name: 'Tiền mặt',
    balance: 4230000,
    currency: 'VND',
    type: 'CASH',
    includeInTotal: true,
    isActive: true,
  },
  {
    id: 'w3',
    name: 'Ví MoMo',
    balance: 3100000,
    currency: 'VND',
    type: 'E_WALLET',
    includeInTotal: true,
    isActive: true,
  },
  {
    id: 'w4',
    name: 'Quỹ dự phòng',
    balance: 17000000,
    currency: 'VND',
    type: 'SAVING',
    includeInTotal: true,
    isActive: true,
  },
];

export default function WalletsScreen() {
  const user = useAuthStore((s) => s.user);
  const wallets = useWalletStore((s) => s.wallets);
  const totalBalance = useWalletStore((s) => s.totalBalance);
  const loading = useWalletStore((s) => s.loading);
  const fetchMyWallets = useWalletStore((s) => s.fetchMyWallets);
  const fetchTotalBalance = useWalletStore((s) => s.fetchTotalBalance);
  const unreadCount = useNotificationStore((s) => s.unreadCount);
  const fetchNotifications = useNotificationStore((s) => s.fetchNotifications);

  useEffect(() => {
    void fetchMyWallets();
    void fetchTotalBalance();
    void fetchNotifications();
  }, [fetchMyWallets, fetchTotalBalance, fetchNotifications]);

  const list = wallets.length > 0 ? wallets : FALLBACK_WALLETS;
  const total = totalBalance?.totalBalance ?? list.reduce((sum, w) => sum + w.balance, 0);
  const initial = ((user?.full_name ?? 'Nam').trim().split(' ').pop() ?? 'Nam')
    .charAt(0)
    .toUpperCase();

  const open = (href: Href) => router.push(href);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <AppBar
        title="Ví của tôi"
        initial={initial}
        unread={unreadCount > 0}
        onAvatarPress={() => open('/profile')}
        onBellPress={() => open('/notifications')}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            tintColor={colors.primary}
            refreshing={loading}
            onRefresh={() => {
              void fetchMyWallets();
              void fetchTotalBalance();
            }}
          />
        }>
        <Card tinted style={styles.summary}>
          <View style={styles.summaryInfo}>
            <Text style={styles.summaryLabel}>Tổng số dư</Text>
            <Text style={styles.summaryValue} numberOfLines={1} adjustsFontSizeToFit>
              {groupDigits(total)} <Text style={styles.summaryCurrency}>₫</Text>
            </Text>
          </View>
          <View style={styles.summaryBadge}>
            <Text style={styles.summaryBadgeText}>{list.length} ví</Text>
          </View>
        </Card>

        <View style={styles.list}>
          {list.map((wallet) => {
            const visual = VISUALS[wallet.type] ?? VISUALS.BANK;
            const tone = toneMap[visual.tone];

            return (
              <Card key={wallet.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={styles.identity}>
                    <IconChip icon={visual.icon} tone={visual.tone} />
                    <View style={styles.identityText}>
                      <Text style={styles.name} numberOfLines={1}>
                        {wallet.name}
                      </Text>
                      <View
                        style={[
                          styles.typeBadge,
                          { backgroundColor: tone.bg, borderColor: tone.border },
                        ]}>
                        <Text style={[styles.typeBadgeText, { color: tone.fg }]}>
                          {visual.label}
                        </Text>
                      </View>
                    </View>
                  </View>

                  <View
                    style={[
                      styles.includePill,
                      wallet.includeInTotal
                        ? {
                            backgroundColor: colors.primaryTint,
                            borderColor: 'rgba(37,99,235,0.20)',
                          }
                        : { backgroundColor: colors.background, borderColor: colors.border },
                    ]}>
                    <Text
                      style={[
                        styles.includePillText,
                        {
                          color: wallet.includeInTotal
                            ? colors.primaryDark
                            : colors.muted,
                        },
                      ]}>
                      {wallet.includeInTotal ? 'Tính vào tổng' : 'Không tính'}
                    </Text>
                  </View>
                </View>

                <Text style={styles.amount} numberOfLines={1} adjustsFontSizeToFit>
                  {groupDigits(wallet.balance)} <Text style={styles.amountCurrency}>₫</Text>
                </Text>

                <View style={styles.footer}>
                  <Text style={styles.footerText}>Tiền tệ: {wallet.currency || 'VND'}</Text>
                  <View style={styles.status}>
                    <View style={styles.statusDot} />
                    <Text style={styles.statusText}>
                      {wallet.isActive ? 'Đang sử dụng' : 'Tạm khoá'}
                    </Text>
                  </View>
                </View>
              </Card>
            );
          })}
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={() =>
            Alert.alert('Thêm ví', 'Chức năng thêm ví sẽ được cập nhật ở bước tiếp theo.')
          }
          style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}>
          <Text style={styles.addButtonText}>+ Thêm ví</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
