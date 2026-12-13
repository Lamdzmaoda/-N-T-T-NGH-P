// Màn hình Sổ nợ (Quản lý khoản vay & cho vay)
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  Bell,
  Pencil,
  Plus,
  QrCode,
  Search,
  Trash2,
  X,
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
  Switch,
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
import { useDebtStore } from '@/stores/useDebtStore';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { useWalletStore } from '@/stores/useWalletStore';
import { sheetStyles as sheet } from '@/styles/sheet.styles';
import { colors, radius, shadow, type } from '@/theme/tokens';
import type { Debt, DebtType, Receivable } from '@/types/debt';

type LedgerTab = 'payable' | 'receivable';
type StatusFilter = 'open' | 'paid';

const STATUS_LABEL: Record<string, string> = {
  ACTIVE: 'Đang mở',
  PAID: 'Đã tất toán',
  OVERDUE: 'Quá hạn',
};

export default function DebtsScreen() {
  const insets = useSafeAreaInsets();
  const unreadCount = useNotificationStore((s) => s.unreadCount);

  const debts = useDebtStore((s) => s.debts);
  const receivables = useDebtStore((s) => s.receivables);
  const debtDetail = useDebtStore((s) => s.debtDetail);
  const receivableDetail = useDebtStore((s) => s.receivableDetail);
  const loading = useDebtStore((s) => s.loading);
  const submitting = useDebtStore((s) => s.submitting);

  const fetchAll = useDebtStore((s) => s.fetchAll);
  const loadDebtDetail = useDebtStore((s) => s.loadDebtDetail);
  const loadReceivableDetail = useDebtStore((s) => s.loadReceivableDetail);
  const createDebt = useDebtStore((s) => s.createDebt);
  const updateDebt = useDebtStore((s) => s.updateDebt);
  const repayDebt = useDebtStore((s) => s.repayDebt);
  const deleteDebt = useDebtStore((s) => s.deleteDebt);
  const createReceivable = useDebtStore((s) => s.createReceivable);
  const updateReceivable = useDebtStore((s) => s.updateReceivable);
  const collectReceivable = useDebtStore((s) => s.collectReceivable);
  const deleteReceivable = useDebtStore((s) => s.deleteReceivable);

  const wallets = useWalletStore((s) => s.wallets);
  const fetchMyWallets = useWalletStore((s) => s.fetchMyWallets);

  const [tab, setTab] = useState<LedgerTab>('payable');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('open');
  const [search, setSearch] = useState('');

  // Modal tạo / sửa Khoản phải trả (/debtLoan)
  const [debtFormOpen, setDebtFormOpen] = useState(false);
  const [editingDebt, setEditingDebt] = useState<Debt | null>(null);
  const [debtName, setDebtName] = useState('');
  const [lenderName, setLenderName] = useState('');
  const [debtType, setDebtType] = useState<DebtType>('TERM_LOAN');
  const [principalDigits, setPrincipalDigits] = useState('');
  const [interestRateText, setInterestRateText] = useState('0');
  const [disburseToWallet, setDisburseToWallet] = useState(false);
  const [disburseWalletId, setDisburseWalletId] = useState('');
  const [debtDueDate, setDebtDueDate] = useState('');
  const [debtBankName, setDebtBankName] = useState('');
  const [debtBankAccount, setDebtBankAccount] = useState('');
  const [debtNote, setDebtNote] = useState('');

  // Modal tạo / sửa Khoản phải thu (/debtReceivable)
  const [recFormOpen, setRecFormOpen] = useState(false);
  const [editingRec, setEditingRec] = useState<Receivable | null>(null);
  const [recName, setRecName] = useState('');
  const [borrowerName, setBorrowerName] = useState('');
  const [recDigits, setRecDigits] = useState('');
  const [recSourceWalletId, setRecSourceWalletId] = useState('');
  const [recDueDate, setRecDueDate] = useState('');
  const [recNote, setRecNote] = useState('');

  // Modal chi tiết & trả nợ / thu nợ
  const [activeDebtId, setActiveDebtId] = useState<string | null>(null);
  const [repayPrincipalDigits, setRepayPrincipalDigits] = useState('');
  const [repayInterestDigits, setRepayInterestDigits] = useState('');
  const [repayWalletId, setRepayWalletId] = useState('');
  const [repayNote, setRepayNote] = useState('');

  const [activeRecId, setActiveRecId] = useState<string | null>(null);
  const [collectDigits, setCollectDigits] = useState('');
  const [collectWalletId, setCollectWalletId] = useState('');
  const [collectNote, setCollectNote] = useState('');

  const [qrUrl, setQrUrl] = useState<string | null>(null);

  useEffect(() => {
    void fetchAll();
    void fetchMyWallets();
  }, [fetchAll, fetchMyWallets]);

  const spendingWallets = useMemo(
    () => wallets.filter((w) => w.isActive && w.type !== 'SAVING'),
    [wallets],
  );
  const availableWallets = spendingWallets.length > 0 ? spendingWallets : wallets;

  const totalPayable = useMemo(
    () =>
      debts
        .filter((d) => d.status !== 'PAID')
        .reduce((sum, d) => sum + (d.remainingAmount ?? 0), 0),
    [debts],
  );

  const totalReceivable = useMemo(
    () =>
      receivables
        .filter((r) => r.status !== 'PAID')
        .reduce((sum, r) => sum + (r.remainingAmount ?? 0), 0),
    [receivables],
  );

  const netPosition = totalReceivable - totalPayable;

  const keyword = search.trim().toLowerCase();

  const filteredDebts = useMemo(() => {
    return debts.filter((d) => {
      const matchStatus = statusFilter === 'paid' ? d.status === 'PAID' : d.status !== 'PAID';
      const matchSearch =
        !keyword ||
        d.name.toLowerCase().includes(keyword) ||
        d.lenderName.toLowerCase().includes(keyword);
      return matchStatus && matchSearch;
    });
  }, [debts, statusFilter, keyword]);

  const filteredReceivables = useMemo(() => {
    return receivables.filter((r) => {
      const matchStatus = statusFilter === 'paid' ? r.status === 'PAID' : r.status !== 'PAID';
      const matchSearch =
        !keyword ||
        r.name.toLowerCase().includes(keyword) ||
        r.borrowerName.toLowerCase().includes(keyword);
      return matchStatus && matchSearch;
    });
  }, [receivables, statusFilter, keyword]);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  // --- Mở form tạo/sửa ---
  const openCreateDebt = () => {
    setEditingDebt(null);
    setDebtName('');
    setLenderName('');
    setDebtType('TERM_LOAN');
    setPrincipalDigits('');
    setInterestRateText('0');
    setDisburseToWallet(false);
    setDisburseWalletId(availableWallets[0]?.id ?? '');
    setDebtDueDate('');
    setDebtBankName('');
    setDebtBankAccount('');
    setDebtNote('');
    setDebtFormOpen(true);
  };

  const openEditDebt = (d: Debt) => {
    setActiveDebtId(null);
    setEditingDebt(d);
    setDebtName(d.name);
    setLenderName(d.lenderName);
    setDebtType(d.type);
    setPrincipalDigits(String(Math.round(d.principalAmount)));
    setInterestRateText(String(d.interestRate ?? 0));
    setDebtDueDate(d.dueDate ?? '');
    setDebtBankName(d.bankName ?? '');
    setDebtBankAccount(d.bankAccount ?? '');
    setDebtNote(d.note ?? '');
    setDebtFormOpen(true);
  };

  const handleSaveDebt = async () => {
    const trimmedName = debtName.trim();
    const trimmedLender = lenderName.trim();
    const principal = Number(principalDigits || '0');
    const rate = Number(interestRateText.replace(',', '.') || '0');

    if (!trimmedName || !trimmedLender) {
      toast.error('Vui lòng nhập tên khoản vay và bên cho vay.');
      return;
    }
    if (!Number.isFinite(principal) || principal <= 0) {
      toast.error('Số tiền gốc phải lớn hơn 0.');
      return;
    }
    if (!Number.isFinite(rate) || rate < 0) {
      toast.error('Lãi suất không hợp lệ.');
      return;
    }

    if (editingDebt) {
      const ok = await updateDebt(editingDebt.id, {
        name: trimmedName,
        lenderName: trimmedLender,
        principalAmount: principal,
        interestRate: rate,
        dueDate: debtDueDate || undefined,
        bankName: debtBankName.trim() || undefined,
        bankAccount: debtBankAccount.trim() || undefined,
        note: debtNote.trim() || undefined,
      });
      if (ok) setDebtFormOpen(false);
    } else {
      const ok = await createDebt({
        name: trimmedName,
        lenderName: trimmedLender,
        type: debtType,
        principalAmount: principal,
        interestRate: rate,
        disburseToWallet: debtType === 'TERM_LOAN' ? disburseToWallet : undefined,
        disbursementWalletId:
          debtType === 'TERM_LOAN' && disburseToWallet && disburseWalletId
            ? disburseWalletId
            : undefined,
        dueDate: debtDueDate || undefined,
        bankName: debtBankName.trim() || undefined,
        bankAccount: debtBankAccount.trim() || undefined,
        note: debtNote.trim() || undefined,
      });
      if (ok) setDebtFormOpen(false);
    }
  };

  const openCreateReceivable = () => {
    setEditingRec(null);
    setRecName('');
    setBorrowerName('');
    setRecDigits('');
    setRecSourceWalletId(availableWallets[0]?.id ?? '');
    setRecDueDate('');
    setRecNote('');
    setRecFormOpen(true);
  };

  const openEditReceivable = (r: Receivable) => {
    setActiveRecId(null);
    setEditingRec(r);
    setRecName(r.name);
    setBorrowerName(r.borrowerName);
    setRecDigits(String(Math.round(r.principalAmount)));
    setRecDueDate(r.dueDate ?? '');
    setRecNote(r.note ?? '');
    setRecFormOpen(true);
  };

  const handleSaveReceivable = async () => {
    const trimmedName = recName.trim();
    const trimmedBorrower = borrowerName.trim();
    const amount = Number(recDigits || '0');

    if (!trimmedName || !trimmedBorrower) {
      toast.error('Vui lòng nhập tên khoản cho vay và người vay.');
      return;
    }

    if (editingRec) {
      const ok = await updateReceivable(editingRec.id, {
        name: trimmedName,
        borrowerName: trimmedBorrower,
        dueDate: recDueDate || undefined,
        note: recNote.trim() || undefined,
      });
      if (ok) setRecFormOpen(false);
    } else {
      if (!Number.isFinite(amount) || amount <= 0) {
        toast.error('Số tiền cho vay phải lớn hơn 0.');
        return;
      }
      if (!recSourceWalletId) {
        toast.error('Vui lòng chọn ví nguồn để trích tiền cho vay.');
        return;
      }
      const ok = await createReceivable({
        name: trimmedName,
        borrowerName: trimmedBorrower,
        principalAmount: amount,
        sourceWalletId: recSourceWalletId,
        dueDate: recDueDate || undefined,
        note: recNote.trim() || undefined,
      });
      if (ok) setRecFormOpen(false);
    }
  };

  // --- Mở chi tiết & trả nợ / thu nợ ---
  const openDebtDetailModal = (d: Debt) => {
    setActiveDebtId(d.id);
    setRepayPrincipalDigits(d.remainingAmount > 0 ? String(Math.round(d.remainingAmount)) : '');
    setRepayInterestDigits('');
    setRepayWalletId(availableWallets[0]?.id ?? '');
    setRepayNote('');
    void loadDebtDetail(d.id);
  };

  const handleRepaySubmit = async () => {
    if (!activeDebtId) return;
    const principalPaid = Number(repayPrincipalDigits || '0');
    const interestPaid = Number(repayInterestDigits || '0');
    if (principalPaid <= 0 && interestPaid <= 0) {
      toast.error('Nhập số tiền gốc hoặc lãi cần trả.');
      return;
    }
    if (!repayWalletId) {
      toast.error('Vui lòng chọn ví thanh toán.');
      return;
    }
    await repayDebt(activeDebtId, {
      principalPaid,
      interestPaid,
      paymentWalletId: repayWalletId,
      note: repayNote.trim() || undefined,
    });
  };

  const openReceivableDetailModal = (r: Receivable) => {
    setActiveRecId(r.id);
    setCollectDigits(r.remainingAmount > 0 ? String(Math.round(r.remainingAmount)) : '');
    setCollectWalletId(availableWallets[0]?.id ?? '');
    setCollectNote('');
    void loadReceivableDetail(r.id);
  };

  const handleCollectSubmit = async () => {
    if (!activeRecId) return;
    const amount = Number(collectDigits || '0');
    if (amount <= 0) {
      toast.error('Số tiền thu hồi phải lớn hơn 0.');
      return;
    }
    if (!collectWalletId) {
      toast.error('Vui lòng chọn ví nhận tiền.');
      return;
    }
    await collectReceivable(activeRecId, {
      amount,
      walletId: collectWalletId,
      note: collectNote.trim() || undefined,
    });
  };

  const currentDebt =
    debtDetail?.debtLoan.id === activeDebtId
      ? debtDetail.debtLoan
      : debts.find((d) => d.id === activeDebtId) ?? null;

  const currentRec =
    receivableDetail?.receivable.id === activeRecId
      ? receivableDetail.receivable
      : receivables.find((r) => r.id === activeRecId) ?? null;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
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
          <Text style={styles.headerTitle}>Sổ nợ</Text>
        </View>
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

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            tintColor={colors.primary}
            refreshing={loading}
            onRefresh={() => {
              void fetchAll();
              void fetchMyWallets();
            }}
          />
        }>
        {/* Hero Card */}
        <LinearGradient
          colors={[colors.primary, colors.primaryContainer]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}>
          <View style={styles.heroTop}>
            <Text style={styles.heroLabel}>Vị thế công nợ ròng</Text>
            <View style={styles.heroBadge}>
              <Text style={styles.heroBadgeText}>
                {debts.length + receivables.length} khoản
              </Text>
            </View>
          </View>
          <Text style={styles.heroValue} numberOfLines={1} adjustsFontSizeToFit>
            {netPosition >= 0 ? '+' : ''}
            {formatVnd(netPosition)}
          </Text>
          <View style={styles.heroStats}>
            <View style={styles.heroStatBox}>
              <View style={styles.heroStatHead}>
                <ArrowDownLeft size={15} color={colors.onPrimary} strokeWidth={2} />
                <Text style={styles.heroStatLabel}>Cần thu về</Text>
              </View>
              <Text style={styles.heroStatValue}>{formatVnd(totalReceivable)}</Text>
            </View>
            <View style={styles.heroStatBox}>
              <View style={styles.heroStatHead}>
                <ArrowUpRight size={15} color={colors.onPrimary} strokeWidth={2} />
                <Text style={styles.heroStatLabel}>Cần phải trả</Text>
              </View>
              <Text style={styles.heroStatValue}>{formatVnd(totalPayable)}</Text>
            </View>
          </View>
        </LinearGradient>

        {/* Chọn loại: Phải trả vs Phải thu */}
        <View style={sheet.segmentRow}>
          <Pressable
            onPress={() => setTab('payable')}
            style={[sheet.segmentBtn, tab === 'payable' && sheet.segmentBtnActive]}>
            <Text style={[sheet.segmentText, tab === 'payable' && sheet.segmentTextActive]}>
              Khoản phải trả ({debts.length})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setTab('receivable')}
            style={[sheet.segmentBtn, tab === 'receivable' && sheet.segmentBtnActive]}>
            <Text style={[sheet.segmentText, tab === 'receivable' && sheet.segmentTextActive]}>
              Khoản phải thu ({receivables.length})
            </Text>
          </Pressable>
        </View>

        {/* Tìm kiếm + Lọc trạng thái + Nút thêm */}
        <View style={styles.toolbarRow}>
          <View style={styles.searchBox}>
            <Search size={17} color={colors.muted} strokeWidth={1.8} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Tìm theo tên hoặc người vay/cho vay..."
              placeholderTextColor={colors.faint}
              style={styles.searchInput}
            />
          </View>
          <BouncingPressable
            onPress={tab === 'payable' ? openCreateDebt : openCreateReceivable}
            scaleTo={0.94}
            style={styles.addBtn}>
            <Plus size={18} color={colors.onPrimary} strokeWidth={2.2} />
            <Text style={styles.addBtnText}>Thêm</Text>
          </BouncingPressable>
        </View>

        <View style={styles.statusPills}>
          <Pressable
            onPress={() => setStatusFilter('open')}
            style={[styles.filterPill, statusFilter === 'open' && styles.filterPillActive]}>
            <Text
              style={[
                styles.filterPillText,
                statusFilter === 'open' && styles.filterPillTextActive,
              ]}>
              Đang theo dõi
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setStatusFilter('paid')}
            style={[styles.filterPill, statusFilter === 'paid' && styles.filterPillActive]}>
            <Text
              style={[
                styles.filterPillText,
                statusFilter === 'paid' && styles.filterPillTextActive,
              ]}>
              Đã tất toán
            </Text>
          </Pressable>
        </View>

        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={styles.mutedText}>Đang tải sổ nợ...</Text>
          </View>
        ) : null}

        {/* Danh sách Khoản phải trả (/debtLoan) */}
        {tab === 'payable' ? (
          filteredDebts.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>Chưa có khoản phải trả nào</Text>
              <Text style={styles.mutedText}>
                Bấm nút "+ Thêm" để theo dõi khoản vay ngân hàng, thẻ tín dụng hoặc vay bạn bè.
              </Text>
            </Card>
          ) : (
            filteredDebts.map((d) => {
              const isOverdue = d.status === 'OVERDUE';
              return (
                <BouncingPressable
                  key={d.id}
                  onPress={() => openDebtDetailModal(d)}
                  scaleTo={0.98}>
                  <Card style={styles.itemCard}>
                    <View style={styles.itemTop}>
                      <View style={styles.itemLeft}>
                        <Text style={styles.itemTitle}>{d.name}</Text>
                        <Text style={styles.itemSub}>
                          Bên cho vay: {d.lenderName} •{' '}
                          {d.type === 'CREDIT_LINE' ? 'Hạn mức tín dụng' : 'Vay trả góp'}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.statusTag,
                          isOverdue && { backgroundColor: colors.errorContainer },
                        ]}>
                        <Text
                          style={[
                            styles.statusTagText,
                            isOverdue && { color: colors.error },
                          ]}>
                          {STATUS_LABEL[d.status] ?? d.status}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.amountRow}>
                      <View>
                        <Text style={styles.amountLabel}>Còn nợ</Text>
                        <Text style={[styles.amountMain, { color: colors.error }]}>
                          {formatVnd(d.remainingAmount)}
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text style={styles.amountLabel}>Gốc / Hạn mức</Text>
                        <Text style={styles.amountSecondary}>
                          {formatVnd(d.principalAmount)} ({d.interestRate}%/năm)
                        </Text>
                      </View>
                    </View>
                    {d.dueDate ? (
                      <Text style={styles.dueText}>Hạn thanh toán: {d.dueDate}</Text>
                    ) : null}
                  </Card>
                </BouncingPressable>
              );
            })
          )
        ) : /* Danh sách Khoản phải thu (/debtReceivable) */ filteredReceivables.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Chưa có khoản cho vay / phải thu</Text>
            <Text style={styles.mutedText}>
              Bấm nút "+ Thêm" để ghi nhận khoản cho bạn bè, người thân vay từ ví của bạn.
            </Text>
          </Card>
        ) : (
          filteredReceivables.map((r) => {
            const isOverdue = r.status === 'OVERDUE' || r.overdue;
            return (
              <BouncingPressable
                key={r.id}
                onPress={() => openReceivableDetailModal(r)}
                scaleTo={0.98}>
                <Card style={styles.itemCard}>
                  <View style={styles.itemTop}>
                    <View style={styles.itemLeft}>
                      <Text style={styles.itemTitle}>{r.name}</Text>
                      <Text style={styles.itemSub}>Người vay: {r.borrowerName}</Text>
                    </View>
                    <View
                      style={[
                        styles.statusTag,
                        isOverdue && { backgroundColor: colors.errorContainer },
                      ]}>
                      <Text
                        style={[
                          styles.statusTagText,
                          isOverdue && { color: colors.error },
                        ]}>
                        {STATUS_LABEL[r.status] ?? r.status}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.amountRow}>
                    <View>
                      <Text style={styles.amountLabel}>Còn phải thu</Text>
                      <Text style={[styles.amountMain, { color: colors.success }]}>
                        {formatVnd(r.remainingAmount)}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={styles.amountLabel}>Tổng cho vay</Text>
                      <Text style={styles.amountSecondary}>{formatVnd(r.principalAmount)}</Text>
                    </View>
                  </View>
                  {r.dueDate ? <Text style={styles.dueText}>Hạn thu: {r.dueDate}</Text> : null}
                </Card>
              </BouncingPressable>
            );
          })
        )}
      </ScrollView>

      {/* MODAL 1: TẠO / SỬA KHOẢN PHẢI TRẢ (/debtLoan) */}
      <Modal
        visible={debtFormOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setDebtFormOpen(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={sheet.modalRoot}>
          <Pressable style={sheet.modalBackdrop} onPress={() => setDebtFormOpen(false)} />
          <ScrollView
            style={[sheet.sheetScroll, { maxHeight: '88%' }]}
            contentContainerStyle={[
              sheet.sheet,
              { paddingBottom: Math.max(insets.bottom, 22) },
            ]}
            keyboardShouldPersistTaps="handled">
            <View style={sheet.sheetHeader}>
              <Text style={sheet.sheetTitle}>
                {editingDebt ? 'Sửa khoản phải trả' : 'Thêm khoản phải trả'}
              </Text>
              <Text style={sheet.sheetHint}>
                Theo dõi khoản vay cá nhân, vay ngân hàng hoặc hạn mức tín dụng.
              </Text>
            </View>

            <Text style={sheet.sheetLabel}>Tên khoản vay</Text>
            <TextInput
              value={debtName}
              onChangeText={setDebtName}
              placeholder="VD: Vay mua xe, Thẻ tín dụng VPBank..."
              placeholderTextColor={colors.faint}
              style={sheet.input}
            />

            <Text style={sheet.sheetLabel}>Bên cho vay</Text>
            <TextInput
              value={lenderName}
              onChangeText={setLenderName}
              placeholder="VD: Vietcombank, Anh Minh..."
              placeholderTextColor={colors.faint}
              style={sheet.input}
            />

            {!editingDebt ? (
              <>
                <Text style={sheet.sheetLabel}>Loại khoản vay</Text>
                <View style={sheet.segmentRow}>
                  <Pressable
                    onPress={() => setDebtType('TERM_LOAN')}
                    style={[
                      sheet.segmentBtn,
                      debtType === 'TERM_LOAN' && sheet.segmentBtnActive,
                    ]}>
                    <Text
                      style={[
                        sheet.segmentText,
                        debtType === 'TERM_LOAN' && sheet.segmentTextActive,
                      ]}>
                      Vay trả góp
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setDebtType('CREDIT_LINE')}
                    style={[
                      sheet.segmentBtn,
                      debtType === 'CREDIT_LINE' && sheet.segmentBtnActive,
                    ]}>
                    <Text
                      style={[
                        sheet.segmentText,
                        debtType === 'CREDIT_LINE' && sheet.segmentTextActive,
                      ]}>
                      Hạn mức tín dụng
                    </Text>
                  </Pressable>
                </View>
              </>
            ) : null}

            <Text style={sheet.sheetLabel}>
              {debtType === 'CREDIT_LINE' ? 'Hạn mức tín dụng (₫)' : 'Số tiền vay gốc (₫)'}
            </Text>
            <MoneyInput value={principalDigits} onChangeDigits={setPrincipalDigits} />

            <Text style={sheet.sheetLabel}>Lãi suất (%/năm)</Text>
            <TextInput
              value={interestRateText}
              onChangeText={setInterestRateText}
              placeholder="0"
              placeholderTextColor={colors.faint}
              keyboardType="decimal-pad"
              style={sheet.input}
            />

            {!editingDebt && debtType === 'TERM_LOAN' ? (
              <>
                <View style={sheet.switchRow}>
                  <Text style={sheet.switchLabel}>Giải ngân cộng tiền vào ví hiện có</Text>
                  <Switch
                    value={disburseToWallet}
                    onValueChange={setDisburseToWallet}
                    trackColor={{ false: colors.outlineVariant, true: colors.primary }}
                  />
                </View>
                {disburseToWallet && availableWallets.length > 0 ? (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={sheet.chipScroll}>
                    {availableWallets.map((w) => {
                      const active = w.id === disburseWalletId;
                      return (
                        <Pressable
                          key={w.id}
                          onPress={() => setDisburseWalletId(w.id)}
                          style={[sheet.chip, active && sheet.chipActive]}>
                          <Text style={[sheet.chipText, active && sheet.chipTextActive]}>
                            {w.name} ({groupDigits(w.balance)} ₫)
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                ) : null}
              </>
            ) : null}

            <Text style={sheet.sheetLabel}>Ngày đến hạn (tùy chọn)</Text>
            <DatePickerField value={debtDueDate} onChange={setDebtDueDate} format="iso" />

            <Text style={sheet.sheetLabel}>Ngân hàng nhận trả (tạo VietQR, tùy chọn)</Text>
            <TextInput
              value={debtBankName}
              onChangeText={setDebtBankName}
              placeholder="VD: MB, VCB, TCB..."
              placeholderTextColor={colors.faint}
              autoCapitalize="characters"
              style={sheet.input}
            />

            <Text style={sheet.sheetLabel}>Số tài khoản bên cho vay (tùy chọn)</Text>
            <TextInput
              value={debtBankAccount}
              onChangeText={setDebtBankAccount}
              placeholder="Nhập số tài khoản..."
              placeholderTextColor={colors.faint}
              keyboardType="number-pad"
              style={sheet.input}
            />

            <Text style={sheet.sheetLabel}>Ghi chú</Text>
            <TextInput
              value={debtNote}
              onChangeText={setDebtNote}
              placeholder="Ghi chú thêm..."
              placeholderTextColor={colors.faint}
              style={sheet.input}
            />

            <View style={sheet.actions}>
              <Pressable onPress={() => setDebtFormOpen(false)} style={sheet.cancelBtn}>
                <Text style={sheet.cancelText}>Hủy</Text>
              </Pressable>
              <Pressable
                disabled={submitting}
                onPress={() => void handleSaveDebt()}
                style={[sheet.saveBtn, submitting && sheet.saveBtnDisabled]}>
                <Text style={sheet.saveText}>
                  {submitting ? 'Đang lưu...' : editingDebt ? 'Lưu thay đổi' : 'Tạo khoản vay'}
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>

      {/* MODAL 2: TẠO / SỬA KHOẢN PHẢI THU (/debtReceivable) */}
      <Modal
        visible={recFormOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setRecFormOpen(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={sheet.modalRoot}>
          <Pressable style={sheet.modalBackdrop} onPress={() => setRecFormOpen(false)} />
          <ScrollView
            style={[sheet.sheetScroll, { maxHeight: '88%' }]}
            contentContainerStyle={[
              sheet.sheet,
              { paddingBottom: Math.max(insets.bottom, 22) },
            ]}
            keyboardShouldPersistTaps="handled">
            <View style={sheet.sheetHeader}>
              <Text style={sheet.sheetTitle}>
                {editingRec ? 'Sửa khoản cho vay' : 'Thêm khoản cho vay (Phải thu)'}
              </Text>
              <Text style={sheet.sheetHint}>
                Số tiền cho vay sẽ được trích trực tiếp từ ví nguồn bạn chọn.
              </Text>
            </View>

            <Text style={sheet.sheetLabel}>Tên khoản cho vay</Text>
            <TextInput
              value={recName}
              onChangeText={setRecName}
              placeholder="VD: Cho mượn tiền đóng học, Ứng tiền..."
              placeholderTextColor={colors.faint}
              style={sheet.input}
            />

            <Text style={sheet.sheetLabel}>Người vay</Text>
            <TextInput
              value={borrowerName}
              onChangeText={setBorrowerName}
              placeholder="VD: Tuấn, Lan..."
              placeholderTextColor={colors.faint}
              style={sheet.input}
            />

            {!editingRec ? (
              <>
                <Text style={sheet.sheetLabel}>Số tiền cho vay (₫)</Text>
                <MoneyInput value={recDigits} onChangeDigits={setRecDigits} />

                <Text style={sheet.sheetLabel}>Trích từ ví nguồn</Text>
                {availableWallets.length === 0 ? (
                  <Text style={styles.mutedText}>
                    Bạn cần tạo ít nhất 1 ví ở tab Ví trước khi ghi nhận khoản cho vay.
                  </Text>
                ) : (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={sheet.chipScroll}>
                    {availableWallets.map((w) => {
                      const active = w.id === recSourceWalletId;
                      return (
                        <Pressable
                          key={w.id}
                          onPress={() => setRecSourceWalletId(w.id)}
                          style={[sheet.chip, active && sheet.chipActive]}>
                          <Text style={[sheet.chipText, active && sheet.chipTextActive]}>
                            {w.name} ({groupDigits(w.balance)} ₫)
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                )}
              </>
            ) : null}

            <Text style={sheet.sheetLabel}>Hạn thu hồi (tùy chọn)</Text>
            <DatePickerField value={recDueDate} onChange={setRecDueDate} format="iso" />

            <Text style={sheet.sheetLabel}>Ghi chú</Text>
            <TextInput
              value={recNote}
              onChangeText={setRecNote}
              placeholder="Ghi chú thêm..."
              placeholderTextColor={colors.faint}
              style={sheet.input}
            />

            <View style={sheet.actions}>
              <Pressable onPress={() => setRecFormOpen(false)} style={sheet.cancelBtn}>
                <Text style={sheet.cancelText}>Hủy</Text>
              </Pressable>
              <Pressable
                disabled={submitting}
                onPress={() => void handleSaveReceivable()}
                style={[sheet.saveBtn, submitting && sheet.saveBtnDisabled]}>
                <Text style={sheet.saveText}>
                  {submitting ? 'Đang lưu...' : editingRec ? 'Lưu thay đổi' : 'Tạo khoản cho vay'}
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>

      {/* MODAL 3: CHI TIẾT & TRẢ NỢ (/debtLoan/{id}) */}
      <Modal
        visible={!!activeDebtId && !!currentDebt}
        transparent
        animationType="slide"
        onRequestClose={() => setActiveDebtId(null)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={sheet.modalRoot}>
          <Pressable style={sheet.modalBackdrop} onPress={() => setActiveDebtId(null)} />
          <ScrollView
            style={[sheet.sheetScroll, { maxHeight: '88%' }]}
            contentContainerStyle={[
              sheet.sheet,
              { paddingBottom: Math.max(insets.bottom, 22) },
            ]}
            keyboardShouldPersistTaps="handled">
            {currentDebt ? (
              <>
                <View style={styles.detailHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={sheet.sheetTitle}>{currentDebt.name}</Text>
                    <Text style={sheet.sheetHint}>
                      Bên cho vay: {currentDebt.lenderName} • Còn nợ:{' '}
                      {formatVnd(currentDebt.remainingAmount)}
                    </Text>
                  </View>
                  <View style={styles.detailIconActions}>
                    {debtDetail?.vietQrUrl ? (
                      <Pressable
                        onPress={() => setQrUrl(debtDetail.vietQrUrl!)}
                        style={styles.smallIconBtn}>
                        <QrCode size={17} color={colors.primary} strokeWidth={2} />
                      </Pressable>
                    ) : null}
                    <Pressable
                      onPress={() => openEditDebt(currentDebt)}
                      style={styles.smallIconBtn}>
                      <Pencil size={17} color={colors.primary} strokeWidth={2} />
                    </Pressable>
                    <Pressable
                      onPress={() =>
                        Alert.alert('Xóa khoản vay', `Xóa "${currentDebt.name}"?`, [
                          { text: 'Hủy', style: 'cancel' },
                          {
                            text: 'Xóa',
                            style: 'destructive',
                            onPress: async () => {
                              const ok = await deleteDebt(currentDebt.id);
                              if (ok) setActiveDebtId(null);
                            },
                          },
                        ])
                      }
                      style={[styles.smallIconBtn, { backgroundColor: colors.errorContainer }]}>
                      <Trash2 size={17} color={colors.error} strokeWidth={2} />
                    </Pressable>
                  </View>
                </View>

                {currentDebt.status !== 'PAID' ? (
                  <>
                    <Text style={sheet.sheetLabel}>Trả tiền gốc (₫)</Text>
                    <MoneyInput
                      value={repayPrincipalDigits}
                      onChangeDigits={setRepayPrincipalDigits}
                    />

                    <Text style={sheet.sheetLabel}>Trả tiền lãi (₫, tùy chọn)</Text>
                    <MoneyInput
                      value={repayInterestDigits}
                      onChangeDigits={setRepayInterestDigits}
                    />

                    <Text style={sheet.sheetLabel}>Trích từ ví thanh toán</Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={sheet.chipScroll}>
                      {availableWallets.map((w) => {
                        const active = w.id === repayWalletId;
                        return (
                          <Pressable
                            key={w.id}
                            onPress={() => setRepayWalletId(w.id)}
                            style={[sheet.chip, active && sheet.chipActive]}>
                            <Text style={[sheet.chipText, active && sheet.chipTextActive]}>
                              {w.name} ({groupDigits(w.balance)} ₫)
                            </Text>
                          </Pressable>
                        );
                      })}
                    </ScrollView>

                    <Text style={sheet.sheetLabel}>Ghi chú lần trả</Text>
                    <TextInput
                      value={repayNote}
                      onChangeText={setRepayNote}
                      placeholder="VD: Trả góp kỳ tháng này..."
                      placeholderTextColor={colors.faint}
                      style={sheet.input}
                    />
                  </>
                ) : null}

                {(debtDetail?.repayments ?? []).length > 0 ? (
                  <View style={styles.historyBox}>
                    <Text style={sheet.sheetLabel}>
                      Lịch sử trả nợ ({debtDetail!.repayments.length})
                    </Text>
                    {debtDetail!.repayments.map((rp) => (
                      <View key={rp.id} style={styles.historyRow}>
                        <Text style={styles.historyDate}>
                          {rp.repaymentDate?.slice(0, 10)}
                        </Text>
                        <Text style={styles.historyAmount}>{formatVnd(rp.totalPaid)}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}

                <View style={sheet.actions}>
                  <Pressable onPress={() => setActiveDebtId(null)} style={sheet.cancelBtn}>
                    <Text style={sheet.cancelText}>Đóng</Text>
                  </Pressable>
                  {currentDebt.status !== 'PAID' ? (
                    <Pressable
                      disabled={submitting}
                      onPress={() => void handleRepaySubmit()}
                      style={[sheet.saveBtn, submitting && sheet.saveBtnDisabled]}>
                      <Text style={sheet.saveText}>
                        {submitting ? 'Đang ghi nhận...' : 'Ghi nhận trả nợ'}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              </>
            ) : null}
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>

      {/* MODAL 4: CHI TIẾT & THU HỒI NỢ (/debtReceivable/{id}) */}
      <Modal
        visible={!!activeRecId && !!currentRec}
        transparent
        animationType="slide"
        onRequestClose={() => setActiveRecId(null)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={sheet.modalRoot}>
          <Pressable style={sheet.modalBackdrop} onPress={() => setActiveRecId(null)} />
          <ScrollView
            style={[sheet.sheetScroll, { maxHeight: '88%' }]}
            contentContainerStyle={[
              sheet.sheet,
              { paddingBottom: Math.max(insets.bottom, 22) },
            ]}
            keyboardShouldPersistTaps="handled">
            {currentRec ? (
              <>
                <View style={styles.detailHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={sheet.sheetTitle}>{currentRec.name}</Text>
                    <Text style={sheet.sheetHint}>
                      Người vay: {currentRec.borrowerName} • Còn phải thu:{' '}
                      {formatVnd(currentRec.remainingAmount)}
                    </Text>
                  </View>
                  <View style={styles.detailIconActions}>
                    <Pressable
                      onPress={() => openEditReceivable(currentRec)}
                      style={styles.smallIconBtn}>
                      <Pencil size={17} color={colors.primary} strokeWidth={2} />
                    </Pressable>
                    <Pressable
                      onPress={() =>
                        Alert.alert('Xóa khoản cho vay', `Xóa "${currentRec.name}"?`, [
                          { text: 'Hủy', style: 'cancel' },
                          {
                            text: 'Xóa',
                            style: 'destructive',
                            onPress: async () => {
                              const ok = await deleteReceivable(currentRec.id);
                              if (ok) setActiveRecId(null);
                            },
                          },
                        ])
                      }
                      style={[styles.smallIconBtn, { backgroundColor: colors.errorContainer }]}>
                      <Trash2 size={17} color={colors.error} strokeWidth={2} />
                    </Pressable>
                  </View>
                </View>

                {currentRec.status !== 'PAID' ? (
                  <>
                    <Text style={sheet.sheetLabel}>Số tiền thu hồi (₫)</Text>
                    <MoneyInput value={collectDigits} onChangeDigits={setCollectDigits} />

                    <Text style={sheet.sheetLabel}>Cộng tiền vào ví</Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={sheet.chipScroll}>
                      {availableWallets.map((w) => {
                        const active = w.id === collectWalletId;
                        return (
                          <Pressable
                            key={w.id}
                            onPress={() => setCollectWalletId(w.id)}
                            style={[sheet.chip, active && sheet.chipActive]}>
                            <Text style={[sheet.chipText, active && sheet.chipTextActive]}>
                              {w.name} ({groupDigits(w.balance)} ₫)
                            </Text>
                          </Pressable>
                        );
                      })}
                    </ScrollView>

                    <Text style={sheet.sheetLabel}>Ghi chú thu hồi</Text>
                    <TextInput
                      value={collectNote}
                      onChangeText={setCollectNote}
                      placeholder="VD: Thu hồi đợt 1..."
                      placeholderTextColor={colors.faint}
                      style={sheet.input}
                    />
                  </>
                ) : null}

                {(receivableDetail?.repayments ?? []).length > 0 ? (
                  <View style={styles.historyBox}>
                    <Text style={sheet.sheetLabel}>
                      Lịch sử thu hồi ({receivableDetail!.repayments.length})
                    </Text>
                    {receivableDetail!.repayments.map((rp) => (
                      <View key={rp.id} style={styles.historyRow}>
                        <Text style={styles.historyDate}>
                          {rp.receivedDate?.slice(0, 10)}
                        </Text>
                        <Text style={[styles.historyAmount, { color: colors.success }]}>
                          +{formatVnd(rp.amount)}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : null}

                <View style={sheet.actions}>
                  <Pressable onPress={() => setActiveRecId(null)} style={sheet.cancelBtn}>
                    <Text style={sheet.cancelText}>Đóng</Text>
                  </Pressable>
                  {currentRec.status !== 'PAID' ? (
                    <Pressable
                      disabled={submitting}
                      onPress={() => void handleCollectSubmit()}
                      style={[sheet.saveBtn, submitting && sheet.saveBtnDisabled]}>
                      <Text style={sheet.saveText}>
                        {submitting ? 'Đang ghi nhận...' : 'Ghi nhận thu nợ'}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              </>
            ) : null}
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>

      {/* MODAL VIETQR */}
      <Modal
        visible={!!qrUrl}
        transparent
        animationType="fade"
        onRequestClose={() => setQrUrl(null)}>
        <View style={styles.qrOverlay}>
          <Pressable style={sheet.modalBackdrop} onPress={() => setQrUrl(null)} />
          <View style={styles.qrCard}>
            <View style={styles.qrHeader}>
              <Text style={sheet.sheetTitle}>VietQR thanh toán khoản nợ</Text>
              <Pressable hitSlop={8} onPress={() => setQrUrl(null)}>
                <X size={20} color={colors.onSurfaceVariant} />
              </Pressable>
            </View>
            {qrUrl ? (
              <Image source={{ uri: qrUrl }} style={styles.qrImage} contentFit="contain" />
            ) : null}
          </View>
        </View>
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
    gap: 10,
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
  heroStats: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.whiteSoft,
  },
  heroStatBox: {
    flex: 1,
    gap: 3,
  },
  heroStatHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  heroStatLabel: {
    ...type.labelSm,
    color: colors.onPrimaryContainer,
  },
  heroStatValue: {
    ...type.titleSm,
    color: colors.onPrimary,
  },
  toolbarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchBox: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  searchInput: {
    flex: 1,
    ...type.bodyMd,
    color: colors.onSurface,
    paddingVertical: 8,
  },
  addBtn: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    ...shadow.primaryButton,
  },
  addBtnText: {
    ...type.labelLg,
    color: colors.onPrimary,
  },
  statusPills: {
    flexDirection: 'row',
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  filterPillActive: {
    backgroundColor: colors.onPrimaryContainer,
    borderColor: colors.primary,
  },
  filterPillText: {
    ...type.labelMd,
    color: colors.onSurfaceVariant,
  },
  filterPillTextActive: {
    color: colors.primary,
  },
  loadingWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
  },
  emptyCard: {
    padding: 20,
    alignItems: 'center',
    gap: 8,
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
  itemLeft: {
    flex: 1,
    gap: 2,
  },
  itemTitle: {
    ...type.titleMd,
    color: colors.onSurface,
  },
  itemSub: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },
  statusTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: colors.onPrimaryContainer,
  },
  statusTagText: {
    ...type.labelSm,
    color: colors.primary,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
  },
  amountLabel: {
    ...type.labelSm,
    color: colors.onSurfaceVariant,
  },
  amountMain: {
    ...type.titleLg,
  },
  amountSecondary: {
    ...type.bodyMd,
    color: colors.onSurface,
  },
  dueText: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  detailIconActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  smallIconBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.onPrimaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyBox: {
    padding: 12,
    borderRadius: radius.control,
    backgroundColor: colors.surfaceContainer,
    gap: 6,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  historyDate: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },
  historyAmount: {
    ...type.labelLg,
    color: colors.onSurface,
  },
  qrOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  qrCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: 18,
    gap: 12,
    alignItems: 'center',
  },
  qrHeader: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  qrImage: {
    width: 260,
    height: 260,
    borderRadius: radius.card,
  },
});
