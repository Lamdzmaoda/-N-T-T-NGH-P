// Màn hình Sổ nợ (Quản lý khoản vay & cho vay)
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  Bell,
  Plus,
  Trash2,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DatePickerField } from '@/components/ui/date-picker-field';
import { MoneyInput } from '@/components/ui/money-input';
import { TextField } from '@/components/ui/text-field';
import { groupDigits } from '@/lib/format';
import { toast } from '@/lib/toast';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { debtsStyles as styles } from '@/styles/debts.styles';
import { colors } from '@/theme/tokens';

type DebtDirection = 'receivable' | 'payable';
type DebtStatus = 'open' | 'settled';
type DebtFilter = 'all' | DebtDirection;

type DebtItem = {
  id: string;
  person: string;
  direction: DebtDirection;
  amount: number;
  /** Chuỗi ngày hiển thị, ví dụ "15/12/2026". */
  dueLabel?: string;
  note?: string;
  status: DebtStatus;
};

// TODO: backend chưa có API sổ nợ — dữ liệu mẫu và mọi thay đổi chỉ lưu trong state cục bộ.
const SAMPLE_DEBTS: DebtItem[] = [
  {
    id: 'd1',
    person: 'Minh Tuấn',
    direction: 'receivable',
    amount: 2_500_000,
    dueLabel: '15/12/2026',
    status: 'open',
  },
  {
    id: 'd2',
    person: 'Lan Anh',
    direction: 'receivable',
    amount: 2_000_000,
    dueLabel: '20/12/2026',
    status: 'open',
  },
  {
    id: 'd3',
    person: 'Hoàng Nam',
    direction: 'payable',
    amount: 1_200_000,
    note: 'Tiền ăn nhóm T11',
    status: 'open',
  },
  {
    id: 'd4',
    person: 'Thu Hà',
    direction: 'payable',
    amount: 650_000,
    note: 'Chia tiền vé xem phim',
    status: 'open',
  },
];

const FILTERS: { key: DebtFilter; label: string }[] = [
  { key: 'all', label: 'Tất cả' },
  { key: 'receivable', label: 'Cần thu' },
  { key: 'payable', label: 'Cần trả' },
];

/** +2.500.000 ₫ / −650.000 ₫ */
function signedVnd(value: number): string {
  const sign = value < 0 ? '−' : '+';
  return `${sign}${groupDigits(value)} ₫`;
}

export default function DebtsScreen() {
  const unreadCount = useNotificationStore((s) => s.unreadCount);

  const [debts, setDebts] = useState<DebtItem[]>(SAMPLE_DEBTS);
  const [filter, setFilter] = useState<DebtFilter>('all');

  const [addOpen, setAddOpen] = useState(false);
  const [person, setPerson] = useState('');
  const [amountDigits, setAmountDigits] = useState('');
  const [direction, setDirection] = useState<DebtDirection>('receivable');
  const [due, setDue] = useState('');
  const [note, setNote] = useState('');

  const openDebts = useMemo(() => debts.filter((d) => d.status === 'open'), [debts]);

  const totalReceivable = useMemo(
    () =>
      openDebts
        .filter((d) => d.direction === 'receivable')
        .reduce((sum, d) => sum + d.amount, 0),
    [openDebts],
  );
  const totalPayable = useMemo(
    () =>
      openDebts
        .filter((d) => d.direction === 'payable')
        .reduce((sum, d) => sum + d.amount, 0),
    [openDebts],
  );
  const balance = totalReceivable - totalPayable;

  const visibleDebts = useMemo(
    () => (filter === 'all' ? debts : debts.filter((d) => d.direction === filter)),
    [debts, filter],
  );

  const amountLabel = amountDigits ? groupDigits(Number(amountDigits)) : '';
  const amountValue = Number(amountDigits || '0');

  // Giữ chuỗi số thuần; khi xoá dấu phân cách ở cuối thì bỏ luôn chữ số cuối
  // để người dùng vẫn xoá được (tránh kẹt ở "2.500.000").
  const onChangeAmount = (text: string) => {
    const digits = text.replace(/\D/g, '');
    if (digits === amountDigits && text.length < amountLabel.length) {
      setAmountDigits(digits.slice(0, -1));
      return;
    }
    setAmountDigits(digits);
  };

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const toggleSettled = (item: DebtItem) => {
    const settling = item.status === 'open';
    setDebts((prev) =>
      prev.map((d) =>
        d.id === item.id ? { ...d, status: settling ? 'settled' : 'open' } : d,
      ),
    );

    if (settling) {
      toast.success(
        item.direction === 'receivable' ? 'Đã đánh dấu khoản đã thu' : 'Đã đánh dấu khoản đã trả',
      );
    } else {
      toast.info('Đã mở lại khoản nợ');
    }
  };

  const removeDebt = (item: DebtItem) => {
    Alert.alert('Xoá khoản nợ', `Xoá khoản nợ với ${item.person}?`, [
      { text: 'Huỷ', style: 'cancel' },
      {
        text: 'Xoá',
        style: 'destructive',
        onPress: () => {
          setDebts((prev) => prev.filter((d) => d.id !== item.id));
          toast.success('Đã xoá khoản nợ');
        },
      },
    ]);
  };

  const closeAdd = () => {
    setAddOpen(false);
    setPerson('');
    setAmountDigits('');
    setDirection('receivable');
    setDue('');
    setNote('');
  };

  const onAddDebt = () => {
    if (!person.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập tên người vay hoặc cho vay.');
      return;
    }
    if (!Number.isFinite(amountValue) || amountValue <= 0) {
      Alert.alert('Số tiền không hợp lệ', 'Vui lòng nhập số tiền lớn hơn 0.');
      return;
    }

    const item: DebtItem = {
      id: `local-${Date.now()}`,
      person: person.trim(),
      direction,
      amount: amountValue,
      dueLabel: due.trim() || undefined,
      note: note.trim() || undefined,
      status: 'open',
    };

    // TODO: backend chưa có API sổ nợ — thêm vào state cục bộ.
    setDebts((prev) => [item, ...prev]);
    toast.success('Đã thêm khoản nợ mới');
    closeAdd();
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Quay lại Trang chủ"
            onPress={goBack}
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
            <ArrowLeft size={20} color={colors.onSurface} strokeWidth={1.75} />
          </Pressable>
          <Text style={styles.headerTitle}>Sổ nợ</Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={unreadCount > 0 ? 'Thông báo chưa đọc' : 'Thông báo'}
          onPress={() => router.push('/notifications')}
          style={({ pressed }) => [styles.bellButton, pressed && styles.pressed]}>
          <Bell size={22} color={colors.onSurface} strokeWidth={1.75} />
          {unreadCount > 0 ? <View style={styles.bellDot} /> : null}
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Tổng quan */}
        <LinearGradient
          colors={[colors.primary, colors.primaryContainer]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}>
          <View style={styles.heroTop}>
            <Text style={styles.heroLabel}>Chênh lệch sổ nợ</Text>
            <View style={styles.heroBadge}>
              <Text style={styles.heroBadgeText}>{openDebts.length} khoản mở</Text>
            </View>
          </View>

          <Text style={styles.heroValue}>{signedVnd(balance)}</Text>

          <View style={styles.heroStats}>
            <View style={styles.heroStat}>
              <Text style={styles.heroStatLabel}>Cần thu (Cho vay)</Text>
              <Text style={styles.heroStatValue}>{groupDigits(totalReceivable)} ₫</Text>
            </View>
            <View style={styles.heroStat}>
              <Text style={styles.heroStatLabel}>Cần trả (Đi vay)</Text>
              <Text style={styles.heroStatValue}>{groupDigits(totalPayable)} ₫</Text>
            </View>
          </View>
        </LinearGradient>

        {/* Bộ lọc */}
        <View style={styles.filters} accessibilityRole="tablist">
          {FILTERS.map((item) => {
            const active = filter === item.key;
            return (
              <Pressable
                key={item.key}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => setFilter(item.key)}
                style={({ pressed }) => [
                  styles.filter,
                  active && styles.filterActive,
                  pressed && styles.pressed,
                ]}>
                <Text style={[styles.filterText, active && styles.filterTextActive]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Danh sách khoản nợ */}
        <View style={styles.list}>
          {visibleDebts.map((item) => {
            const receivable = item.direction === 'receivable';
            const settled = item.status === 'settled';
            const iconBg = receivable ? colors.successContainer : colors.errorContainer;
            const iconFg = receivable ? colors.onSuccessContainer : colors.onErrorContainer;
            const meta = `${receivable ? 'Cho vay' : 'Đi vay'} · ${
              item.dueLabel ? `Hạn ${item.dueLabel}` : item.note || 'Không kỳ hạn'
            }`;

            return (
              <Card key={item.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={styles.identity}>
                    <View style={[styles.iconCircle, { backgroundColor: iconBg }]}>
                      {receivable ? (
                        <ArrowDownLeft size={20} color={iconFg} strokeWidth={1.75} />
                      ) : (
                        <ArrowUpRight size={20} color={iconFg} strokeWidth={1.75} />
                      )}
                    </View>
                    <View style={styles.identityText}>
                      <Text style={styles.name} numberOfLines={1}>
                        {item.person}
                      </Text>
                      <Text style={styles.meta} numberOfLines={1}>
                        {meta}
                      </Text>
                    </View>
                  </View>

                  {settled ? (
                    <View style={styles.statusSettled}>
                      <Text style={styles.statusSettledText}>Đã tất toán</Text>
                    </View>
                  ) : (
                    <View
                      style={[
                        styles.statusOpen,
                        {
                          backgroundColor: receivable
                            ? colors.successContainer
                            : colors.errorContainer,
                        },
                      ]}>
                      <Text
                        style={[
                          styles.statusOpenText,
                          {
                            color: receivable
                              ? colors.onSuccessContainer
                              : colors.onErrorContainer,
                          },
                        ]}>
                        {receivable ? 'Cần thu' : 'Cần trả'}
                      </Text>
                    </View>
                  )}
                </View>

                <View style={styles.cardBottom}>
                  <Text
                    style={[
                      styles.amount,
                      receivable ? styles.amountPositive : styles.amountNegative,
                      settled && styles.amountSettled,
                    ]}
                    numberOfLines={1}
                    adjustsFontSizeToFit>
                    {signedVnd(receivable ? item.amount : -item.amount)}
                  </Text>

                  <View style={styles.actions}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={
                        settled
                          ? 'Hoàn tác tất toán'
                          : receivable
                            ? 'Đánh dấu đã thu'
                            : 'Đánh dấu đã trả'
                      }
                      onPress={() => toggleSettled(item)}
                      style={({ pressed }) => [
                        styles.actionButton,
                        settled && styles.actionButtonSettled,
                        pressed && styles.pressed,
                      ]}>
                      <Text
                        style={[styles.actionText, settled && styles.actionTextSettled]}>
                        {settled ? 'Hoàn tác' : receivable ? 'Đánh dấu đã thu' : 'Đánh dấu đã trả'}
                      </Text>
                    </Pressable>

                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Xoá khoản nợ với ${item.person}`}
                      onPress={() => removeDebt(item)}
                      style={({ pressed }) => [styles.trashButton, pressed && styles.pressed]}>
                      <Trash2 size={16} color={colors.onSurfaceVariant} strokeWidth={1.75} />
                    </Pressable>
                  </View>
                </View>
              </Card>
            );
          })}

          {visibleDebts.length === 0 ? (
            <Card style={styles.empty}>
              <Text style={styles.emptyText}>Chưa có khoản nợ nào trong nhóm này.</Text>
            </Card>
          ) : null}
        </View>

        <Button
          label="Thêm khoản nợ mới"
          icon={Plus}
          onPress={() => setAddOpen(true)}
          style={styles.addButton}
        />
      </ScrollView>

      {/* Modal thêm khoản nợ (lưu cục bộ) */}
      <Modal visible={addOpen} transparent animationType="fade" onRequestClose={closeAdd}>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={styles.modalScroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>Thêm khoản nợ mới</Text>
              <Text style={styles.modalSubtitle}>
                Khoản nợ chỉ lưu trên thiết bị vì backend chưa có API sổ nợ.
              </Text>

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Tên người</Text>
                <TextField
                  value={person}
                  onChangeText={setPerson}
                  placeholder="Ví dụ: Minh Tuấn"
                  autoCapitalize="words"
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Số tiền (₫)</Text>
                <MoneyInput
                  value={amountDigits}
                  onChangeDigits={setAmountDigits}
                  placeholder="0"
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Loại khoản nợ</Text>
                <View style={styles.typeRow}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: direction === 'receivable' }}
                    onPress={() => setDirection('receivable')}
                    style={({ pressed }) => [
                      styles.typeChip,
                      direction === 'receivable' && styles.typeChipActive,
                      pressed && styles.pressed,
                    ]}>
                    <Text
                      style={[
                        styles.typeChipText,
                        direction === 'receivable' && styles.typeChipTextActive,
                      ]}>
                      Cho vay
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: direction === 'payable' }}
                    onPress={() => setDirection('payable')}
                    style={({ pressed }) => [
                      styles.typeChip,
                      direction === 'payable' && styles.typeChipActive,
                      pressed && styles.pressed,
                    ]}>
                    <Text
                      style={[
                        styles.typeChipText,
                        direction === 'payable' && styles.typeChipTextActive,
                      ]}>
                      Đi vay
                    </Text>
                  </Pressable>
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Hạn trả (tuỳ chọn)</Text>
                <DatePickerField
                  value={due}
                  onChange={setDue}
                  format="dmy"
                  placeholder="Chọn ngày hạn trả"
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Ghi chú (tuỳ chọn)</Text>
                <TextField
                  value={note}
                  onChangeText={setNote}
                  placeholder="Ví dụ: Tiền ăn nhóm T11"
                />
              </View>

              <View style={styles.modalActions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Huỷ thêm khoản nợ"
                  onPress={closeAdd}
                  style={({ pressed }) => [
                    styles.modalButton,
                    styles.modalCancel,
                    pressed && styles.pressed,
                  ]}>
                  <Text style={styles.modalCancelText}>Huỷ</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Lưu khoản nợ"
                  onPress={onAddDebt}
                  style={({ pressed }) => [
                    styles.modalButton,
                    styles.modalSubmit,
                    pressed && styles.pressed,
                  ]}>
                  <Text style={styles.modalSubmitText}>Thêm khoản nợ</Text>
                </Pressable>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}
