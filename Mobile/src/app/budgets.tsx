import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ArrowLeft, Bell, Plus, Target } from 'lucide-react-native';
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
import { categoryVisual } from '@/lib/category-visual';
import { formatVnd, groupDigits } from '@/lib/format';
import { getErrorMessage } from '@/lib/errorHandler';
import { toast } from '@/lib/toast';
import { categoryService } from '@/services/categoryService';
import { useBudgetStore } from '@/stores/useBudgetStore';
import { useCategoryStore } from '@/stores/useCategoryStore';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { budgetsStyles as bStyles } from '@/styles/budgets.styles';
import { sheetStyles as sheet } from '@/styles/sheet.styles';
import { walletsStyles as styles } from '@/styles/wallets.styles';
import { colors, type Tone } from '@/theme/tokens';
import type { BudgetProgressResponse } from '@/types/budget';

const BAR_COLORS: Record<Tone, string> = {
  primary: colors.primary,
  success: colors.success,
  danger: colors.error,
  warning: colors.tertiary,
  purple: colors.secondary,
};

function barToneForBudget(item: BudgetProgressResponse, defaultTone: Tone): Tone {
  if (item.isExceeded || item.percent >= 100) return 'danger';
  if (item.percent >= 80) return 'warning';
  return defaultTone;
}

export default function BudgetsScreen() {
  const insets = useSafeAreaInsets();
  const budgets = useBudgetStore((s) => s.budgets);
  const loading = useBudgetStore((s) => s.loading);
  const submitting = useBudgetStore((s) => s.submitting);
  const fetchBudgetProgress = useBudgetStore((s) => s.fetchBudgetProgress);
  const createBudget = useBudgetStore((s) => s.createBudget);
  const updateBudget = useBudgetStore((s) => s.updateBudget);
  const deleteBudget = useBudgetStore((s) => s.deleteBudget);

  const categories = useCategoryStore((s) => s.categories);
  const fetchAllCategories = useCategoryStore((s) => s.fetchAllCategories);
  const unreadCount = useNotificationStore((s) => s.unreadCount);
  const fetchNotifications = useNotificationStore((s) => s.fetchNotifications);

  const now = useMemo(() => new Date(), []);
  const month = now.getMonth() + 1;
  const year = now.getFullYear();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<BudgetProgressResponse | null>(null);
  const [categoryNameInput, setCategoryNameInput] = useState('');
  const [amountDigits, setAmountDigits] = useState('');
  const [creatingCategory, setCreatingCategory] = useState(false);

  useEffect(() => {
    void fetchBudgetProgress(month, year);
    void fetchAllCategories();
    void fetchNotifications();
  }, [month, year, fetchBudgetProgress, fetchAllCategories, fetchNotifications]);

  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === 'EXPENSE' && c.isActive),
    [categories],
  );

  const totalSpent = budgets.reduce((sum, item) => sum + item.spent, 0);
  const totalLimit = budgets.reduce((sum, item) => sum + item.limit, 0);
  const totalPercent = totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0;
  const remaining = Math.max(totalLimit - totalSpent, 0);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/profile');
  };

  const openCreate = () => {
    setEditingBudget(null);
    setCategoryNameInput('');
    setAmountDigits('');
    setSheetOpen(true);
  };

  const openEdit = (item: BudgetProgressResponse) => {
    setEditingBudget(item);
    setCategoryNameInput(item.categoryName);
    setAmountDigits(String(Math.round(item.limit)));
    setSheetOpen(true);
  };

  const resolveCategoryId = async (rawName: string): Promise<string | null> => {
    const trimmed = rawName.trim();
    const existing = expenseCategories.find(
      (c) => c.name.trim().toLowerCase() === trimmed.toLowerCase(),
    );
    if (existing) return existing.id;

    // Nếu danh mục chưa tồn tại trên Backend thì tạo mới trước khi lưu ngân sách.
    try {
      setCreatingCategory(true);
      const created = await categoryService.createCategory({
        name: trimmed,
        type: 'EXPENSE',
      });
      await fetchAllCategories(true);
      return created.id;
    } catch (error) {
      console.error('Lỗi tạo danh mục:', error);
      toast.error(getErrorMessage(error, 'Không thể tạo danh mục mới'));
      return null;
    } finally {
      setCreatingCategory(false);
    }
  };

  const handleSave = async () => {
    const trimmedName = categoryNameInput.trim();
    const limitAmount = Number(amountDigits);

    if (!trimmedName) {
      Alert.alert('Thiếu danh mục', 'Vui lòng nhập hoặc chọn tên danh mục chi tiêu.');
      return;
    }
    if (!Number.isFinite(limitAmount) || limitAmount <= 0) {
      Alert.alert('Số tiền chưa hợp lệ', 'Vui lòng nhập hạn mức lớn hơn 0.');
      return;
    }

    const categoryId = await resolveCategoryId(trimmedName);
    if (!categoryId) return;

    const payload = { categoryId, amount: limitAmount, month, year };
    const ok = editingBudget
      ? await updateBudget(editingBudget.id, payload)
      : await createBudget(payload);
    if (ok) setSheetOpen(false);
  };

  const handleDelete = () => {
    if (!editingBudget) return;
    Alert.alert(
      'Xóa ngân sách',
      `Bạn có chắc muốn xóa hạn mức "${editingBudget.categoryName}"?`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: async () => {
            const ok = await deleteBudget(editingBudget.id, month, year);
            if (ok) setSheetOpen(false);
          },
        },
      ],
    );
  };

  const busy = submitting || creatingCategory;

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
              void fetchBudgetProgress(month, year);
              void fetchAllCategories(true);
            }}
          />
        }>
        {/* Header: quay lại + tiêu đề + chuông (đồng bộ layout Ví) */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Quay lại"
              onPress={goBack}
              style={({ pressed }) => [styles.bell, pressed && styles.pressed]}>
              <ArrowLeft size={20} color={colors.onSurface} strokeWidth={1.75} />
            </Pressable>
            <Text style={styles.headerTitle} numberOfLines={1}>
              Ngân sách
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Thông báo chưa đọc"
            onPress={() => router.push('/notifications')}
            style={({ pressed }) => [styles.bell, pressed && styles.pressed]}>
            <Bell size={22} color={colors.onSurface} strokeWidth={1.75} />
            {unreadCount > 0 ? <View style={styles.bellDot} /> : null}
          </Pressable>
        </View>

        <View style={styles.main}>
          {/* Hero: Tổng ngân sách tháng (giống Tổng số dư trang Ví) */}
          <LinearGradient
            colors={[colors.primary, colors.primaryContainer]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={bStyles.summary}>
            <View style={bStyles.summaryTop}>
              <Text style={bStyles.summaryLabel} numberOfLines={1}>
                Ngân sách tháng {month}/{year}
              </Text>
              <View style={bStyles.summaryBadge}>
                <Text style={bStyles.summaryBadgeText}>
                  {budgets.length} mục · {totalPercent}%
                </Text>
              </View>
            </View>

            <Text style={bStyles.summaryValue} numberOfLines={1} adjustsFontSizeToFit>
              {formatVnd(totalLimit)}
            </Text>

            <View style={bStyles.summaryTrack}>
              <View
                style={[
                  bStyles.summaryFill,
                  { width: `${Math.max(0, Math.min(totalPercent, 100))}%` },
                ]}
              />
            </View>

            <View style={bStyles.summaryFooter}>
              <Text style={bStyles.summaryFooterText}>
                Đã chi: {groupDigits(totalSpent)} ₫
              </Text>
              <Text style={bStyles.summaryRemaining}>
                Còn {groupDigits(remaining)} ₫
              </Text>
            </View>
          </LinearGradient>

          {/* Danh sách thẻ ngân sách (cấu trúc giống thẻ Ví) */}
          {budgets.length === 0 ? (
            <Card style={{ alignItems: 'center', gap: 8, paddingVertical: 28 }}>
              <BieuTuongTron icon={Target} tone="primary" size={44} />
              <Text style={styles.name}>Chưa có ngân sách nào</Text>
              <Text style={[styles.footerText, { textAlign: 'center' }]}>
                Bấm "+ Thêm ngân sách" bên dưới để đặt hạn mức cho danh mục bạn muốn.
              </Text>
            </Card>
          ) : (
            <View style={styles.list} accessibilityLabel="Danh sách ngân sách">
              {budgets.map((item) => {
                const visual = categoryVisual(item.categoryName);
                const barTone = barToneForBudget(item, visual.tone);
                const percent = Math.round(item.percent ?? 0);
                const exceeded = item.isExceeded || percent >= 100;
                const diff = item.limit - item.spent;

                return (
                  <Pressable
                    key={item.id}
                    onPress={() => openEdit(item)}
                    style={({ pressed }) => pressed && styles.pressed}>
                    <Card style={styles.card}>
                      <View style={styles.cardTop}>
                        <View style={styles.identity}>
                          <BieuTuongTron icon={visual.icon} tone={visual.tone} size={44} />
                          <View style={styles.identityText}>
                            <Text style={styles.name} numberOfLines={1}>
                              {item.categoryName}
                            </Text>
                            <Text
                              style={[
                                styles.typeLabel,
                                { color: exceeded ? colors.error : colors.primary },
                              ]}>
                              Đã dùng {percent}%
                            </Text>
                          </View>
                        </View>

                        <View
                          style={[
                            styles.includePill,
                            exceeded && { backgroundColor: colors.errorContainer },
                          ]}>
                          <Text
                            style={[
                              styles.includePillText,
                              exceeded && { color: colors.onErrorContainer },
                            ]}>
                            {exceeded ? 'Vượt mức' : 'Trong hạn mức'}
                          </Text>
                        </View>
                      </View>

                      <Text style={styles.amount} numberOfLines={1} adjustsFontSizeToFit>
                        {formatVnd(item.limit)}
                      </Text>

                      <View style={bStyles.track}>
                        <View
                          style={[
                            bStyles.fill,
                            {
                              width: `${Math.max(0, Math.min(percent, 100))}%`,
                              backgroundColor: BAR_COLORS[barTone],
                            },
                          ]}
                        />
                      </View>

                      <View style={styles.footer}>
                        <Text style={styles.footerText}>
                          Đã chi: {groupDigits(item.spent)} ₫
                        </Text>
                        <Text
                          style={[
                            styles.statusText,
                            exceeded && { color: colors.error },
                          ]}>
                          {diff >= 0
                            ? `Còn ${groupDigits(diff)} ₫`
                            : `Vượt ${groupDigits(Math.abs(diff))} ₫`}
                        </Text>
                      </View>
                    </Card>
                  </Pressable>
                );
              })}
            </View>
          )}

          {/* Nút thêm ngân sách (giống + Thêm ví) */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Thêm ngân sách"
            onPress={openCreate}
            style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}>
            <Plus size={20} color={colors.onSecondaryContainer} strokeWidth={1.75} />
            <Text style={styles.addButtonText}>Thêm ngân sách</Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* Bottom sheet thêm / sửa ngân sách */}
      <Modal
        visible={sheetOpen}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setSheetOpen(false)}>
        <View style={sheet.modalRoot}>
          <Pressable onPress={() => setSheetOpen(false)} style={sheet.modalBackdrop} />
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView
              bounces={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={[
                sheet.sheet,
                { paddingBottom: Math.max(insets.bottom, 20) },
              ]}>
              <View style={sheet.sheetHeader}>
                <Text style={sheet.sheetTitle}>
                  {editingBudget ? 'Chỉnh sửa ngân sách' : 'Thêm ngân sách mới'}
                </Text>
                <Text style={sheet.sheetHint}>
                  Nhập tên danh mục bạn muốn hoặc chọn nhanh từ danh sách bên dưới cho tháng{' '}
                  {month}/{year}.
                </Text>
              </View>

              <Text style={sheet.sheetLabel}>Tên danh mục</Text>
              <TextInput
                value={categoryNameInput}
                onChangeText={setCategoryNameInput}
                placeholder="VD: Ăn uống, Cà phê, Thú cưng..."
                placeholderTextColor={colors.faint}
                style={sheet.input}
              />

              {expenseCategories.length > 0 ? (
                <>
                  <Text style={sheet.sheetLabel}>Chọn nhanh danh mục có sẵn</Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={sheet.chipScroll}>
                    {expenseCategories.map((category) => {
                      const active =
                        category.name.trim().toLowerCase() ===
                        categoryNameInput.trim().toLowerCase();
                      return (
                        <Pressable
                          key={category.id}
                          onPress={() => setCategoryNameInput(category.name)}
                          style={[sheet.chip, active && sheet.chipActive]}>
                          <Text style={[sheet.chipText, active && sheet.chipTextActive]}>
                            {category.name}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </>
              ) : null}

              <Text style={sheet.sheetLabel}>Hạn mức (₫)</Text>
              <TextInput
                value={amountDigits}
                onChangeText={(text) => setAmountDigits(text.replace(/[^0-9]/g, ''))}
                placeholder="3.000.000"
                placeholderTextColor={colors.faint}
                keyboardType="number-pad"
                style={sheet.amountInput}
              />

              <View style={sheet.actions}>
                {editingBudget ? (
                  <Pressable
                    disabled={busy}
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
                  disabled={busy}
                  onPress={() => void handleSave()}
                  style={({ pressed }) => [
                    sheet.saveBtn,
                    busy && sheet.saveBtnDisabled,
                    pressed && sheet.pressed,
                  ]}>
                  <Text style={sheet.saveText}>
                    {busy
                      ? 'Đang lưu...'
                      : editingBudget
                        ? 'Lưu thay đổi'
                        : 'Lưu ngân sách'}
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
