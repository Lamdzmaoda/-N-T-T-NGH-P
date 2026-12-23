import { router } from 'expo-router';
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowLeftRight,
  ArrowUpRight,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DatePickerField } from '@/components/ui/date-picker-field';
import { describeVndAmount, formatMoneyInput, groupDigits } from '@/lib/format';
import { useCategoryStore } from '@/stores/useCategoryStore';
import { useTransactionStore } from '@/stores/useTransactionStore';
import { useWalletStore } from '@/stores/useWalletStore';
import { transactionFormStyles as styles } from '@/styles/transaction-form.styles';
import { colors } from '@/theme/tokens';

type FormType = 'EXPENSE' | 'INCOME' | 'TRANSFER';

type Props = {
  type: FormType;
  title: string;
  subtitle: string;
};

const VISUALS: Record<FormType, { icon: LucideIcon; bg: string; fg: string }> = {
  EXPENSE: { icon: ArrowUpRight, bg: colors.errorContainer, fg: colors.onErrorContainer },
  INCOME: { icon: ArrowDownLeft, bg: colors.successContainer, fg: colors.onSuccessContainer },
  TRANSFER: { icon: ArrowLeftRight, bg: colors.secondaryContainer, fg: colors.primary },
};

/**
 * Màn hình tạo giao dịch dùng chung cho 3 loại: Chi tiêu, Thu nhập, Chuyển khoản.
 * Mỗi loại được mở từ một route riêng nên tiêu đề / nội dung luôn tương ứng.
 */
export function TransactionFormScreen({ type, title, subtitle }: Props) {
  const wallets = useWalletStore((s) => s.wallets);
  const fetchMyWallets = useWalletStore((s) => s.fetchMyWallets);
  const categories = useCategoryStore((s) => s.categories);
  const fetchAllCategories = useCategoryStore((s) => s.fetchAllCategories);
  const submitting = useTransactionStore((s) => s.submitting);
  const createTransaction = useTransactionStore((s) => s.createTransaction);
  const transferMoney = useTransactionStore((s) => s.transferMoney);

  const [amountDigits, setAmountDigits] = useState('');
  const [walletId, setWalletId] = useState('');
  const [destWalletId, setDestWalletId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [txDate, setTxDate] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
  const [note, setNote] = useState('');

  useEffect(() => {
    if (wallets.length === 0) void fetchMyWallets();
    if (categories.length === 0) void fetchAllCategories();
  }, [wallets.length, categories.length, fetchMyWallets, fetchAllCategories]);

  // Giá trị mặc định được suy ra trực tiếp, không cần setState trong effect.
  const activeWalletId = wallets.some((w) => w.id === walletId)
    ? walletId
    : (wallets[0]?.id ?? '');
  const activeDestWalletId =
    type === 'TRANSFER'
      ? wallets.some((w) => w.id === destWalletId && w.id !== activeWalletId)
        ? destWalletId
        : (wallets.find((w) => w.id !== activeWalletId)?.id ?? '')
      : '';

  const filteredCategories = useMemo(
    () =>
      categories.filter(
        // Backend trả isActive = null cho danh mục mặc định -> coi như đang hoạt động.
        (c) => c.isActive !== false && c.type === (type === 'INCOME' ? 'INCOME' : 'EXPENSE'),
      ),
    [categories, type],
  );

  const activeCategoryId = filteredCategories.some((c) => c.id === categoryId)
    ? categoryId
    : (filteredCategories[0]?.id ?? '');

  const visual = VISUALS[type];
  const HeaderIcon = visual.icon;

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/transactions');
  };

  const handleSave = async () => {
    const amount = Number(amountDigits);
    if (!Number.isFinite(amount) || amount <= 0) {
      Alert.alert('Số tiền chưa hợp lệ', 'Vui lòng nhập số tiền lớn hơn 0.');
      return;
    }
    if (!activeWalletId) {
      Alert.alert('Chưa chọn ví', 'Vui lòng chọn ví thực hiện giao dịch.');
      return;
    }

    if (type === 'TRANSFER') {
      if (!activeDestWalletId) {
        Alert.alert('Chưa chọn ví nhận', 'Vui lòng chọn ví nhận tiền.');
        return;
      }
      if (activeDestWalletId === activeWalletId) {
        Alert.alert('Ví không hợp lệ', 'Ví chuyển và ví nhận không được trùng nhau.');
        return;
      }
      const ok = await transferMoney({
        sourceWalletId: activeWalletId,
        destinationWalletId: activeDestWalletId,
        amount,
        transactionDate: txDate ? `${txDate}T12:00:00` : undefined,
        note: note.trim() || undefined,
      });
      if (ok) goBack();
      return;
    }

    if (!activeCategoryId) {
      Alert.alert('Chưa chọn danh mục', 'Vui lòng chọn danh mục cho giao dịch.');
      return;
    }

    const ok = await createTransaction({
      walletId: activeWalletId,
      categoryId: activeCategoryId,
      amount,
      type,
      transactionDate: txDate ? `${txDate}T12:00:00` : undefined,
      note: note.trim() || undefined,
    });
    if (ok) goBack();
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Quay lại"
          onPress={goBack}
          style={({ pressed }) => [styles.headerBtn, pressed && styles.pressed]}>
          <ArrowLeft size={20} color={colors.onSurface} strokeWidth={1.75} />
        </Pressable>
        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {title}
          </Text>
          <Text style={styles.headerSubtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        </View>
        <View style={[styles.headerIcon, { backgroundColor: visual.bg }]}>
          <HeaderIcon size={20} color={visual.fg} strokeWidth={1.75} />
        </View>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <Card style={styles.amountCard}>
            <Text style={styles.amountLabel}>Số tiền</Text>
            <View style={styles.amountRow}>
              <TextInput
                value={formatMoneyInput(amountDigits)}
                onChangeText={(text) =>
                  setAmountDigits(text.replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, ''))
                }
                placeholder="0"
                placeholderTextColor={colors.faint}
                keyboardType="number-pad"
                style={styles.amountInput}
                maxLength={19}
              />
              <Text style={styles.currency}>₫</Text>
            </View>
            {describeVndAmount(amountDigits) ? (
              <Text style={[styles.hint, { color: colors.primary, fontWeight: '600' }]}>
                Nhận diện: {describeVndAmount(amountDigits)}
              </Text>
            ) : null}
          </Card>

          <View style={styles.section}>
            <Text style={styles.sectionLabel}>
              {type === 'TRANSFER' ? 'Ví nguồn' : 'Ví thanh toán'}
            </Text>
            {wallets.length === 0 ? (
              <Text style={styles.hint}>Bạn chưa có ví nào. Hãy tạo ví ở tab Ví trước nhé.</Text>
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipScroll}>
                {wallets.map((w) => {
                  const active = w.id === activeWalletId;
                  return (
                    <Pressable
                      key={w.id}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      onPress={() => setWalletId(w.id)}
                      style={[styles.chip, active && styles.chipActive]}>
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {w.name} · {groupDigits(w.balance)} ₫
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}
          </View>

          {type === 'TRANSFER' ? (
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Ví nhận</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipScroll}>
                {wallets
                  .filter((w) => w.id !== activeWalletId)
                  .map((w) => {
                    const active = w.id === activeDestWalletId;
                    return (
                      <Pressable
                        key={w.id}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        onPress={() => setDestWalletId(w.id)}
                        style={[styles.chip, active && styles.chipActive]}>
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {w.name} · {groupDigits(w.balance)} ₫
                        </Text>
                      </Pressable>
                    );
                  })}
              </ScrollView>
            </View>
          ) : (
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Danh mục</Text>
              {filteredCategories.length === 0 ? (
                <Text style={styles.hint}>
                  Chưa có danh mục {type === 'INCOME' ? 'thu nhập' : 'chi tiêu'} nào.
                </Text>
              ) : (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.chipScroll}>
                  {filteredCategories.map((c) => {
                    const active = c.id === activeCategoryId;
                    return (
                      <Pressable
                        key={c.id}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        onPress={() => setCategoryId(c.id)}
                        style={[styles.chip, active && styles.chipActive]}>
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {c.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              )}
            </View>
          )}

          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Ngày giao dịch</Text>
            <DatePickerField
              value={txDate}
              onChange={setTxDate}
              format="iso"
              allowClear={false}
            />
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Ghi chú</Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="VD: Ăn trưa, Tiền điện, Nhận lương..."
              placeholderTextColor={colors.faint}
              style={styles.noteInput}
            />
          </View>

          <View style={styles.footer}>
            <Button
              label={
                type === 'TRANSFER'
                  ? 'Chuyển tiền'
                  : type === 'INCOME'
                    ? 'Lưu khoản thu'
                    : 'Lưu khoản chi'
              }
              loading={submitting}
              disabled={submitting}
              onPress={() => void handleSave()}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
