// Màn hình Giao dịch định kỳ
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import {
  ArrowLeft,
  Bell,
  FastForward,
  Pause,
  Pencil,
  Play,
  Plus,
  Repeat,
  Trash2,
} from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { BouncingPressable } from '@/components/ui/bouncing-pressable';
import { Card } from '@/components/ui/card';
import { DatePickerField } from '@/components/ui/date-picker-field';
import { MoneyInput } from '@/components/ui/money-input';
import { formatVnd, groupDigits } from '@/lib/format';
import { toast } from '@/lib/toast';
import { useCategoryStore } from '@/stores/useCategoryStore';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { useRecurringStore } from '@/stores/useRecurringStore';
import { useWalletStore } from '@/stores/useWalletStore';
import { sheetStyles as sheet } from '@/styles/sheet.styles';
import { colors, radius, shadow, type } from '@/theme/tokens';
import type { RecurringFrequency, RecurringTransaction } from '@/types/recurring';
import type { TransactionType } from '@/types/transaction';

const FREQUENCIES: { value: RecurringFrequency; label: string }[] = [
  { value: 'DAILY', label: 'Hàng ngày' },
  { value: 'WEEKLY', label: 'Hàng tuần' },
  { value: 'BIWEEKLY', label: '2 tuần / lần' },
  { value: 'MONTHLY', label: 'Hàng tháng' },
  { value: 'QUARTERLY', label: 'Hàng quý' },
  { value: 'YEARLY', label: 'Hàng năm' },
];

const FREQ_LABEL: Record<RecurringFrequency, string> = {
  DAILY: 'Hàng ngày',
  WEEKLY: 'Hàng tuần',
  BIWEEKLY: '2 tuần/lần',
  MONTHLY: 'Hàng tháng',
  QUARTERLY: 'Hàng quý',
  YEARLY: 'Hàng năm',
};

function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function RecurringScreen() {
  const insets = useSafeAreaInsets();
  const unreadCount = useNotificationStore((s) => s.unreadCount);

  const items = useRecurringStore((s) => s.items);
  const loading = useRecurringStore((s) => s.loading);
  const submitting = useRecurringStore((s) => s.submitting);
  const fetchRecurring = useRecurringStore((s) => s.fetchRecurring);
  const saveRecurring = useRecurringStore((s) => s.saveRecurring);
  const toggleRecurring = useRecurringStore((s) => s.toggleRecurring);
  const skipNextRecurring = useRecurringStore((s) => s.skipNextRecurring);
  const removeRecurring = useRecurringStore((s) => s.removeRecurring);

  const wallets = useWalletStore((s) => s.wallets);
  const fetchMyWallets = useWalletStore((s) => s.fetchMyWallets);
  const categories = useCategoryStore((s) => s.categories);
  const fetchAllCategories = useCategoryStore((s) => s.fetchAllCategories);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<RecurringTransaction | null>(null);
  const [txType, setTxType] = useState<TransactionType>('EXPENSE');
  const [amountDigits, setAmountDigits] = useState('');
  const [walletId, setWalletId] = useState('');
  const [destWalletId, setDestWalletId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [frequency, setFrequency] = useState<RecurringFrequency>('MONTHLY');
  const [startDate, setStartDate] = useState(todayIso);
  const [endDate, setEndDate] = useState('');
  const [reminderDays, setReminderDays] = useState('1');
  const [note, setNote] = useState('');

  useEffect(() => {
    void fetchRecurring();
    void fetchMyWallets();
    void fetchAllCategories();
  }, [fetchRecurring, fetchMyWallets, fetchAllCategories]);

  const activeWallets = useMemo(
    () => wallets.filter((w) => w.isActive),
    [wallets],
  );
  const availableWallets = activeWallets.length > 0 ? activeWallets : wallets;

  const filteredCategories = useMemo(
    () => categories.filter((c) => c.isActive && c.type === txType),
    [categories, txType],
  );

  const activeCount = useMemo(
    () => items.filter((it) => it.isActive).length,
    [items],
  );

  const monthlyActiveExpense = useMemo(
    () =>
      items
        .filter((it) => it.isActive && it.type === 'EXPENSE')
        .reduce((sum, it) => sum + it.amount, 0),
    [items],
  );

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/profile');
  };

  const openCreate = () => {
    setEditing(null);
    setTxType('EXPENSE');
    setAmountDigits('');
    setWalletId(availableWallets[0]?.id ?? '');
    setDestWalletId(availableWallets[1]?.id ?? '');
    const firstExpenseCat = categories.find((c) => c.isActive && c.type === 'EXPENSE');
    setCategoryId(firstExpenseCat?.id ?? '');
    setFrequency('MONTHLY');
    setStartDate(todayIso());
    setEndDate('');
    setReminderDays('1');
    setNote('');
    setFormOpen(true);
  };

  const openEdit = (item: RecurringTransaction) => {
    setEditing(item);
    setTxType(item.type);
    setAmountDigits(String(Math.round(item.amount)));
    setWalletId(item.walletId);
    setDestWalletId(item.destinationWalletId ?? '');
    setCategoryId(item.categoryId ?? '');
    setFrequency(item.frequency);
    setStartDate(item.startDate ?? item.nextRunDate?.slice(0, 10) ?? todayIso());
    setEndDate(item.endDate ?? '');
    setReminderDays(String(item.reminderDaysBefore ?? 1));
    setNote(item.note ?? '');
    setFormOpen(true);
  };

  const handleSave = async () => {
    const amount = Number(amountDigits || '0');
    if (amount <= 0) {
      toast.error('Số tiền định kỳ phải lớn hơn 0.');
      return;
    }
    if (!walletId) {
      toast.error('Vui lòng chọn ví thực hiện.');
      return;
    }
    if (txType === 'TRANSFER') {
      if (!destWalletId || destWalletId === walletId) {
        toast.error('Vui lòng chọn ví đích khác với ví nguồn.');
        return;
      }
    } else if (!categoryId) {
      toast.error('Vui lòng chọn danh mục.');
      return;
    }

    const parsedReminder = Number(reminderDays || '0');
    const ok = await saveRecurring(
      {
        walletId,
        destinationWalletId: txType === 'TRANSFER' ? destWalletId : undefined,
        categoryId: txType !== 'TRANSFER' ? categoryId : undefined,
        amount,
        type: txType,
        frequency,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        reminderDaysBefore: Number.isFinite(parsedReminder) ? parsedReminder : 0,
        note: note.trim() || undefined,
      },
      editing?.id,
    );
    if (ok) setFormOpen(false);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <BouncingPressable
            accessibilityRole="button"
            accessibilityLabel="Quay lại"
            onPress={goBack}
            scaleTo={0.92}
            style={styles.roundBtn}>
            <ArrowLeft size={20} color={colors.onSurface} strokeWidth={1.85} />
          </BouncingPressable>
          <Text style={styles.headerTitle}>Giao dịch định kỳ</Text>
        </View>
        <View style={styles.headerRight}>
          <BouncingPressable
            accessibilityRole="button"
            accessibilityLabel="Thêm lịch định kỳ"
            onPress={openCreate}
            scaleTo={0.92}
            style={[styles.roundBtn, { backgroundColor: colors.primary }]}>
            <Plus size={20} color={colors.onPrimary} strokeWidth={2.2} />
          </BouncingPressable>
          <BouncingPressable
            accessibilityRole="button"
            accessibilityLabel="Thông báo"
            onPress={() => router.push('/notifications')}
            scaleTo={0.92}
            style={styles.roundBtn}>
            <Bell size={20} color={colors.onSurface} strokeWidth={1.85} />
            {unreadCount > 0 ? <View style={styles.bellDot} /> : null}
          </BouncingPressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            tintColor={colors.primary}
            refreshing={loading}
            onRefresh={() => void fetchRecurring()}
          />
        }>
        <LinearGradient
          colors={[colors.primary, colors.primaryContainer]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}>
          <View style={styles.heroTop}>
            <Text style={styles.heroLabel}>Tổng chi định kỳ đang bật</Text>
            <View style={styles.heroBadge}>
              <Text style={styles.heroBadgeText}>
                {activeCount}/{items.length} đang chạy
              </Text>
            </View>
          </View>
          <Text style={styles.heroValue}>{formatVnd(monthlyActiveExpense)}</Text>
          <Text style={styles.heroHint}>
            Tự động ghi nhận tiền nhà, điện nước, lương định kỳ hoặc nhắc hẹn trước ngày đến kỳ.
          </Text>
        </LinearGradient>

        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={styles.mutedText}>Đang tải danh sách định kỳ...</Text>
          </View>
        ) : null}

        {!loading && items.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Repeat size={28} color={colors.primary} strokeWidth={1.8} />
            <Text style={styles.emptyTitle}>Chưa có giao dịch định kỳ nào</Text>
            <Text style={styles.mutedText}>
              Tạo lịch thu/chi tự động (tiền thuê nhà, gói cước, lương hàng tháng...) để không bỏ
              sót khoản cố định.
            </Text>
            <BouncingPressable onPress={openCreate} style={styles.primaryBtn}>
              <Plus size={17} color={colors.onPrimary} strokeWidth={2.2} />
              <Text style={styles.primaryBtnText}>Tạo giao dịch định kỳ</Text>
            </BouncingPressable>
          </Card>
        ) : (
          items.map((item) => {
            const isIncome = item.type === 'INCOME';
            const isTransfer = item.type === 'TRANSFER';
            return (
              <Card
                key={item.id}
                style={[styles.itemCard, !item.isActive && { opacity: 0.65 }]}>
                <View style={styles.itemTop}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.itemTitle}>
                      {item.note ||
                        item.categoryName ||
                        (isTransfer
                          ? `${item.walletName} → ${item.destinationWalletName}`
                          : 'Giao dịch định kỳ')}
                    </Text>
                    <Text style={styles.itemSub}>
                      {FREQ_LABEL[item.frequency]} • Ví: {item.walletName}
                      {item.categoryName ? ` • ${item.categoryName}` : ''}
                    </Text>
                    <Text style={styles.itemSub}>
                      Kỳ tiếp theo: {item.nextRunDate?.slice(0, 10)}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.itemAmount,
                      {
                        color: isIncome
                          ? colors.success
                          : isTransfer
                            ? colors.primary
                            : colors.error,
                      },
                    ]}>
                    {isIncome ? '+' : isTransfer ? '' : '-'}
                    {formatVnd(item.amount)}
                  </Text>
                </View>

                <View style={styles.actionRow}>
                  <Pressable
                    disabled={submitting}
                    onPress={() => void toggleRecurring(item.id)}
                    style={styles.smallActionBtn}>
                    {item.isActive ? (
                      <Pause size={14} color={colors.primary} strokeWidth={2} />
                    ) : (
                      <Play size={14} color={colors.primary} strokeWidth={2} />
                    )}
                    <Text style={styles.smallActionText}>
                      {item.isActive ? 'Tạm dừng' : 'Bật lại'}
                    </Text>
                  </Pressable>

                  {item.isActive ? (
                    <Pressable
                      disabled={submitting}
                      onPress={() => void skipNextRecurring(item.id)}
                      style={styles.smallActionBtn}>
                      <FastForward size={14} color={colors.primary} strokeWidth={2} />
                      <Text style={styles.smallActionText}>Bỏ qua kỳ tới</Text>
                    </Pressable>
                  ) : null}

                  <Pressable onPress={() => openEdit(item)} style={styles.smallActionBtn}>
                    <Pencil size={14} color={colors.primary} strokeWidth={2} />
                    <Text style={styles.smallActionText}>Sửa</Text>
                  </Pressable>

                  <Pressable
                    disabled={submitting}
                    onPress={() =>
                      Alert.alert('Xóa lịch định kỳ', 'Bạn chắc chắn muốn xóa lịch này?', [
                        { text: 'Hủy', style: 'cancel' },
                        {
                          text: 'Xóa',
                          style: 'destructive',
                          onPress: () => void removeRecurring(item.id),
                        },
                      ])
                    }
                    style={[styles.smallActionBtn, { borderColor: colors.errorContainer }]}>
                    <Trash2 size={14} color={colors.error} strokeWidth={2} />
                  </Pressable>
                </View>
              </Card>
            );
          })
        )}
      </ScrollView>

      {/* MODAL TẠO / SỬA GIAO DỊCH ĐỊNH KỲ */}
      <Modal
        visible={formOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setFormOpen(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={sheet.modalRoot}>
          <Pressable style={sheet.modalBackdrop} onPress={() => setFormOpen(false)} />
          <ScrollView
            style={[sheet.sheetScroll, { maxHeight: '88%' }]}
            contentContainerStyle={[
              sheet.sheet,
              { paddingBottom: Math.max(insets.bottom, 22) },
            ]}
            keyboardShouldPersistTaps="handled">
            <View style={sheet.sheetHeader}>
              <Text style={sheet.sheetTitle}>
                {editing ? 'Chỉnh sửa giao dịch định kỳ' : 'Thêm giao dịch định kỳ'}
              </Text>
              <Text style={sheet.sheetHint}>
                Hệ thống sẽ tự động tạo giao dịch và gửi nhắc nhở theo chu kỳ bạn đặt.
              </Text>
            </View>

            <Text style={sheet.sheetLabel}>Loại giao dịch</Text>
            <View style={sheet.segmentRow}>
              {(['EXPENSE', 'INCOME', 'TRANSFER'] as TransactionType[]).map((t) => {
                const active = txType === t;
                const label =
                  t === 'EXPENSE' ? 'Khoản chi' : t === 'INCOME' ? 'Khoản thu' : 'Chuyển ví';
                return (
                  <Pressable
                    key={t}
                    onPress={() => {
                      setTxType(t);
                      const cat = categories.find((c) => c.isActive && c.type === t);
                      setCategoryId(cat?.id ?? '');
                    }}
                    style={[sheet.segmentBtn, active && sheet.segmentBtnActive]}>
                    <Text style={[sheet.segmentText, active && sheet.segmentTextActive]}>
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={sheet.sheetLabel}>Số tiền (₫)</Text>
            <MoneyInput value={amountDigits} onChangeDigits={setAmountDigits} />

            <Text style={sheet.sheetLabel}>
              {txType === 'TRANSFER' ? 'Ví nguồn' : 'Ví thực hiện'}
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={sheet.chipScroll}>
              {availableWallets.map((w) => {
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

            {txType === 'TRANSFER' ? (
              <>
                <Text style={sheet.sheetLabel}>Ví đích nhận tiền</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={sheet.chipScroll}>
                  {availableWallets
                    .filter((w) => w.id !== walletId)
                    .map((w) => {
                      const active = w.id === destWalletId;
                      return (
                        <Pressable
                          key={w.id}
                          onPress={() => setDestWalletId(w.id)}
                          style={[sheet.chip, active && sheet.chipActive]}>
                          <Text style={[sheet.chipText, active && sheet.chipTextActive]}>
                            {w.name}
                          </Text>
                        </Pressable>
                      );
                    })}
                </ScrollView>
              </>
            ) : (
              <>
                <Text style={sheet.sheetLabel}>Danh mục</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={sheet.chipScroll}>
                  {filteredCategories.map((c) => {
                    const active = c.id === categoryId;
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
              </>
            )}

            <Text style={sheet.sheetLabel}>Chu kỳ lặp lại</Text>
            <View style={sheet.chipWrap}>
              {FREQUENCIES.map((f) => {
                const active = frequency === f.value;
                return (
                  <Pressable
                    key={f.value}
                    onPress={() => setFrequency(f.value)}
                    style={[sheet.chip, active && sheet.chipActive]}>
                    <Text style={[sheet.chipText, active && sheet.chipTextActive]}>
                      {f.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={sheet.sheetLabel}>Ngày bắt đầu</Text>
            <DatePickerField
              value={startDate}
              onChange={setStartDate}
              format="iso"
              allowClear={false}
            />

            <Text style={sheet.sheetLabel}>Ngày kết thúc (tùy chọn)</Text>
            <DatePickerField value={endDate} onChange={setEndDate} format="iso" />

            <Text style={sheet.sheetLabel}>Nhắc trước (số ngày)</Text>
            <TextInput
              value={reminderDays}
              onChangeText={setReminderDays}
              keyboardType="number-pad"
              placeholder="1"
              placeholderTextColor={colors.faint}
              style={sheet.input}
            />

            <Text style={sheet.sheetLabel}>Tên / Ghi chú</Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="VD: Tiền thuê trọ, Gói Netflix, Lương tháng..."
              placeholderTextColor={colors.faint}
              style={sheet.input}
            />

            <View style={sheet.actions}>
              <Pressable onPress={() => setFormOpen(false)} style={sheet.cancelBtn}>
                <Text style={sheet.cancelText}>Hủy</Text>
              </Pressable>
              <Pressable
                disabled={submitting}
                onPress={() => void handleSave()}
                style={[sheet.saveBtn, submitting && sheet.saveBtnDisabled]}>
                <Text style={sheet.saveText}>
                  {submitting ? 'Đang lưu...' : editing ? 'Lưu thay đổi' : 'Tạo lịch định kỳ'}
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  roundBtn: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.header,
  },
  headerTitle: {
    ...type.headlineMd,
    color: colors.onSurface,
  },
  bellDot: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.error,
  },
  scroll: {
    paddingHorizontal: 16,
    paddingBottom: 36,
    gap: 14,
  },
  hero: {
    borderRadius: radius.card,
    padding: 20,
    gap: 8,
    ...shadow.hero,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroLabel: {
    ...type.labelMd,
    color: colors.onPrimaryContainer,
  },
  heroBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.badge,
    backgroundColor: colors.whiteSoft,
  },
  heroBadgeText: {
    ...type.labelSm,
    color: colors.onPrimary,
  },
  heroValue: {
    ...type.displaySm,
    color: colors.onPrimary,
  },
  heroHint: {
    ...type.bodySm,
    color: colors.onPrimaryContainer,
  },
  loadingWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
  },
  emptyCard: {
    padding: 22,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: {
    ...type.titleMd,
    color: colors.onSurface,
    textAlign: 'center',
  },
  mutedText: {
    ...type.bodyMd,
    color: colors.onSurfaceVariant,
    textAlign: 'center',
  },
  primaryBtn: {
    minHeight: 44,
    paddingHorizontal: 18,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
    ...shadow.primaryButton,
  },
  primaryBtnText: {
    ...type.labelLg,
    color: colors.onPrimary,
  },
  itemCard: {
    padding: 16,
    gap: 10,
  },
  itemTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  itemTitle: {
    ...type.titleMd,
    color: colors.onSurface,
  },
  itemSub: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },
  itemAmount: {
    ...type.titleMd,
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingTop: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.outlineVariant,
  },
  smallActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surface,
  },
  smallActionText: {
    ...type.labelSm,
    color: colors.primary,
  },
});
