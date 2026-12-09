import { router, type Href } from 'expo-router';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Bell,
  Search,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { BieuTuongTron } from '@/components/ui/bieu-tuong-tron';
import { Card } from '@/components/ui/card';
import { AvatarMenuButton } from '@/components/ui/avatar-menu-button';
import { categoryVisual } from '@/lib/category-visual';
import { formatVnd, groupDigits } from '@/lib/format';
import { useCategoryStore } from '@/stores/useCategoryStore';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { useTransactionStore } from '@/stores/useTransactionStore';
import { useWalletStore } from '@/stores/useWalletStore';
import { sheetStyles as sheet } from '@/styles/sheet.styles';
import { transactionsStyles as styles } from '@/styles/transactions.styles';
import { colors } from '@/theme/tokens';
import type { Transaction, TransactionType } from '@/types/transaction';

type Chip = 'ALL' | TransactionType;

const CHIPS: { key: Chip; label: string }[] = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'EXPENSE', label: 'Chi' },
  { key: 'INCOME', label: 'Thu' },
  { key: 'TRANSFER', label: 'Chuyển khoản' },
];

type QuickAction = {
  label: string;
  hint: string;
  icon: LucideIcon;
  bg: string;
  fg: string;
  href: Href;
};

/** 3 lối vào thay cho nút "+": mỗi loại mở một trang nhập riêng. */
const QUICK_ACTIONS: QuickAction[] = [
  {
    label: 'Chi tiêu',
    hint: 'Khoản đã chi',
    icon: ArrowUpRight,
    bg: colors.errorContainer,
    fg: colors.onErrorContainer,
    href: '/transaction-expense' as Href,
  },
  {
    label: 'Thu nhập',
    hint: 'Khoản đã thu',
    icon: ArrowDownLeft,
    bg: colors.successContainer,
    fg: colors.onSuccessContainer,
    href: '/transaction-income' as Href,
  },
  {
    label: 'Chuyển khoản',
    hint: 'Giữa các ví',
    icon: ArrowLeftRight,
    bg: colors.secondaryContainer,
    fg: colors.primary,
    href: '/transaction-transfer' as Href,
  },
];

function startOfDay(date: Date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function dayLabel(dateStr: string) {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'Khác';
  const today = startOfDay(new Date());
  const target = startOfDay(d);
  const diff = Math.round((today.getTime() - target.getTime()) / 86_400_000);
  if (diff === 0) return 'Hôm nay';
  if (diff === 1) return 'Hôm qua';
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function timeLabel(dateStr: string) {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export default function TransactionsScreen() {
  const insets = useSafeAreaInsets();
  const page = useTransactionStore((s) => s.transactionPage);
  const loading = useTransactionStore((s) => s.loading);
  const submitting = useTransactionStore((s) => s.submitting);
  const fetchTransactions = useTransactionStore((s) => s.fetchTransactions);
  const createTransaction = useTransactionStore((s) => s.createTransaction);
  const transferMoney = useTransactionStore((s) => s.transferMoney);
  const updateTransaction = useTransactionStore((s) => s.updateTransaction);
  const updateTransfer = useTransactionStore((s) => s.updateTransfer);
  const deleteTransaction = useTransactionStore((s) => s.deleteTransaction);

  const wallets = useWalletStore((s) => s.wallets);
  const fetchMyWallets = useWalletStore((s) => s.fetchMyWallets);
  const categories = useCategoryStore((s) => s.categories);
  const fetchAllCategories = useCategoryStore((s) => s.fetchAllCategories);
  const unreadCount = useNotificationStore((s) => s.unreadCount);
  const fetchNotifications = useNotificationStore((s) => s.fetchNotifications);

  const [chip, setChip] = useState<Chip>('ALL');
  const [keyword, setKeyword] = useState('');

  // Modal thêm / sửa giao dịch
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [txType, setTxType] = useState<TransactionType>('EXPENSE');
  const [amountDigits, setAmountDigits] = useState('');
  const [walletId, setWalletId] = useState('');
  const [destWalletId, setDestWalletId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    void fetchTransactions(0);
    void fetchMyWallets();
    void fetchAllCategories();
    void fetchNotifications();
  }, [fetchTransactions, fetchMyWallets, fetchAllCategories, fetchNotifications]);

  const source = useMemo(() => page?.content ?? [], [page]);

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return source.filter((tx) => {
      if (chip !== 'ALL' && tx.type !== chip) return false;
      if (!q) return true;
      const haystack = [tx.note, tx.categoryName, tx.walletName, tx.destinationWalletName]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [source, chip, keyword]);

  const groups = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    for (const tx of filtered) {
      const key = dayLabel(tx.transactionDate);
      const list = map.get(key) ?? [];
      list.push(tx);
      map.set(key, list);
    }
    return Array.from(map.entries());
  }, [filtered]);

  const filteredCategories = useMemo(
    () =>
      categories.filter(
        (c) =>
          c.isActive !== false &&
          (txType === 'INCOME' ? c.type === 'INCOME' : c.type === 'EXPENSE'),
      ),
    [categories, txType],
  );

  const activeCategoryId = filteredCategories.some((c) => c.id === categoryId)
    ? categoryId
    : (filteredCategories[0]?.id ?? '');

  const open = (href: Href) => router.push(href);

  const openEdit = (tx: Transaction) => {
    setEditingTx(tx);
    setTxType(tx.type);
    setAmountDigits(String(Math.round(tx.amount)));
    setWalletId(tx.walletId);
    setDestWalletId(tx.destinationWalletId ?? '');
    setCategoryId(tx.categoryId ?? '');
    setNote(tx.note ?? '');
    setSheetOpen(true);
  };

  const handleSave = async () => {
    const amount = Number(amountDigits);
    if (!Number.isFinite(amount) || amount <= 0) {
      Alert.alert('Số tiền chưa hợp lệ', 'Vui lòng nhập số tiền lớn hơn 0.');
      return;
    }
    if (!walletId) {
      Alert.alert('Chưa chọn ví', 'Vui lòng chọn ví thực hiện giao dịch.');
      return;
    }

    if (txType === 'TRANSFER') {
      if (!destWalletId) {
        Alert.alert('Chưa chọn ví nhận', 'Vui lòng chọn ví nhận tiền.');
        return;
      }
      if (destWalletId === walletId) {
        Alert.alert('Ví không hợp lệ', 'Ví chuyển và ví nhận không được trùng nhau.');
        return;
      }

      const ok = editingTx
        ? await updateTransfer(editingTx.id, {
            sourceWalletId: walletId,
            destinationWalletId: destWalletId,
            amount,
            note: note.trim() || undefined,
          })
        : await transferMoney({
            sourceWalletId: walletId,
            destinationWalletId: destWalletId,
            amount,
            note: note.trim() || undefined,
          });
      if (ok) setSheetOpen(false);
      return;
    }

    if (!activeCategoryId) {
      Alert.alert('Chưa chọn danh mục', 'Vui lòng chọn danh mục cho giao dịch.');
      return;
    }

    const ok = editingTx
      ? await updateTransaction(editingTx.id, {
          walletId,
          categoryId: activeCategoryId,
          amount,
          note: note.trim() || undefined,
        })
      : await createTransaction({
          walletId,
          categoryId: activeCategoryId,
          amount,
          type: txType,
          note: note.trim() || undefined,
        });
    if (ok) setSheetOpen(false);
  };

  const handleDelete = () => {
    if (!editingTx) return;
    Alert.alert(
      'Xóa giao dịch',
      'Giao dịch sẽ được chuyển vào thùng rác và hoàn trả lại số dư ví. Tiếp tục?',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: async () => {
            const ok = await deleteTransaction(editingTx.id);
            if (ok) setSheetOpen(false);
          },
        },
      ],
    );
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
              void fetchTransactions(0);
              void fetchMyWallets();
              void fetchAllCategories();
            }}
          />
        }>
        {/* Header: avatar + tiêu đề trái, chuông phải */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <AvatarMenuButton size={40} style={styles.avatar} textStyle={styles.avatarText} />
            <Text style={styles.headerTitle} numberOfLines={1}>
              Giao dịch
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
          {/* Search bar */}
          <View style={styles.searchBox}>
            <View style={styles.searchIcon} pointerEvents="none">
              <Search size={20} color={colors.onSurfaceVariant} strokeWidth={1.75} />
            </View>
            <TextInput
              value={keyword}
              onChangeText={setKeyword}
              placeholder="Tìm kiếm giao dịch, ví, danh mục..."
              placeholderTextColor={colors.onSurfaceVariant}
              style={styles.searchInput}
              returnKeyType="search"
            />
          </View>

          {/* 3 lối vào tạo giao dịch (thay cho nút +) */}
          <Card style={styles.quickCard}>
            <View style={styles.quickRow}>
              {QUICK_ACTIONS.map((action) => (
                <Pressable
                  key={action.label}
                  accessibilityRole="button"
                  accessibilityLabel={`Thêm ${action.label.toLowerCase()}`}
                  onPress={() => open(action.href)}
                  style={({ pressed }) => [styles.quickItem, pressed && styles.pressed]}>
                  <View style={[styles.quickIconWrap, { backgroundColor: action.bg }]}>
                    <action.icon size={22} color={action.fg} strokeWidth={1.75} />
                  </View>
                  <Text style={styles.quickLabel} numberOfLines={1}>
                    {action.label}
                  </Text>
                  <Text style={styles.quickHint} numberOfLines={1}>
                    {action.hint}
                  </Text>
                </Pressable>
              ))}
            </View>
          </Card>

          {/* Filter chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chips}>
            {CHIPS.map((item) => {
              const active = chip === item.key;
              return (
                <Pressable
                  key={item.key}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setChip(item.key)}
                  style={[styles.chip, active && styles.chipActive]}>
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {groups.length === 0 ? (
            <Text style={styles.empty}>
              {source.length === 0
                ? 'Chưa có giao dịch nào. Chọn Chi tiêu, Thu nhập hoặc Chuyển khoản ở trên để ghi giao dịch mới.'
                : 'Không tìm thấy giao dịch phù hợp.'}
            </Text>
          ) : (
            groups.map(([label, items]) => (
              <View key={label} style={styles.group}>
                <Text style={styles.groupTitle}>{label}</Text>
                <Card padded={false} style={[styles.groupCard, { padding: 16 }]}>
                  {items.map((tx, index) => {
                    const visual = categoryVisual(
                      tx.type === 'TRANSFER' ? 'Chuyển khoản' : tx.categoryName,
                    );
                    const isIncome = tx.type === 'INCOME';
                    const amountColor = isIncome
                      ? colors.success
                      : tx.type === 'TRANSFER'
                        ? colors.onSurfaceVariant
                        : colors.error;
                    const title =
                      tx.note?.trim() ||
                      tx.categoryName ||
                      (tx.type === 'TRANSFER' ? 'Chuyển khoản giữa ví' : 'Giao dịch');
                    const subtitle =
                      tx.type === 'TRANSFER'
                        ? [tx.walletName, tx.destinationWalletName].filter(Boolean).join(' → ')
                        : [tx.categoryName, tx.walletName].filter(Boolean).join(' • ');

                    return (
                      <Pressable
                        key={tx.id}
                        onPress={() => openEdit(tx)}
                        style={({ pressed }) => [
                          styles.row,
                          index === 0 && styles.rowFirst,
                          index === items.length - 1 && styles.rowLast,
                          pressed && { opacity: 0.75 },
                        ]}>
                        <View style={styles.left}>
                          <BieuTuongTron icon={visual.icon} tone={visual.tone} size={40} />
                          <View style={styles.info}>
                            <Text style={styles.title} numberOfLines={1}>
                              {title}
                            </Text>
                            <Text style={styles.subtitle} numberOfLines={1}>
                              {subtitle}
                            </Text>
                          </View>
                        </View>
                        <View style={styles.right}>
                          <Text
                            style={[styles.amount, { color: amountColor }]}
                            numberOfLines={1}>
                            {isIncome ? '+' : tx.type === 'EXPENSE' ? '−' : ''}
                            {formatVnd(tx.amount)}
                          </Text>
                          <Text style={styles.time}>{timeLabel(tx.transactionDate)}</Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </Card>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* Bottom sheet chi tiết / sửa giao dịch */}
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
                <Text style={sheet.sheetTitle}>Chi tiết giao dịch</Text>
                <Text style={sheet.sheetHint}>
                  Chỉnh sửa thông tin hoặc xóa giao dịch để hoàn trả số dư ví.
                </Text>
              </View>

              <Text style={sheet.sheetLabel}>Số tiền (₫)</Text>
              <TextInput
                value={amountDigits}
                onChangeText={(text) => setAmountDigits(text.replace(/[^0-9]/g, ''))}
                placeholder="0"
                placeholderTextColor={colors.faint}
                keyboardType="number-pad"
                style={sheet.amountInput}
              />

              <Text style={sheet.sheetLabel}>
                {txType === 'TRANSFER' ? 'Ví nguồn' : 'Ví thanh toán'}
              </Text>
              {wallets.length === 0 ? (
                <Text style={sheet.sheetHint}>
                  Bạn chưa có ví nào. Hãy tạo ví ở tab Ví trước nhé.
                </Text>
              ) : (
                <View style={sheet.chipRow}>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={sheet.chipScrollView}
                    contentContainerStyle={sheet.chipScroll}>
                    {wallets.map((w) => {
                      const active = w.id === walletId;
                      return (
                        <Pressable
                          key={w.id}
                          onPress={() => setWalletId(w.id)}
                          style={[sheet.chip, active && sheet.chipActive]}>
                          <Text style={[sheet.chipText, active && sheet.chipTextActive]}>
                            {w.name} ({groupDigits(w.balance)} ₫)
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </View>
              )}

              {txType === 'TRANSFER' ? (
                <>
                  <Text style={sheet.sheetLabel}>Ví nhận</Text>
                  <View style={sheet.chipRow}>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      style={sheet.chipScrollView}
                      contentContainerStyle={sheet.chipScroll}>
                      {wallets
                        .filter((w) => w.id !== walletId)
                        .map((w) => {
                          const active = w.id === destWalletId;
                          return (
                            <Pressable
                              key={w.id}
                              onPress={() => setDestWalletId(w.id)}
                              style={[sheet.chip, active && sheet.chipActive]}>
                              <Text style={[sheet.chipText, active && sheet.chipTextActive]}>
                                {w.name} ({groupDigits(w.balance)} ₫)
                              </Text>
                            </Pressable>
                          );
                        })}
                    </ScrollView>
                  </View>
                </>
              ) : (
                <>
                  <Text style={sheet.sheetLabel}>Danh mục</Text>
                  {filteredCategories.length === 0 ? (
                    <Text style={sheet.sheetHint}>Chưa có danh mục phù hợp.</Text>
                  ) : (
                    <View style={sheet.chipRow}>
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        style={sheet.chipScrollView}
                        contentContainerStyle={sheet.chipScroll}>
                        {filteredCategories.map((c) => {
                          const active = c.id === activeCategoryId;
                          return (
                            <Pressable
                              key={c.id}
                              onPress={() => setCategoryId(c.id)}
                              style={[sheet.chip, active && sheet.chipActive]}>
                              <Text style={[sheet.chipText, active && sheet.chipTextActive]}>
                                {c.name}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </ScrollView>
                    </View>
                  )}
                </>
              )}

              <Text style={sheet.sheetLabel}>Ghi chú</Text>
              <TextInput
                value={note}
                onChangeText={setNote}
                placeholder="VD: Ăn trưa, Tiền điện, Nhận lương..."
                placeholderTextColor={colors.faint}
                style={sheet.input}
              />

              <View style={sheet.actions}>
                {editingTx ? (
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
                    {submitting
                      ? 'Đang lưu...'
                      : editingTx
                        ? 'Cập nhật'
                        : 'Lưu giao dịch'}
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
