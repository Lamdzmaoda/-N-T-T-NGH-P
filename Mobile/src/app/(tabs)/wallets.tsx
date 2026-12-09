import { router, type Href } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Banknote,
  Bell,
  CreditCard,
  Plus,
  Shield,
  Wallet as WalletIcon,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { BieuTuongTron } from '@/components/ui/bieu-tuong-tron';
import { Card } from '@/components/ui/card';
import { AvatarMenuButton } from '@/components/ui/avatar-menu-button';
import { formatVnd } from '@/lib/format';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { useWalletStore } from '@/stores/useWalletStore';
import { sheetStyles as sheet } from '@/styles/sheet.styles';
import { walletsStyles as styles } from '@/styles/wallets.styles';
import { colors, type Tone } from '@/theme/tokens';
import type { Wallet, WalletType } from '@/types/wallet';

type WalletVisual = { icon: LucideIcon; tone: Tone; label: string; labelColor: string };

const VISUALS: Record<WalletType, WalletVisual> = {
  BANK: { icon: CreditCard, tone: 'primary', label: 'BANK', labelColor: colors.primary },
  CASH: { icon: Banknote, tone: 'success', label: 'CASH', labelColor: colors.success },
  E_WALLET: { icon: WalletIcon, tone: 'warning', label: 'E_WALLET', labelColor: colors.tertiary },
  CREDIT: { icon: CreditCard, tone: 'danger', label: 'CREDIT', labelColor: colors.error },
  SAVING: { icon: Shield, tone: 'purple', label: 'SAVING', labelColor: colors.secondary },
};

const WALLET_TYPES: { key: WalletType; label: string }[] = [
  { key: 'BANK', label: 'Ngân hàng' },
  { key: 'CASH', label: 'Tiền mặt' },
  { key: 'E_WALLET', label: 'Ví điện tử' },
  { key: 'CREDIT', label: 'Thẻ tín dụng' },
  { key: 'SAVING', label: 'Tiết kiệm' },
];

export default function WalletsScreen() {
  const insets = useSafeAreaInsets();
  const wallets = useWalletStore((s) => s.wallets);
  const totalBalance = useWalletStore((s) => s.totalBalance);
  const loading = useWalletStore((s) => s.loading);
  const submitting = useWalletStore((s) => s.submitting);
  const fetchMyWallets = useWalletStore((s) => s.fetchMyWallets);
  const fetchTotalBalance = useWalletStore((s) => s.fetchTotalBalance);
  const createWallet = useWalletStore((s) => s.createWallet);
  const updateWallet = useWalletStore((s) => s.updateWallet);
  const deleteWallet = useWalletStore((s) => s.deleteWallet);
  const unreadCount = useNotificationStore((s) => s.unreadCount);
  const fetchNotifications = useNotificationStore((s) => s.fetchNotifications);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState<Wallet | null>(null);
  const [name, setName] = useState('');
  const [type, setType] = useState<WalletType>('BANK');
  const [balanceDigits, setBalanceDigits] = useState('');
  const [includeInTotal, setIncludeInTotal] = useState(true);

  useEffect(() => {
    void fetchMyWallets();
    void fetchTotalBalance();
    void fetchNotifications();
  }, [fetchMyWallets, fetchTotalBalance, fetchNotifications]);

  const total =
    totalBalance?.totalBalance ??
    wallets.filter((w) => w.includeInTotal).reduce((sum, w) => sum + w.balance, 0);

  const open = (href: Href) => router.push(href);

  const openCreate = () => {
    setEditingWallet(null);
    setName('');
    setType('BANK');
    setBalanceDigits('');
    setIncludeInTotal(true);
    setSheetOpen(true);
  };

  const openEdit = (wallet: Wallet) => {
    setEditingWallet(wallet);
    setName(wallet.name);
    setType(wallet.type);
    setBalanceDigits('');
    setIncludeInTotal(wallet.includeInTotal);
    setSheetOpen(true);
  };

  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      Alert.alert('Thiếu tên ví', 'Vui lòng nhập tên ví.');
      return;
    }

    if (editingWallet) {
      const ok = await updateWallet(editingWallet.id, {
        name: trimmed,
        type,
        includeInTotal,
      });
      if (ok) setSheetOpen(false);
      return;
    }

    const initialBalance = balanceDigits ? Number(balanceDigits) : 0;
    const ok = await createWallet({
      name: trimmed,
      type,
      initialBalance,
      includeInTotal,
    });
    if (ok) setSheetOpen(false);
  };

  const handleDelete = () => {
    if (!editingWallet) return;
    Alert.alert('Xóa ví', `Bạn có chắc muốn xóa ví "${editingWallet.name}"?`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          const ok = await deleteWallet(editingWallet.id);
          if (ok) setSheetOpen(false);
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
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
        {/* Header: avatar + tiêu đề + chuông */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <AvatarMenuButton size={40} style={styles.avatar} textStyle={styles.avatarText} />
            <Text style={styles.headerTitle} numberOfLines={1}>
              Ví của tôi
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Thông báo chưa đọc"
            onPress={() => open('/notifications')}
            style={({ pressed }) => [styles.bell, pressed && styles.pressed]}>
            <Bell size={22} color={colors.onSurface} strokeWidth={1.75} />
            {unreadCount > 0 ? <View style={styles.bellDot} /> : null}
          </Pressable>
        </View>

        <View style={styles.main}>
          {/* Tổng số dư */}
          <LinearGradient
            colors={[colors.primary, colors.primaryContainer]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.summary}>
            <View style={styles.summaryInfo}>
              <Text style={styles.summaryLabel}>Tổng số dư</Text>
              <Text style={styles.summaryValue} numberOfLines={1} adjustsFontSizeToFit>
                {formatVnd(total)}
              </Text>
            </View>
            <View style={styles.summaryBadge}>
              <Text style={styles.summaryBadgeText}>{wallets.length} ví</Text>
            </View>
          </LinearGradient>

          {/* Danh sách ví */}
          {wallets.length === 0 ? (
            <Card style={{ alignItems: 'center', gap: 8, paddingVertical: 28 }}>
              <BieuTuongTron icon={WalletIcon} tone="primary" size={44} />
              <Text style={styles.name}>Chưa có ví nào</Text>
              <Text style={[styles.footerText, { textAlign: 'center' }]}>
                Bấm &quot;+ Thêm ví&quot; bên dưới để tạo ví tiền đầu tiên của bạn.
              </Text>
            </Card>
          ) : (
            <View style={styles.list} accessibilityLabel="Danh sách ví">
              {wallets.map((wallet) => {
                const visual = VISUALS[wallet.type] ?? VISUALS.BANK;

                return (
                  <Pressable
                    key={wallet.id}
                    onPress={() => openEdit(wallet)}
                    style={({ pressed }) => pressed && styles.pressed}>
                    <Card style={styles.card}>
                      <View style={styles.cardTop}>
                        <View style={styles.identity}>
                          <BieuTuongTron icon={visual.icon} tone={visual.tone} size={44} />
                          <View style={styles.identityText}>
                            <Text style={styles.name} numberOfLines={1}>
                              {wallet.name}
                            </Text>
                            <Text style={[styles.typeLabel, { color: visual.labelColor }]}>
                              {visual.label}
                            </Text>
                          </View>
                        </View>

                        <View style={styles.includePill}>
                          <Text style={styles.includePillText}>
                            {wallet.includeInTotal ? 'Tính vào tổng' : 'Không tính'}
                          </Text>
                        </View>
                      </View>

                      <Text style={styles.amount} numberOfLines={1} adjustsFontSizeToFit>
                        {formatVnd(wallet.balance)}
                      </Text>

                      <View style={styles.footer}>
                        <Text style={styles.footerText}>Tiền tệ: {wallet.currency || 'VND'}</Text>
                        <Text
                          style={[
                            styles.statusText,
                            !wallet.isActive && { color: colors.error },
                          ]}>
                          {wallet.isActive ? 'Đang sử dụng' : 'Tạm khoá'}
                        </Text>
                      </View>
                    </Card>
                  </Pressable>
                );
              })}
            </View>
          )}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Thêm ví"
            onPress={openCreate}
            style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}>
            <Plus size={20} color={colors.onSecondaryContainer} strokeWidth={1.75} />
            <Text style={styles.addButtonText}>Thêm ví</Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* Bottom sheet thêm / sửa ví */}
      <Modal
        visible={sheetOpen}
        transparent
        animationType="slide"
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={() => setSheetOpen(false)}>
        <View style={sheet.modalRoot}>
          <Pressable onPress={() => setSheetOpen(false)} style={sheet.modalBackdrop} />
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView
              bounces={false}
              keyboardShouldPersistTaps="handled"
              style={sheet.sheetScroll}
              contentContainerStyle={[
                sheet.sheet,
                { paddingBottom: Math.max(insets.bottom, 20) },
              ]}>
              <View style={sheet.sheetHeader}>
                <Text style={sheet.sheetTitle}>
                  {editingWallet ? 'Chỉnh sửa ví' : 'Thêm ví mới'}
                </Text>
                <Text style={sheet.sheetHint}>
                  {editingWallet
                    ? 'Cập nhật tên, loại ví hoặc tùy chọn tính vào tổng tài sản.'
                    : 'Tạo ví ngân hàng, tiền mặt hoặc ví điện tử để theo dõi số dư.'}
                </Text>
              </View>

              <Text style={sheet.sheetLabel}>Tên ví</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="VD: Vietcombank, Ví MoMo, Tiền mặt"
                placeholderTextColor={colors.faint}
                style={sheet.input}
              />

              <Text style={sheet.sheetLabel}>Loại ví</Text>
              <View style={sheet.chipWrap}>
                {WALLET_TYPES.map((item) => {
                  const active = type === item.key;
                  return (
                    <Pressable
                      key={item.key}
                      onPress={() => setType(item.key)}
                      style={[sheet.chip, active && sheet.chipActive]}>
                      <Text style={[sheet.chipText, active && sheet.chipTextActive]}>
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {!editingWallet ? (
                <>
                  <Text style={sheet.sheetLabel}>Số dư ban đầu (₫)</Text>
                  <TextInput
                    value={balanceDigits}
                    onChangeText={(text) => setBalanceDigits(text.replace(/[^0-9]/g, ''))}
                    placeholder="0"
                    placeholderTextColor={colors.faint}
                    keyboardType="number-pad"
                    style={sheet.amountInput}
                  />
                </>
              ) : null}

              <View style={sheet.switchRow}>
                <Text style={sheet.switchLabel}>Tính vào tổng tài sản</Text>
                <Switch
                  value={includeInTotal}
                  onValueChange={setIncludeInTotal}
                  trackColor={{ false: colors.outlineVariant, true: colors.primary }}
                  thumbColor={colors.surface}
                />
              </View>

              <View style={sheet.actions}>
                {editingWallet ? (
                  <Pressable
                    disabled={submitting}
                    onPress={handleDelete}
                    style={({ pressed }) => [sheet.dangerBtn, pressed && sheet.pressed]}>
                    <Text style={sheet.dangerText}>Xóa</Text>
                  </Pressable>
                ) : null}
                <Pressable
                  onPress={() => setSheetOpen(false)}
                  style={({ pressed }) => [sheet.cancelBtn, pressed && sheet.pressed]}>
                  <Text style={sheet.cancelText}>Hủy</Text>
                </Pressable>
                <Pressable
                  disabled={submitting}
                  onPress={() => void handleSave()}
                  style={({ pressed }) => [
                    sheet.saveBtn,
                    submitting && sheet.saveBtnDisabled,
                    pressed && sheet.pressed,
                  ]}>
                  <Text style={sheet.saveText}>
                    {submitting ? 'Đang lưu...' : editingWallet ? 'Lưu thay đổi' : 'Tạo ví'}
                  </Text>
                </Pressable>
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
