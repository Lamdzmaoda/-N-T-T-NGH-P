import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import {
  ArrowLeft,
  Bell,
  Car,
  Home,
  Laptop,
  PiggyBank,
  Plane,
  Shield,
  Target,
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

import { Card } from '@/components/ui/card';
import { IconChip } from '@/components/ui/icon-chip';
import { formatVnd, groupDigits } from '@/lib/format';
import { useAnalyticsStore } from '@/stores/useAnalyticsStore';
import { useCategoryStore } from '@/stores/useCategoryStore';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { useSavingGoalStore } from '@/stores/useSavingGoalStore';
import { useWalletStore } from '@/stores/useWalletStore';
import { savingsStyles as styles } from '@/styles/savings.styles';
import { sheetStyles as sheet } from '@/styles/sheet.styles';
import { colors, toneMap, type Tone } from '@/theme/tokens';
import type { SavingGoalResponse } from '@/types/saving';

const BAR_COLORS: Record<Tone, string> = {
  primary: colors.primary,
  success: colors.success,
  danger: colors.error,
  warning: colors.tertiary,
  purple: colors.secondary,
};

type GoalPreset = {
  key: string;
  label: string;
  icon: LucideIcon;
  tone: Tone;
  barTone: Tone;
  color: string;
};

const GOAL_PRESETS: GoalPreset[] = [
  { key: 'shield', label: 'Dự phòng', icon: Shield, tone: 'purple', barTone: 'primary', color: '#420093' },
  { key: 'plane', label: 'Du lịch', icon: Plane, tone: 'success', barTone: 'success', color: '#059669' },
  { key: 'laptop', label: 'Công nghệ', icon: Laptop, tone: 'warning', barTone: 'warning', color: '#D97706' },
  { key: 'home', label: 'Nhà cửa', icon: Home, tone: 'primary', barTone: 'primary', color: '#2563EB' },
  { key: 'car', label: 'Xe cộ', icon: Car, tone: 'danger', barTone: 'danger', color: '#DC2626' },
  { key: 'piggy', label: 'Khác', icon: PiggyBank, tone: 'purple', barTone: 'purple', color: '#7C3AED' },
];

type GoalActionMode = 'deposit' | 'withdraw' | 'fulfill';

function visualForGoal(goal: SavingGoalResponse, index: number): GoalPreset {
  if (goal.icon) {
    const byIcon = GOAL_PRESETS.find((p) => p.key === goal.icon);
    if (byIcon) return byIcon;
  }
  const name = goal.name.toLowerCase();
  if (name.includes('dự phòng') || name.includes('bảo hiểm')) return GOAL_PRESETS[0];
  if (name.includes('du lịch') || name.includes('vé') || name.includes('bay')) return GOAL_PRESETS[1];
  if (name.includes('macbook') || name.includes('laptop') || name.includes('máy')) return GOAL_PRESETS[2];
  if (name.includes('nhà') || name.includes('đất')) return GOAL_PRESETS[3];
  if (name.includes('xe') || name.includes('ô tô')) return GOAL_PRESETS[4];
  return GOAL_PRESETS[index % GOAL_PRESETS.length];
}

function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00`);
  return !Number.isNaN(parsed.getTime());
}

export default function SavingsScreen() {
  const insets = useSafeAreaInsets();
  const unreadCount = useNotificationStore((s) => s.unreadCount);
  const fetchNotifications = useNotificationStore((s) => s.fetchNotifications);
  const summary = useAnalyticsStore((s) => s.summary);
  const fetchDashboardSummary = useAnalyticsStore((s) => s.fetchDashboardSummary);

  const goals = useSavingGoalStore((s) => s.goals);
  const loading = useSavingGoalStore((s) => s.loading);
  const submitting = useSavingGoalStore((s) => s.submitting);
  const fetchGoals = useSavingGoalStore((s) => s.fetchGoals);
  const createGoal = useSavingGoalStore((s) => s.createGoal);
  const updateGoal = useSavingGoalStore((s) => s.updateGoal);
  const depositMoney = useSavingGoalStore((s) => s.depositMoney);
  const withdrawMoney = useSavingGoalStore((s) => s.withdrawMoney);
  const fulfillGoal = useSavingGoalStore((s) => s.fulfillGoal);
  const deleteGoal = useSavingGoalStore((s) => s.deleteGoal);

  const wallets = useWalletStore((s) => s.wallets);
  const fetchMyWallets = useWalletStore((s) => s.fetchMyWallets);
  const categories = useCategoryStore((s) => s.categories);
  const fetchAllCategories = useCategoryStore((s) => s.fetchAllCategories);

  // Modal tạo / chỉnh sửa mục tiêu
  const [formOpen, setFormOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingGoalResponse | null>(null);
  const [goalName, setGoalName] = useState('');
  const [targetDigits, setTargetDigits] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [iconKey, setIconKey] = useState('shield');
  const [initialDigits, setInitialDigits] = useState('');
  const [sourceWalletId, setSourceWalletId] = useState('');

  // Modal nạp / rút / mua sắm / xóa mục tiêu
  const [activeGoal, setActiveGoal] = useState<SavingGoalResponse | null>(null);
  const [goalAction, setGoalAction] = useState<GoalActionMode>('deposit');
  const [transferDigits, setTransferDigits] = useState('');
  const [transferWalletId, setTransferWalletId] = useState('');
  const [fulfillCategoryId, setFulfillCategoryId] = useState('');
  const [transferNote, setTransferNote] = useState('');

  useEffect(() => {
    const now = new Date();
    void fetchGoals();
    void fetchMyWallets();
    void fetchAllCategories();
    void fetchDashboardSummary(now.getMonth() + 1, now.getFullYear());
    void fetchNotifications();
  }, [fetchGoals, fetchMyWallets, fetchAllCategories, fetchDashboardSummary, fetchNotifications]);

  const spendingWallets = useMemo(
    () => wallets.filter((w) => w.isActive && w.type !== 'SAVING'),
    [wallets],
  );
  const availableWallets = spendingWallets.length > 0 ? spendingWallets : wallets;

  const expenseCategories = useMemo(
    () => categories.filter((c) => c.isActive && c.type === 'EXPENSE'),
    [categories],
  );

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/profile');
  };

  const total = goals.reduce((sum, goal) => sum + (goal.currentAmount ?? 0), 0);
  const addedThisMonth = Math.max(0, summary?.totalSavings ?? 0);

  const openCreateSheet = () => {
    setEditingGoal(null);
    setGoalName('');
    setTargetDigits('');
    setTargetDate('');
    setIconKey('shield');
    setInitialDigits('');
    setSourceWalletId(availableWallets[0]?.id ?? '');
    setFormOpen(true);
  };

  const openEditSheet = (goal: SavingGoalResponse) => {
    setActiveGoal(null);
    setEditingGoal(goal);
    setGoalName(goal.name);
    setTargetDigits(String(Math.round(goal.targetAmount)));
    setTargetDate(goal.targetDate ?? '');
    setIconKey(goal.icon && GOAL_PRESETS.some((p) => p.key === goal.icon) ? goal.icon : 'shield');
    setInitialDigits('');
    setFormOpen(true);
  };

  const openGoalSheet = (goal: SavingGoalResponse, mode: GoalActionMode = 'deposit') => {
    const candidates = availableWallets.filter((w) => w.id !== goal.walletId);
    setActiveGoal(goal);
    setGoalAction(mode);
    setTransferDigits('');
    setTransferNote('');
    setTransferWalletId(candidates[0]?.id ?? '');
    setFulfillCategoryId(expenseCategories[0]?.id ?? '');
  };

  const handleSaveGoal = async () => {
    const targetAmount = Number(targetDigits);
    const trimmedDate = targetDate.trim();
    if (!goalName.trim()) {
      Alert.alert('Thiếu tên mục tiêu', 'Vui lòng nhập tên mục tiêu tiết kiệm.');
      return;
    }
    if (!Number.isFinite(targetAmount) || targetAmount < 1000) {
      Alert.alert('Số tiền chưa hợp lệ', 'Số tiền mục tiêu tối thiểu là 1.000 ₫.');
      return;
    }
    if (trimmedDate && !isValidIsoDate(trimmedDate)) {
      Alert.alert('Ngày chưa đúng định dạng', 'Vui lòng nhập ngày hạn định dạng YYYY-MM-DD (VD: 2026-12-31).');
      return;
    }

    const preset = GOAL_PRESETS.find((p) => p.key === iconKey) ?? GOAL_PRESETS[0];

    if (editingGoal) {
      const ok = await updateGoal(editingGoal.id, {
        name: goalName.trim(),
        targetAmount,
        targetDate: trimmedDate || undefined,
        icon: preset.key,
        color: preset.color,
      });
      if (ok) setFormOpen(false);
      return;
    }

    const initialAmount = Number(initialDigits || '0');
    if (initialAmount > 0 && !sourceWalletId) {
      Alert.alert('Chưa chọn ví nguồn', 'Vui lòng chọn ví để trích số tiền nạp ban đầu.');
      return;
    }

    const ok = await createGoal({
      name: goalName.trim(),
      targetAmount,
      targetDate: trimmedDate || undefined,
      icon: preset.key,
      color: preset.color,
      ...(initialAmount > 0 && sourceWalletId
        ? { sourceWalletId, initialAmount }
        : {}),
    });
    if (ok) setFormOpen(false);
  };

  const handleActionSubmit = async () => {
    if (!activeGoal) return;

    if (goalAction === 'fulfill') {
      if (activeGoal.currentAmount <= 0) {
        Alert.alert('Số dư bằng 0', 'Mục tiêu cần có số dư để hiện thực hóa chi tiêu.');
        return;
      }
      if (!fulfillCategoryId) {
        Alert.alert('Chưa chọn danh mục', 'Vui lòng chọn danh mục chi tiêu cho khoản mua sắm này.');
        return;
      }
      const ok = await fulfillGoal(activeGoal.id, {
        categoryId: fulfillCategoryId,
        note: transferNote.trim() || undefined,
      });
      if (ok) setActiveGoal(null);
      return;
    }

    const amount = Number(transferDigits);
    if (!transferWalletId) {
      Alert.alert('Chưa chọn ví', 'Vui lòng chọn ví giao dịch.');
      return;
    }
    if (!Number.isFinite(amount) || amount < 1000) {
      Alert.alert('Số tiền chưa hợp lệ', 'Số tiền tối thiểu là 1.000 ₫.');
      return;
    }

    const payload = {
      walletId: transferWalletId,
      amount,
      note: transferNote.trim() || undefined,
    };

    const ok =
      goalAction === 'deposit'
        ? await depositMoney(activeGoal.id, payload)
        : await withdrawMoney(activeGoal.id, payload);
    if (ok) setActiveGoal(null);
  };

  const handleDeleteGoal = () => {
    if (!activeGoal) return;
    const hasBalance = activeGoal.currentAmount > 0;
    if (hasBalance && !transferWalletId) {
      Alert.alert(
        'Cần chọn ví hoàn tiền',
        'Mục tiêu vẫn còn số dư. Vui lòng chọn ví để hoàn trả tiền trước khi xóa.',
      );
      return;
    }

    Alert.alert(
      'Xóa mục tiêu tiết kiệm',
      hasBalance
        ? `Xóa "${activeGoal.name}" và hoàn ${formatVnd(activeGoal.currentAmount)} về ví đã chọn?`
        : `Bạn có chắc muốn xóa "${activeGoal.name}"?`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: async () => {
            const ok = await deleteGoal(
              activeGoal.id,
              hasBalance ? transferWalletId : undefined,
            );
            if (ok) setActiveGoal(null);
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Quay lại"
            onPress={goBack}
            style={({ pressed }) => [styles.headerBtn, pressed && styles.pressed]}>
            <ArrowLeft size={20} color={colors.onSurface} strokeWidth={1.75} />
          </Pressable>
          <Text style={styles.headerTitle}>Tiết kiệm</Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Thông báo"
          onPress={() => router.push('/notifications')}
          style={({ pressed }) => [styles.headerBtn, pressed && styles.pressed]}>
          <Bell size={22} color={colors.onSurface} strokeWidth={1.75} />
          {unreadCount > 0 ? <View style={styles.headerDot} /> : null}
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            tintColor={colors.primary}
            refreshing={loading}
            onRefresh={() => {
              const now = new Date();
              void fetchGoals();
              void fetchMyWallets();
              void fetchAllCategories();
              void fetchDashboardSummary(now.getMonth() + 1, now.getFullYear());
            }}
          />
        }>
        {/* Card tổng tiết kiệm */}
        <LinearGradient
          colors={[colors.primary, colors.primaryContainer]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.summary}>
          <View style={styles.summaryTop}>
            <Text style={styles.summaryLabel}>Tổng tiết kiệm</Text>
            <View style={styles.summaryBadge}>
              <Text style={styles.summaryBadgeText} numberOfLines={1}>
                +{groupDigits(addedThisMonth)} ₫ tháng này
              </Text>
            </View>
          </View>
          <Text style={styles.summaryValue} numberOfLines={1} adjustsFontSizeToFit>
            {groupDigits(total)} ₫
          </Text>
        </LinearGradient>

        {/* Danh sách mục tiêu tiết kiệm */}
        {goals.length === 0 ? (
          <Card style={{ alignItems: 'center', gap: 10, paddingVertical: 28 }}>
            <IconChip icon={Target} tone="purple" size={44} />
            <Text style={styles.name}>Chưa có mục tiêu tiết kiệm nào</Text>
            <Text style={[styles.footerText, { textAlign: 'center' }]}>
              Tạo mục tiêu đầu tiên để tích lũy từ các ví chi tiêu của bạn.
            </Text>
          </Card>
        ) : (
          <View style={styles.list}>
            {goals.map((goal, index) => {
              const visual = visualForGoal(goal, index);
              const percentTone = toneMap[visual.tone];
              const percent = Math.round(goal.progressPercentage ?? 0);
              const remaining = Math.max(
                goal.remainingAmount ?? goal.targetAmount - goal.currentAmount,
                0,
              );
              const statusNote =
                goal.status === 'FULFILLED'
                  ? 'Đã hiện thực hóa'
                  : remaining === 0
                    ? 'Đã hoàn thành mục tiêu'
                    : `Còn thiếu: ${groupDigits(remaining)} ₫${
                        typeof goal.daysRemaining === 'number' && goal.daysRemaining >= 0
                          ? ` · ${goal.daysRemaining} ngày`
                          : ''
                      }`;

              return (
                <Pressable
                  key={goal.id}
                  onPress={() => openGoalSheet(goal, 'deposit')}
                  style={({ pressed }) => pressed && styles.pressed}>
                  <Card style={styles.card}>
                    <View style={styles.cardTop}>
                      <View style={styles.identity}>
                        <IconChip
                          icon={visual.icon}
                          tone={visual.tone}
                          style={styles.iconRound}
                        />
                        <View style={styles.identityText}>
                          <Text style={styles.name} numberOfLines={1}>
                            {goal.name}
                          </Text>
                          <Text style={styles.meta} numberOfLines={1}>
                            {groupDigits(goal.currentAmount)} / {groupDigits(goal.targetAmount)} ₫
                          </Text>
                        </View>
                      </View>
                      <View
                        style={[styles.percentBadge, { backgroundColor: percentTone.bg }]}>
                        <Text style={[styles.percentBadgeText, { color: percentTone.fg }]}>
                          {percent}%
                        </Text>
                      </View>
                    </View>

                    <View style={styles.track}>
                      <View
                        style={[
                          styles.fill,
                          {
                            width: `${Math.max(0, Math.min(percent, 100))}%`,
                            backgroundColor: BAR_COLORS[visual.barTone],
                          },
                        ]}
                      />
                    </View>

                    <View style={styles.footer}>
                      <Text style={styles.footerText} numberOfLines={1}>
                        {statusNote}
                      </Text>
                      <Pressable
                        hitSlop={8}
                        onPress={() => openGoalSheet(goal, 'deposit')}>
                        <Text style={styles.footerAction}>+ Nạp thêm</Text>
                      </Pressable>
                    </View>
                  </Card>
                </Pressable>
              );
            })}
          </View>
        )}

        <Pressable
          onPress={openCreateSheet}
          style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}>
          <Text style={styles.addButtonText}>+ Thêm mục tiêu tiết kiệm</Text>
        </Pressable>
      </ScrollView>

      {/* Bottom sheet tạo / chỉnh sửa mục tiêu tiết kiệm */}
      <Modal
        visible={formOpen}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setFormOpen(false)}>
        <View style={sheet.modalRoot}>
          <Pressable onPress={() => setFormOpen(false)} style={sheet.modalBackdrop} />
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
                  {editingGoal ? 'Chỉnh sửa mục tiêu' : 'Thêm mục tiêu tiết kiệm'}
                </Text>
                <Text style={sheet.sheetHint}>
                  {editingGoal
                    ? 'Cập nhật tên, hạn mức, ngày đích và biểu tượng mục tiêu.'
                    : 'Hệ thống sẽ tạo ví tiết kiệm riêng liên kết với mục tiêu này.'}
                </Text>
              </View>

              <Text style={sheet.sheetLabel}>Tên mục tiêu</Text>
              <TextInput
                value={goalName}
                onChangeText={setGoalName}
                placeholder="VD: Quỹ dự phòng, Du lịch Nhật Bản"
                placeholderTextColor={colors.faint}
                style={sheet.input}
              />

              <Text style={sheet.sheetLabel}>Biểu tượng</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={sheet.chipScroll}>
                {GOAL_PRESETS.map((preset) => {
                  const active = iconKey === preset.key;
                  return (
                    <Pressable
                      key={preset.key}
                      onPress={() => setIconKey(preset.key)}
                      style={[sheet.chip, active && sheet.chipActive]}>
                      <Text style={[sheet.chipText, active && sheet.chipTextActive]}>
                        {preset.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <Text style={sheet.sheetLabel}>Số tiền mục tiêu (₫)</Text>
              <TextInput
                value={targetDigits}
                onChangeText={(text) => setTargetDigits(text.replace(/[^0-9]/g, ''))}
                placeholder="20.000.000"
                placeholderTextColor={colors.faint}
                keyboardType="number-pad"
                style={sheet.amountInput}
              />

              <Text style={sheet.sheetLabel}>Ngày hạn định (tùy chọn)</Text>
              <TextInput
                value={targetDate}
                onChangeText={setTargetDate}
                placeholder="YYYY-MM-DD (VD: 2026-12-31)"
                placeholderTextColor={colors.faint}
                style={sheet.input}
              />

              {!editingGoal ? (
                <>
                  <Text style={sheet.sheetLabel}>Nạp ban đầu (tùy chọn)</Text>
                  <TextInput
                    value={initialDigits}
                    onChangeText={(text) => setInitialDigits(text.replace(/[^0-9]/g, ''))}
                    placeholder="0"
                    placeholderTextColor={colors.faint}
                    keyboardType="number-pad"
                    style={sheet.amountInput}
                  />

                  {Number(initialDigits || '0') > 0 && availableWallets.length > 0 ? (
                    <>
                      <Text style={sheet.sheetLabel}>Trích từ ví</Text>
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={sheet.chipScroll}>
                        {availableWallets.map((w) => {
                          const active = w.id === sourceWalletId;
                          return (
                            <Pressable
                              key={w.id}
                              onPress={() => setSourceWalletId(w.id)}
                              style={[sheet.chip, active && sheet.chipActive]}>
                              <Text style={[sheet.chipText, active && sheet.chipTextActive]}>
                                {w.name} ({groupDigits(w.balance)} ₫)
                              </Text>
                            </Pressable>
                          );
                        })}
                      </ScrollView>
                    </>
                  ) : null}
                </>
              ) : null}

              <View style={sheet.actions}>
                <Pressable
                  onPress={() => setFormOpen(false)}
                  style={({ pressed }) => [sheet.cancelBtn, pressed && sheet.pressed]}>
                  <Text style={sheet.cancelText}>Hủy</Text>
                </Pressable>
                <Pressable
                  disabled={submitting}
                  onPress={() => void handleSaveGoal()}
                  style={({ pressed }) => [
                    sheet.saveBtn,
                    submitting && sheet.saveBtnDisabled,
                    pressed && sheet.pressed,
                  ]}>
                  <Text style={sheet.saveText}>
                    {submitting
                      ? 'Đang lưu...'
                      : editingGoal
                        ? 'Lưu thay đổi'
                        : 'Tạo mục tiêu'}
                  </Text>
                </Pressable>
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* Bottom sheet nạp / rút / mua sắm / sửa / xóa mục tiêu */}
      <Modal
        visible={!!activeGoal}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setActiveGoal(null)}>
        <View style={sheet.modalRoot}>
          <Pressable onPress={() => setActiveGoal(null)} style={sheet.modalBackdrop} />
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView
              bounces={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={[
                sheet.sheet,
                { paddingBottom: Math.max(insets.bottom, 20) },
              ]}>
              <View style={sheet.switchRow}>
                <View style={[sheet.sheetHeader, { flex: 1 }]}>
                  <Text style={sheet.sheetTitle} numberOfLines={1}>
                    {activeGoal?.name}
                  </Text>
                  <Text style={sheet.sheetHint}>
                    Hiện có: {groupDigits(activeGoal?.currentAmount ?? 0)} /{' '}
                    {groupDigits(activeGoal?.targetAmount ?? 0)} ₫
                  </Text>
                </View>
                {activeGoal ? (
                  <Pressable
                    onPress={() => openEditSheet(activeGoal)}
                    style={({ pressed }) => [sheet.cancelBtn, pressed && sheet.pressed]}>
                    <Text style={sheet.cancelText}>Sửa</Text>
                  </Pressable>
                ) : null}
              </View>

              <View style={sheet.segmentRow}>
                <Pressable
                  onPress={() => setGoalAction('deposit')}
                  style={[
                    sheet.segmentBtn,
                    goalAction === 'deposit' && sheet.segmentBtnActive,
                  ]}>
                  <Text
                    style={[
                      sheet.segmentText,
                      goalAction === 'deposit' && sheet.segmentTextActive,
                    ]}>
                    Nạp thêm
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setGoalAction('withdraw')}
                  style={[
                    sheet.segmentBtn,
                    goalAction === 'withdraw' && sheet.segmentBtnActive,
                  ]}>
                  <Text
                    style={[
                      sheet.segmentText,
                      goalAction === 'withdraw' && sheet.segmentTextActive,
                    ]}>
                    Rút tiền
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setGoalAction('fulfill')}
                  style={[
                    sheet.segmentBtn,
                    goalAction === 'fulfill' && sheet.segmentBtnActive,
                  ]}>
                  <Text
                    style={[
                      sheet.segmentText,
                      goalAction === 'fulfill' && sheet.segmentTextActive,
                    ]}>
                    Mua sắm
                  </Text>
                </Pressable>
              </View>

              {goalAction === 'fulfill' ? (
                <>
                  <Text style={sheet.sheetHint}>
                    Dùng toàn bộ {groupDigits(activeGoal?.currentAmount ?? 0)} ₫ trong mục tiêu để ghi nhận 1 khoản chi tiêu thật.
                  </Text>
                  <Text style={sheet.sheetLabel}>Danh mục chi tiêu</Text>
                  {expenseCategories.length === 0 ? (
                    <Text style={sheet.sheetHint}>Chưa có danh mục chi tiêu nào.</Text>
                  ) : (
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={sheet.chipScroll}>
                      {expenseCategories.map((cat) => {
                        const active = cat.id === fulfillCategoryId;
                        return (
                          <Pressable
                            key={cat.id}
                            onPress={() => setFulfillCategoryId(cat.id)}
                            style={[sheet.chip, active && sheet.chipActive]}>
                            <Text style={[sheet.chipText, active && sheet.chipTextActive]}>
                              {cat.name}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </ScrollView>
                  )}
                </>
              ) : (
                <>
                  <Text style={sheet.sheetLabel}>
                    {goalAction === 'deposit' ? 'Ví nguồn' : 'Ví nhận tiền'}
                  </Text>
                  {availableWallets.filter((w) => w.id !== activeGoal?.walletId).length === 0 ? (
                    <Text style={sheet.sheetHint}>
                      Bạn cần có ít nhất 1 ví chi tiêu để thực hiện giao dịch.
                    </Text>
                  ) : (
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={sheet.chipScroll}>
                      {availableWallets
                        .filter((w) => w.id !== activeGoal?.walletId)
                        .map((w) => {
                          const active = w.id === transferWalletId;
                          return (
                            <Pressable
                              key={w.id}
                              onPress={() => setTransferWalletId(w.id)}
                              style={[sheet.chip, active && sheet.chipActive]}>
                              <Text style={[sheet.chipText, active && sheet.chipTextActive]}>
                                {w.name} ({groupDigits(w.balance)} ₫)
                              </Text>
                            </Pressable>
                          );
                        })}
                    </ScrollView>
                  )}

                  <Text style={sheet.sheetLabel}>Số tiền (₫)</Text>
                  <TextInput
                    value={transferDigits}
                    onChangeText={(text) => setTransferDigits(text.replace(/[^0-9]/g, ''))}
                    placeholder="500.000"
                    placeholderTextColor={colors.faint}
                    keyboardType="number-pad"
                    style={sheet.amountInput}
                  />
                </>
              )}

              <Text style={sheet.sheetLabel}>Ghi chú (tùy chọn)</Text>
              <TextInput
                value={transferNote}
                onChangeText={setTransferNote}
                placeholder={
                  goalAction === 'fulfill'
                    ? 'VD: Mua MacBook Pro, đặt vé máy bay'
                    : 'VD: Trích lương tháng này'
                }
                placeholderTextColor={colors.faint}
                style={sheet.input}
              />

              <View style={sheet.actions}>
                <Pressable
                  disabled={submitting}
                  onPress={handleDeleteGoal}
                  style={({ pressed }) => [sheet.dangerBtn, pressed && sheet.pressed]}>
                  <Text style={sheet.dangerText}>Xóa</Text>
                </Pressable>
                <Pressable
                  onPress={() => setActiveGoal(null)}
                  style={({ pressed }) => [sheet.cancelBtn, pressed && sheet.pressed]}>
                  <Text style={sheet.cancelText}>Đóng</Text>
                </Pressable>
                <Pressable
                  disabled={submitting}
                  onPress={() => void handleActionSubmit()}
                  style={({ pressed }) => [
                    sheet.saveBtn,
                    submitting && sheet.saveBtnDisabled,
                    pressed && sheet.pressed,
                  ]}>
                  <Text style={sheet.saveText}>
                    {submitting
                      ? 'Đang xử lý...'
                      : goalAction === 'deposit'
                        ? 'Nạp tiền'
                        : goalAction === 'withdraw'
                          ? 'Rút tiền'
                          : 'Hoàn tất mua'}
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
