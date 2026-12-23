// Màn hình Nhóm cộng đồng
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import {
  ArrowRight,
  Bell,
  Check,
  CreditCard,
  Link2,
  LogOut,
  MessageCircle,
  Pencil,
  Plus,
  QrCode,
  Receipt,
  Share2,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  UserX,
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
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { FamilyFinanceSection } from '@/components/group/FamilyFinanceSection';
import { FriendsModal } from '@/components/group/FriendsModal';
import { GroupChatSection } from '@/components/group/GroupChatSection';
import { AvatarMenuButton } from '@/components/ui/avatar-menu-button';
import { BouncingPressable } from '@/components/ui/bouncing-pressable';
import { Card } from '@/components/ui/card';
import { DatePickerField } from '@/components/ui/date-picker-field';
import { MoneyInput } from '@/components/ui/money-input';
import { getErrorMessage } from '@/lib/errorHandler';
import { formatVnd, groupDigits } from '@/lib/format';
import { toast } from '@/lib/toast';
import { groupService } from '@/services/groupService';
import { webSocketService } from '@/services/WebSocketService';
import { useAuthStore } from '@/stores/useAuthStore';
import { useFriendStore } from '@/stores/useFriendStore';
import { useGroupStore } from '@/stores/useGroupStore';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { useWalletStore } from '@/stores/useWalletStore';
import { sheetStyles as sheet } from '@/styles/sheet.styles';
import { colors, radius, shadow, type } from '@/theme/tokens';
import type {
  ExpenseGroupInvitationPreview,
  ExpenseGroupType,
  GroupMessage,
  GroupSettlementStatus,
  GroupSplitMode,
} from '@/types/group';

type GroupTab = 'balances' | 'expenses' | 'settlements' | 'chat';

const SETTLEMENT_STATUS_LABEL: Record<GroupSettlementStatus, string> = {
  PENDING: 'Chờ duyệt',
  CONFIRMED: 'Đã xác nhận',
  REJECTED: 'Từ chối',
  CANCELLED: 'Đã hủy',
};

function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function generateRequestId(): string {
  const randomUuid = globalThis.crypto?.randomUUID;
  if (typeof randomUuid === 'function') {
    return randomUuid.call(globalThis.crypto);
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function extractInviteToken(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/[?&](?:invite|token)=([^&#\s]+)/i);
  return match?.[1] ? decodeURIComponent(match[1]) : trimmed;
}

function computeEqualShares(totalAmount: number, memberIds: string[]): Record<string, number> {
  if (totalAmount <= 0 || memberIds.length === 0) return {};
  const sorted = [...memberIds].sort();
  const base = Math.floor(totalAmount / sorted.length);
  const remainder = totalAmount % sorted.length;
  const map: Record<string, number> = {};
  sorted.forEach((id, idx) => {
    map[id] = idx < remainder ? base + 1 : base;
  });
  return map;
}

export default function CommunityScreen() {
  const insets = useSafeAreaInsets();
  const unreadCount = useNotificationStore((s) => s.unreadCount);
  const currentUser = useAuthStore((s) => s.user);

  const friends = useFriendStore((s) => s.friends);
  const incomingRequests = useFriendStore((s) => s.incomingRequests);
  const fetchAllFriends = useFriendStore((s) => s.fetchAll);

  const groups = useGroupStore((s) => s.groups);
  const selectedGroup = useGroupStore((s) => s.selectedGroup);
  const balances = useGroupStore((s) => s.balances);
  const expenses = useGroupStore((s) => s.expenses);
  const settlements = useGroupStore((s) => s.settlements);
  const pendingRequests = useGroupStore((s) => s.pendingRequests);
  const receivedInvitations = useGroupStore((s) => s.receivedInvitations);
  const latestInvitation = useGroupStore((s) => s.latestInvitation);
  const loadingGroups = useGroupStore((s) => s.loadingGroups);
  const loadingDetail = useGroupStore((s) => s.loadingDetail);
  const submitting = useGroupStore((s) => s.submitting);

  const fetchGroups = useGroupStore((s) => s.fetchGroups);
  const selectGroup = useGroupStore((s) => s.selectGroup);
  const createGroup = useGroupStore((s) => s.createGroup);
  const renameGroup = useGroupStore((s) => s.renameGroup);
  const deleteGroup = useGroupStore((s) => s.deleteGroup);
  const inviteFriend = useGroupStore((s) => s.inviteFriend);
  const fetchReceivedInvitations = useGroupStore((s) => s.fetchReceivedInvitations);
  const respondToInvitation = useGroupStore((s) => s.respondToInvitation);
  const appendRealtimeMessage = useGroupStore((s) => s.appendRealtimeMessage);
  const refreshGroupLedgerSilently = useGroupStore((s) => s.refreshGroupLedgerSilently);
  const createInvitation = useGroupStore((s) => s.createInvitation);
  const revokeInvitation = useGroupStore((s) => s.revokeInvitation);
  const requestJoin = useGroupStore((s) => s.requestJoin);
  const reviewJoinRequest = useGroupStore((s) => s.reviewJoinRequest);
  const updatePaymentInfo = useGroupStore((s) => s.updatePaymentInfo);
  const leaveGroup = useGroupStore((s) => s.leaveGroup);
  const removeMember = useGroupStore((s) => s.removeMember);
  const createExpense = useGroupStore((s) => s.createExpense);
  const voidExpense = useGroupStore((s) => s.voidExpense);
  const createSettlement = useGroupStore((s) => s.createSettlement);
  const reviewSettlement = useGroupStore((s) => s.reviewSettlement);

  const wallets = useWalletStore((s) => s.wallets);
  const fetchMyWallets = useWalletStore((s) => s.fetchMyWallets);

  const [activeTab, setActiveTab] = useState<GroupTab>('balances');

  // Modals
  const [createOpen, setCreateOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupType, setNewGroupType] = useState<ExpenseGroupType>('BILL_SPLIT');

  const [friendsOpen, setFriendsOpen] = useState(false);
  const [inviteFriendOpen, setInviteFriendOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameValue, setRenameValue] = useState('');

  const [joinOpen, setJoinOpen] = useState(false);
  const [inviteInput, setInviteInput] = useState('');
  const [invitePreview, setInvitePreview] = useState<ExpenseGroupInvitationPreview | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const [inviteSheetOpen, setInviteSheetOpen] = useState(false);

  const [paymentInfoOpen, setPaymentInfoOpen] = useState(false);
  const [bankName, setBankName] = useState('');
  const [bankAccount, setBankAccount] = useState('');
  const [bankAccountName, setBankAccountName] = useState('');

  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [expenseName, setExpenseName] = useState('');
  const [expenseDigits, setExpenseDigits] = useState('');
  const [expenseDate, setExpenseDate] = useState(todayIso);
  const [splitMode, setSplitMode] = useState<GroupSplitMode>('EQUAL');
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [exactDigitsMap, setExactDigitsMap] = useState<Record<string, string>>({});

  const [settlementModalOpen, setSettlementModalOpen] = useState(false);
  const [settleToMemberId, setSettleToMemberId] = useState('');
  const [settleDigits, setSettleDigits] = useState('');
  const [settleFromWalletId, setSettleFromWalletId] = useState('');

  const [confirmSettlementId, setConfirmSettlementId] = useState<string | null>(null);
  const [confirmToWalletId, setConfirmToWalletId] = useState('');

  const [qrPreviewUrl, setQrPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    void fetchGroups();
    void fetchMyWallets();
    void fetchReceivedInvitations();
    void fetchAllFriends();
  }, [fetchGroups, fetchMyWallets, fetchReceivedInvitations, fetchAllFriends]);

  useEffect(() => {
    if (!currentUser?.id) return;
    const unsub = webSocketService.subscribeFamily(() => {
      void fetchGroups();
      void fetchReceivedInvitations();
      void fetchAllFriends();
      if (selectedGroup?.id) {
        void refreshGroupLedgerSilently(selectedGroup.id);
      }
    });
    return unsub;
  }, [
    currentUser?.id,
    selectedGroup?.id,
    fetchGroups,
    fetchReceivedInvitations,
    fetchAllFriends,
    refreshGroupLedgerSilently,
  ]);

  useEffect(() => {
    if (!selectedGroup?.id) return;
    const unsub = webSocketService.subscribeGroupMessages(selectedGroup.id, (msg) => {
      appendRealtimeMessage(msg as GroupMessage);
    });
    return unsub;
  }, [selectedGroup?.id, appendRealtimeMessage]);

  const spendingWallets = useMemo(
    () => wallets.filter((w) => w.isActive && w.type !== 'SAVING'),
    [wallets],
  );
  const availableWallets = spendingWallets.length > 0 ? spendingWallets : wallets;

  const memberList = useMemo(() => balances?.balances ?? [], [balances]);
  const memberNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const m of memberList) {
      map.set(m.memberId, m.displayName);
    }
    return map;
  }, [memberList]);

  const totalSpent = useMemo(
    () => expenses.reduce((sum, e) => sum + e.amount, 0),
    [expenses],
  );

  const totalOutstanding = useMemo(
    () =>
      memberList
        .filter((b) => b.netAmount > 0)
        .reduce((sum, b) => sum + b.netAmount, 0),
    [memberList],
  );

  const totalConfirmedSettled = useMemo(
    () =>
      settlements
        .filter((s) => s.status === 'CONFIRMED')
        .reduce((sum, s) => sum + s.amount, 0),
    [settlements],
  );

  const onRefresh = () => {
    void fetchGroups();
    void fetchReceivedInvitations();
    void fetchAllFriends();
    if (selectedGroup) {
      void selectGroup(selectedGroup.id);
    }
    void fetchMyWallets();
  };

  // --- Handlers ---
  const handleCreateGroup = async () => {
    const trimmed = newGroupName.trim();
    if (trimmed.length < 2) {
      toast.error('Tên nhóm cần ít nhất 2 ký tự.');
      return;
    }
    const ok = await createGroup(trimmed, newGroupType);
    if (ok) {
      setNewGroupName('');
      setNewGroupType('BILL_SPLIT');
      setCreateOpen(false);
    }
  };

  const handleRenameGroup = async () => {
    if (!selectedGroup) return;
    const trimmed = renameValue.trim();
    if (trimmed.length < 2) {
      toast.error('Tên nhóm cần ít nhất 2 ký tự.');
      return;
    }
    const ok = await renameGroup(selectedGroup.id, trimmed);
    if (ok) {
      setRenameOpen(false);
    }
  };

  const confirmDeleteGroup = () => {
    if (!selectedGroup) return;
    Alert.alert(
      'Xóa nhóm',
      `Bạn có chắc muốn xóa nhóm "${selectedGroup.name}"? Thao tác này không thể hoàn tác.`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa nhóm',
          style: 'destructive',
          onPress: () => void deleteGroup(selectedGroup.id),
        },
      ],
    );
  };

  const handleInviteFriend = async (friendUserId: string) => {
    if (!selectedGroup) return;
    const ok = await inviteFriend(selectedGroup.id, friendUserId);
    if (ok) {
      setInviteFriendOpen(false);
    }
  };

  const handlePreviewInvite = async () => {
    const token = extractInviteToken(inviteInput);
    if (token.length < 6) {
      toast.error('Vui lòng nhập mã mời hợp lệ.');
      return;
    }
    try {
      setPreviewLoading(true);
      const info = await groupService.previewInvitation(token);
      setInvitePreview(info);
    } catch (error) {
      setInvitePreview(null);
      toast.error(getErrorMessage(error, 'Mã mời không hợp lệ hoặc đã hết hạn.'));
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleJoinGroup = async () => {
    const token = extractInviteToken(inviteInput);
    if (token.length < 6) {
      toast.error('Vui lòng nhập mã mời hợp lệ.');
      return;
    }
    const ok = await requestJoin(token);
    if (ok) {
      setInviteInput('');
      setInvitePreview(null);
      setJoinOpen(false);
    }
  };

  const handleSavePaymentInfo = async () => {
    if (!selectedGroup) return;
    if (!bankName.trim() || !bankAccount.trim()) {
      toast.error('Vui lòng nhập tên ngân hàng và số tài khoản.');
      return;
    }
    const ok = await updatePaymentInfo(selectedGroup.id, {
      bankName: bankName.trim(),
      bankAccount: bankAccount.trim(),
      bankAccountName: bankAccountName.trim() || undefined,
    });
    if (ok) {
      setPaymentInfoOpen(false);
    }
  };

  const openCreateExpense = () => {
    if (!selectedGroup) return;
    if (memberList.length === 0) {
      toast.error('Nhóm chưa tải danh sách thành viên.');
      return;
    }
    setExpenseName('');
    setExpenseDigits('');
    setExpenseDate(todayIso());
    setSplitMode('EQUAL');
    setSelectedMemberIds(memberList.map((m) => m.memberId));
    setExactDigitsMap({});
    setExpenseModalOpen(true);
  };

  const toggleExpenseMember = (memberId: string) => {
    setSelectedMemberIds((prev) =>
      prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId],
    );
  };

  const handleSaveExpense = async () => {
    if (!selectedGroup) return;
    const trimmedName = expenseName.trim();
    const totalAmount = Number(expenseDigits || '0');
    if (!trimmedName) {
      toast.error('Vui lòng nhập tên khoản chi.');
      return;
    }
    if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
      toast.error('Số tiền khoản chi phải lớn hơn 0.');
      return;
    }
    if (selectedMemberIds.length === 0) {
      toast.error('Chọn ít nhất 1 thành viên để chia tiền.');
      return;
    }

    if (splitMode === 'EXACT') {
      let sum = 0;
      for (const id of selectedMemberIds) {
        const val = Number(exactDigitsMap[id] || '0');
        if (val <= 0) {
          toast.error('Mỗi thành viên được chọn phải có số tiền lớn hơn 0.');
          return;
        }
        sum += val;
      }
      if (sum !== totalAmount) {
        toast.error(
          `Tổng phần chia (${formatVnd(sum)}) chưa khớp tổng tiền (${formatVnd(totalAmount)}).`,
        );
        return;
      }
    }

    const ok = await createExpense(selectedGroup.id, {
      requestId: generateRequestId(),
      name: trimmedName,
      spentOn: expenseDate || todayIso(),
      amount: totalAmount,
      splitMode,
      shares: selectedMemberIds.map((memberId) => ({
        memberId,
        amount: splitMode === 'EXACT' ? Number(exactDigitsMap[memberId] || '0') : undefined,
      })),
    });
    if (ok) {
      setExpenseModalOpen(false);
    }
  };

  const openCreateSettlement = (preset?: { toMemberId: string; amount: number }) => {
    if (!selectedGroup) return;
    const defaultReceiver = preset?.toMemberId ?? memberList[0]?.memberId ?? '';
    setSettleToMemberId(defaultReceiver);
    setSettleDigits(preset?.amount ? String(Math.round(preset.amount)) : '');
    setSettleFromWalletId('');
    setSettlementModalOpen(true);
  };

  const handleSaveSettlement = async () => {
    if (!selectedGroup) return;
    const amount = Number(settleDigits || '0');
    if (!settleToMemberId) {
      toast.error('Vui lòng chọn thành viên nhận hoàn trả.');
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error('Số tiền hoàn trả phải lớn hơn 0.');
      return;
    }
    const ok = await createSettlement(selectedGroup.id, {
      requestId: generateRequestId(),
      toMemberId: settleToMemberId,
      amount,
      fromWalletId: settleFromWalletId || undefined,
    });
    if (ok) {
      setSettlementModalOpen(false);
    }
  };

  const confirmLeaveGroup = () => {
    if (!selectedGroup) return;
    Alert.alert(
      'Rời khỏi nhóm',
      `Bạn có chắc muốn rời khỏi nhóm "${selectedGroup.name}"? (Chỉ rời được khi không còn công nợ).`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Rời nhóm',
          style: 'destructive',
          onPress: () => void leaveGroup(selectedGroup.id),
        },
      ],
    );
  };

  const confirmVoidExpense = (expenseId: string, name: string) => {
    if (!selectedGroup) return;
    Alert.alert('Hủy khoản chi', `Hủy khoản chi "${name}"?`, [
      { text: 'Đóng', style: 'cancel' },
      {
        text: 'Hủy khoản chi',
        style: 'destructive',
        onPress: () => void voidExpense(selectedGroup.id, expenseId),
      },
    ]);
  };

  const confirmRemoveMember = (memberId: string, displayName: string) => {
    if (!selectedGroup) return;
    Alert.alert('Xóa thành viên', `Xóa "${displayName}" khỏi nhóm?`, [
      { text: 'Đóng', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: () => void removeMember(selectedGroup.id, memberId),
      },
    ]);
  };

  const equalSharesPreview = useMemo(
    () => computeEqualShares(Number(expenseDigits || '0'), selectedMemberIds),
    [expenseDigits, selectedMemberIds],
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            tintColor={colors.primary}
            refreshing={loadingGroups || loadingDetail}
            onRefresh={onRefresh}
          />
        }>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <AvatarMenuButton />
            <Text style={styles.headerTitle} numberOfLines={1}>
              Nhóm chi tiêu
            </Text>
          </View>
          <View style={styles.headerActions}>
            <BouncingPressable
              accessibilityRole="button"
              accessibilityLabel="Bạn bè"
              onPress={() => setFriendsOpen(true)}
              scaleTo={0.92}
              style={styles.iconActionBtn}>
              <Users size={19} color={colors.primary} strokeWidth={2} />
              {incomingRequests.length > 0 ? <View style={styles.bellDot} /> : null}
            </BouncingPressable>
            <BouncingPressable
              accessibilityRole="button"
              accessibilityLabel="Tham gia bằng mã mời"
              onPress={() => {
                setInviteInput('');
                setInvitePreview(null);
                setJoinOpen(true);
              }}
              scaleTo={0.92}
              style={styles.iconActionBtn}>
              <UserPlus size={19} color={colors.primary} strokeWidth={2} />
            </BouncingPressable>
            <BouncingPressable
              accessibilityRole="button"
              accessibilityLabel="Tạo nhóm mới"
              onPress={() => {
                setNewGroupName('');
                setNewGroupType('BILL_SPLIT');
                setCreateOpen(true);
              }}
              scaleTo={0.92}
              style={[styles.iconActionBtn, styles.iconActionPrimary]}>
              <Plus size={20} color={colors.onPrimary} strokeWidth={2.2} />
            </BouncingPressable>
            <BouncingPressable
              accessibilityRole="button"
              accessibilityLabel="Thông báo"
              onPress={() => router.push('/notifications')}
              scaleTo={0.92}
              style={styles.bell}>
              <Bell size={21} color={colors.onSurface} strokeWidth={1.75} />
              {unreadCount > 0 ? <View style={styles.bellDot} /> : null}
            </BouncingPressable>
          </View>
        </View>

        <View style={styles.main}>
          {/* Lời mời vào nhóm trực tiếp */}
          {receivedInvitations.length > 0 ? (
            <Card style={styles.pendingCard}>
              <Text style={styles.sectionTitle}>
                Lời mời tham gia nhóm ({receivedInvitations.length})
              </Text>
              {receivedInvitations.map((inv) => (
                <View key={inv.id} style={styles.pendingRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.pendingName}>{inv.groupName}</Text>
                    <Text style={styles.mutedHint}>
                      Chủ nhóm: {inv.ownerDisplayName}
                    </Text>
                  </View>
                  <View style={styles.pendingActions}>
                    <Pressable
                      disabled={submitting}
                      onPress={() => void respondToInvitation(inv.id, 'APPROVE')}
                      style={styles.approveBtn}>
                      <Check size={15} color={colors.onPrimary} strokeWidth={2} />
                      <Text style={styles.approveText}>Nhận</Text>
                    </Pressable>
                    <Pressable
                      disabled={submitting}
                      onPress={() => void respondToInvitation(inv.id, 'REJECT')}
                      style={styles.rejectBtn}>
                      <X size={15} color={colors.error} strokeWidth={2} />
                    </Pressable>
                  </View>
                </View>
              ))}
            </Card>
          ) : null}
          {/* Danh sách nhóm cuộn ngang */}
          {groups.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.groupPills}>
              {groups.map((g) => {
                const active = selectedGroup?.id === g.id;
                return (
                  <Pressable
                    key={g.id}
                    onPress={() => void selectGroup(g.id)}
                    style={[styles.groupPill, active && styles.groupPillActive]}>
                    <Users
                      size={15}
                      color={active ? colors.onPrimary : colors.onSurfaceVariant}
                      strokeWidth={2}
                    />
                    <Text
                      style={[styles.groupPillText, active && styles.groupPillTextActive]}
                      numberOfLines={1}>
                      {g.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : null}

          {/* Trạng thái chưa có nhóm */}
          {!loadingGroups && groups.length === 0 ? (
            <Card style={styles.emptyCard}>
              <View style={styles.emptyIconCircle}>
                <Users size={28} color={colors.primary} strokeWidth={1.8} />
              </View>
              <Text style={styles.emptyTitle}>Chưa tham gia nhóm chi tiêu nào</Text>
              <Text style={styles.emptyBody}>
                Tạo sổ nhóm chung cho chuyến đi chơi, phòng trọ, ăn uống cùng bạn bè hoặc nhập mã
                mời để tham gia nhóm có sẵn.
              </Text>
              <View style={styles.emptyBtnRow}>
                <BouncingPressable
                  onPress={() => setCreateOpen(true)}
                  containerStyle={{ flex: 1 }}
                  style={styles.primaryCta}>
                  <Plus size={17} color={colors.onPrimary} strokeWidth={2.2} />
                  <Text style={styles.primaryCtaText}>Tạo nhóm mới</Text>
                </BouncingPressable>
                <BouncingPressable
                  onPress={() => setJoinOpen(true)}
                  containerStyle={{ flex: 1 }}
                  style={styles.secondaryCta}>
                  <UserPlus size={17} color={colors.primary} strokeWidth={2} />
                  <Text style={styles.secondaryCtaText}>Nhập mã mời</Text>
                </BouncingPressable>
              </View>
            </Card>
          ) : null}

          {/* Chi tiết nhóm đang chọn */}
          {selectedGroup ? (
            <>
              <LinearGradient
                colors={[colors.primary, colors.primaryContainer]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.hero}>
                <View style={styles.heroTop}>
                  <View style={styles.heroBadge}>
                    <Text style={styles.heroBadgeText}>
                      {selectedGroup.groupType === 'FAMILY_FINANCE' ? 'Gia đình • ' : ''}
                      {selectedGroup.owner
                        ? 'Chủ nhóm'
                        : `Chủ nhóm: ${selectedGroup.ownerDisplayName}`}
                    </Text>
                  </View>
                  <Text style={styles.heroMemberCount}>{memberList.length} thành viên</Text>
                </View>

                <Text style={styles.heroTitle}>{selectedGroup.name}</Text>

                <View style={styles.heroStatsRow}>
                  <View style={styles.heroStatItem}>
                    <Text style={styles.heroStatLabel}>Tổng chi</Text>
                    <Text style={styles.heroStatValue}>{formatVnd(totalSpent)}</Text>
                  </View>
                  <View style={styles.heroStatDivider} />
                  <View style={styles.heroStatItem}>
                    <Text style={styles.heroStatLabel}>Còn bù trừ</Text>
                    <Text style={styles.heroStatValue}>{formatVnd(totalOutstanding)}</Text>
                  </View>
                  <View style={styles.heroStatDivider} />
                  <View style={styles.heroStatItem}>
                    <Text style={styles.heroStatLabel}>Đã hoàn trả</Text>
                    <Text style={styles.heroStatValue}>{formatVnd(totalConfirmedSettled)}</Text>
                  </View>
                </View>

                <View style={styles.heroToolbar}>
                  {selectedGroup.owner ? (
                    <>
                      <Pressable
                        onPress={() => setInviteSheetOpen(true)}
                        style={styles.heroToolBtn}>
                        <Link2 size={15} color={colors.onPrimary} strokeWidth={2} />
                        <Text style={styles.heroToolText}>Mã mời</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => setInviteFriendOpen(true)}
                        style={styles.heroToolBtn}>
                        <UserPlus size={15} color={colors.onPrimary} strokeWidth={2} />
                        <Text style={styles.heroToolText}>Mời bạn</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => {
                          setRenameValue(selectedGroup.name);
                          setRenameOpen(true);
                        }}
                        style={styles.heroToolBtn}>
                        <Pencil size={15} color={colors.onPrimary} strokeWidth={2} />
                        <Text style={styles.heroToolText}>Đổi tên</Text>
                      </Pressable>
                      <Pressable onPress={confirmDeleteGroup} style={styles.heroToolBtn}>
                        <Trash2 size={15} color={colors.onPrimary} strokeWidth={2} />
                        <Text style={styles.heroToolText}>Xóa</Text>
                      </Pressable>
                    </>
                  ) : null}
                  <Pressable
                    onPress={() => setPaymentInfoOpen(true)}
                    style={styles.heroToolBtn}>
                    <CreditCard size={15} color={colors.onPrimary} strokeWidth={2} />
                    <Text style={styles.heroToolText}>VietQR</Text>
                  </Pressable>
                  {!selectedGroup.owner ? (
                    <Pressable onPress={confirmLeaveGroup} style={styles.heroToolBtn}>
                      <LogOut size={15} color={colors.onPrimary} strokeWidth={2} />
                      <Text style={styles.heroToolText}>Rời nhóm</Text>
                    </Pressable>
                  ) : null}
                </View>
              </LinearGradient>

              {/* Yêu cầu xin vào nhóm (chỉ chủ nhóm thấy) */}
              {selectedGroup.owner && pendingRequests.length > 0 ? (
                <Card style={styles.pendingCard}>
                  <Text style={styles.sectionTitle}>
                    Yêu cầu tham gia chờ duyệt ({pendingRequests.length})
                  </Text>
                  {pendingRequests.map((req) => (
                    <View key={req.id} style={styles.pendingRow}>
                      <Text style={styles.pendingName}>{req.displayName}</Text>
                      <View style={styles.pendingActions}>
                        <Pressable
                          disabled={submitting}
                          onPress={() =>
                            void reviewJoinRequest(selectedGroup.id, req.id, 'APPROVE')
                          }
                          style={styles.approveBtn}>
                          <UserCheck size={15} color={colors.onPrimary} strokeWidth={2} />
                          <Text style={styles.approveText}>Duyệt</Text>
                        </Pressable>
                        <Pressable
                          disabled={submitting}
                          onPress={() =>
                            void reviewJoinRequest(selectedGroup.id, req.id, 'REJECT')
                          }
                          style={styles.rejectBtn}>
                          <UserX size={15} color={colors.error} strokeWidth={2} />
                        </Pressable>
                      </View>
                    </View>
                  ))}
                </Card>
              ) : null}

              {/* Thanh chuyển tab nội bộ */}
              {selectedGroup.groupType === 'FAMILY_FINANCE' ? (
                <>
                  <View style={sheet.segmentRow}>
                    <Pressable
                      onPress={() => setActiveTab('balances')}
                      style={[
                        sheet.segmentBtn,
                        activeTab !== 'chat' && sheet.segmentBtnActive,
                      ]}>
                      <Text
                        style={[
                          sheet.segmentText,
                          activeTab !== 'chat' && sheet.segmentTextActive,
                        ]}>
                        Tài chính gia đình
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setActiveTab('chat')}
                      style={[
                        sheet.segmentBtn,
                        activeTab === 'chat' && sheet.segmentBtnActive,
                      ]}>
                      <Text
                        style={[
                          sheet.segmentText,
                          activeTab === 'chat' && sheet.segmentTextActive,
                        ]}>
                        Trò chuyện
                      </Text>
                    </Pressable>
                  </View>

                  {activeTab === 'chat' ? (
                    <GroupChatSection groupId={selectedGroup.id} />
                  ) : (
                    <FamilyFinanceSection groupId={selectedGroup.id} />
                  )}
                </>
              ) : (
                <>
                  <View style={sheet.segmentRow}>
                    <Pressable
                      onPress={() => setActiveTab('balances')}
                      style={[
                        sheet.segmentBtn,
                        activeTab === 'balances' && sheet.segmentBtnActive,
                      ]}>
                      <Text
                        style={[
                          sheet.segmentText,
                          activeTab === 'balances' && sheet.segmentTextActive,
                        ]}>
                        Số dư ({memberList.length})
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setActiveTab('expenses')}
                      style={[
                        sheet.segmentBtn,
                        activeTab === 'expenses' && sheet.segmentBtnActive,
                      ]}>
                      <Text
                        style={[
                          sheet.segmentText,
                          activeTab === 'expenses' && sheet.segmentTextActive,
                        ]}>
                        Khoản chi ({expenses.length})
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setActiveTab('settlements')}
                      style={[
                        sheet.segmentBtn,
                        activeTab === 'settlements' && sheet.segmentBtnActive,
                      ]}>
                      <Text
                        style={[
                          sheet.segmentText,
                          activeTab === 'settlements' && sheet.segmentTextActive,
                        ]}>
                        Hoàn trả ({settlements.length})
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setActiveTab('chat')}
                      style={[
                        sheet.segmentBtn,
                        activeTab === 'chat' && sheet.segmentBtnActive,
                      ]}>
                      <Text
                        style={[
                          sheet.segmentText,
                          activeTab === 'chat' && sheet.segmentTextActive,
                        ]}>
                        Chat
                      </Text>
                    </Pressable>
                  </View>

              {loadingDetail ? (
                <View style={styles.loadingWrap}>
                  <ActivityIndicator size="small" color={colors.primary} />
                  <Text style={styles.loadingText}>Đang tải sổ nhóm...</Text>
                </View>
              ) : null}

              {/* TAB 1: SỐ DƯ & GỢI Ý BÙ TRỪ */}
              {activeTab === 'balances' ? (
                <View style={styles.tabSection}>
                  <Card style={styles.listCard}>
                    <Text style={styles.sectionTitle}>Công nợ ròng từng thành viên</Text>
                    {memberList.length === 0 ? (
                      <Text style={styles.mutedHint}>Chưa có dữ liệu thành viên.</Text>
                    ) : (
                      memberList.map((m, idx) => {
                        const positive = m.netAmount > 0;
                        const negative = m.netAmount < 0;
                        return (
                          <View
                            key={m.memberId}
                            style={[styles.memberRow, idx > 0 && styles.rowBorder]}>
                            <View style={styles.memberInfo}>
                              <Text style={styles.memberName}>{m.displayName}</Text>
                              <Text style={styles.memberSub}>
                                {positive
                                  ? 'Được nhận lại'
                                  : negative
                                    ? 'Cần hoàn trả'
                                    : 'Đã cân bằng'}
                              </Text>
                            </View>
                            <View style={styles.memberRight}>
                              <Text
                                style={[
                                  styles.memberAmount,
                                  positive && { color: colors.success },
                                  negative && { color: colors.error },
                                ]}>
                                {positive ? '+' : ''}
                                {formatVnd(m.netAmount)}
                              </Text>
                              {selectedGroup.owner && m.netAmount === 0 && memberList.length > 1 ? (
                                <Pressable
                                  hitSlop={8}
                                  onPress={() => confirmRemoveMember(m.memberId, m.displayName)}>
                                  <Trash2 size={16} color={colors.muted} strokeWidth={1.8} />
                                </Pressable>
                              ) : null}
                            </View>
                          </View>
                        );
                      })
                    )}
                  </Card>

                  <Card style={styles.listCard}>
                    <Text style={styles.sectionTitle}>Gợi ý thanh toán tối ưu</Text>
                    {(balances?.suggestions ?? []).length === 0 ? (
                      <Text style={styles.mutedHint}>
                         Mọi khoản chi đã cân bằng, không có khoản nợ nào cần hoàn trả.
                      </Text>
                    ) : (
                      (balances?.suggestions ?? []).map((sug, idx) => {
                        const fromName = memberNameMap.get(sug.fromMemberId) ?? 'Thành viên';
                        const toName = memberNameMap.get(sug.toMemberId) ?? 'Thành viên';
                        return (
                          <View
                            key={`${sug.fromMemberId}-${sug.toMemberId}-${idx}`}
                            style={[styles.suggestionBox, idx > 0 && styles.rowBorder]}>
                            <View style={styles.suggestionTop}>
                              <Text style={styles.suggestionFlow}>
                                <Text style={styles.bold}>{fromName}</Text> →{' '}
                                <Text style={styles.bold}>{toName}</Text>
                              </Text>
                              <Text style={styles.suggestionAmount}>{formatVnd(sug.amount)}</Text>
                            </View>
                            <View style={styles.suggestionActions}>
                              {sug.vietQrUrl ? (
                                <Pressable
                                  onPress={() => setQrPreviewUrl(sug.vietQrUrl!)}
                                  style={styles.smallOutlineBtn}>
                                  <QrCode size={14} color={colors.primary} strokeWidth={2} />
                                  <Text style={styles.smallOutlineText}>VietQR</Text>
                                </Pressable>
                              ) : null}
                              <Pressable
                                onPress={() =>
                                  openCreateSettlement({
                                    toMemberId: sug.toMemberId,
                                    amount: sug.amount,
                                  })
                                }
                                style={styles.smallPrimaryBtn}>
                                <ArrowRight size={14} color={colors.onPrimary} strokeWidth={2} />
                                <Text style={styles.smallPrimaryText}>Hoàn trả ngay</Text>
                              </Pressable>
                            </View>
                          </View>
                        );
                      })
                    )}
                  </Card>
                </View>
              ) : null}

              {/* TAB 2: KHOẢN CHI NHÓM */}
              {activeTab === 'expenses' ? (
                <View style={styles.tabSection}>
                  <BouncingPressable onPress={openCreateExpense} style={styles.primaryCta}>
                    <Plus size={18} color={colors.onPrimary} strokeWidth={2.2} />
                    <Text style={styles.primaryCtaText}>Thêm khoản chi nhóm</Text>
                  </BouncingPressable>

                  <Card style={styles.listCard}>
                    {expenses.length === 0 ? (
                      <Text style={styles.mutedHint}>Chưa có khoản chi nào trong nhóm này.</Text>
                    ) : (
                      expenses.map((exp, idx) => {
                        const payer = memberNameMap.get(exp.payerMemberId) ?? 'Thành viên';
                        return (
                          <View
                            key={exp.id}
                            style={[styles.expenseRow, idx > 0 && styles.rowBorder]}>
                            <View style={styles.expenseIcon}>
                              <Receipt size={18} color={colors.primary} strokeWidth={1.9} />
                            </View>
                            <View style={styles.expenseBody}>
                              <Text
                                style={[
                                  styles.expenseTitle,
                                  exp.deleted && { textDecorationLine: 'line-through', opacity: 0.6 },
                                ]}>
                                {exp.name} {exp.deleted ? '(Đã hủy)' : ''}
                              </Text>
                              <Text style={styles.expenseMeta}>
                                {payer} chi • {exp.spentOn} •{' '}
                                {exp.splitMode === 'EQUAL' ? 'Chia đều' : 'Chia lẻ'} (
                                {exp.shares.length} người)
                              </Text>
                            </View>
                            <View style={styles.expenseRight}>
                              <Text
                                style={[
                                  styles.expenseAmount,
                                  exp.deleted && { textDecorationLine: 'line-through', opacity: 0.6 },
                                ]}>
                                {formatVnd(exp.amount)}
                              </Text>
                              {!exp.deleted && exp.canVoid !== false ? (
                                <Pressable
                                  hitSlop={8}
                                  onPress={() => confirmVoidExpense(exp.id, exp.name)}>
                                  <Trash2 size={16} color={colors.error} strokeWidth={1.8} />
                                </Pressable>
                              ) : null}
                            </View>
                          </View>
                        );
                      })
                    )}
                  </Card>
                </View>
              ) : null}

              {/* TAB 3: HOÀN TRẢ */}
              {activeTab === 'settlements' ? (
                <View style={styles.tabSection}>
                  <BouncingPressable
                    onPress={() => openCreateSettlement()}
                    style={styles.primaryCta}>
                    <Plus size={18} color={colors.onPrimary} strokeWidth={2.2} />
                    <Text style={styles.primaryCtaText}>Gửi yêu cầu hoàn trả</Text>
                  </BouncingPressable>

                  <Card style={styles.listCard}>
                    {settlements.length === 0 ? (
                      <Text style={styles.mutedHint}>Chưa có giao dịch hoàn trả nào.</Text>
                    ) : (
                      settlements.map((st, idx) => {
                        const fromName = memberNameMap.get(st.fromMemberId) ?? 'Thành viên';
                        const toName = memberNameMap.get(st.toMemberId) ?? 'Thành viên';
                        return (
                          <View
                            key={st.id}
                            style={[styles.settlementItem, idx > 0 && styles.rowBorder]}>
                            <View style={styles.suggestionTop}>
                              <Text style={styles.suggestionFlow}>
                                <Text style={styles.bold}>{fromName}</Text> →{' '}
                                <Text style={styles.bold}>{toName}</Text>
                              </Text>
                              <Text style={styles.suggestionAmount}>{formatVnd(st.amount)}</Text>
                            </View>
                            <Text style={styles.expenseMeta}>
                              Trạng thái: {SETTLEMENT_STATUS_LABEL[st.status]}
                            </Text>
                            <View style={styles.suggestionActions}>
                              {st.vietQrUrl ? (
                                <Pressable
                                  onPress={() => setQrPreviewUrl(st.vietQrUrl!)}
                                  style={styles.smallOutlineBtn}>
                                  <QrCode size={14} color={colors.primary} strokeWidth={2} />
                                  <Text style={styles.smallOutlineText}>QR</Text>
                                </Pressable>
                              ) : null}
                              {st.status === 'PENDING' ? (
                                <>
                                  <Pressable
                                    disabled={submitting}
                                    onPress={() => {
                                      setConfirmToWalletId('');
                                      setConfirmSettlementId(st.id);
                                    }}
                                    style={styles.smallPrimaryBtn}>
                                    <Check size={14} color={colors.onPrimary} strokeWidth={2} />
                                    <Text style={styles.smallPrimaryText}>Xác nhận</Text>
                                  </Pressable>
                                  <Pressable
                                    disabled={submitting}
                                    onPress={() =>
                                      void reviewSettlement(selectedGroup.id, st.id, 'REJECTED')
                                    }
                                    style={styles.smallOutlineBtn}>
                                    <Text style={[styles.smallOutlineText, { color: colors.error }]}>
                                      Từ chối
                                    </Text>
                                  </Pressable>
                                  <Pressable
                                    disabled={submitting}
                                    onPress={() =>
                                      void reviewSettlement(selectedGroup.id, st.id, 'CANCELLED')
                                    }
                                    style={styles.smallOutlineBtn}>
                                    <Text style={styles.smallOutlineText}>Hủy</Text>
                                  </Pressable>
                                </>
                              ) : null}
                            </View>
                          </View>
                        );
                      })
                    )}
                  </Card>
                </View>
              ) : null}

              {/* TAB 4: TRÒ CHUYỆN NHÓM */}
              {activeTab === 'chat' ? (
                <GroupChatSection groupId={selectedGroup.id} />
              ) : null}
                </>
              )}
            </>
          ) : null}
        </View>
      </ScrollView>

      {/* MODAL 1: TẠO NHÓM MỚI */}
      <Modal
        visible={createOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setCreateOpen(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={sheet.modalRoot}>
          <Pressable style={sheet.modalBackdrop} onPress={() => setCreateOpen(false)} />
          <View style={[sheet.sheet, { paddingBottom: Math.max(insets.bottom, 20) }]}>
            <View style={sheet.sheetHeader}>
              <Text style={sheet.sheetTitle}>Tạo nhóm chi tiêu mới</Text>
              <Text style={sheet.sheetHint}>
                Đặt tên nhóm rõ ràng để mời bạn bè cùng ghi chép và chia tiền minh bạch.
              </Text>
            </View>
            <Text style={sheet.sheetLabel}>Loại nhóm</Text>
            <View style={sheet.segmentRow}>
              <Pressable
                onPress={() => setNewGroupType('BILL_SPLIT')}
                style={[
                  sheet.segmentBtn,
                  newGroupType === 'BILL_SPLIT' && sheet.segmentBtnActive,
                ]}>
                <Text
                  style={[
                    sheet.segmentText,
                    newGroupType === 'BILL_SPLIT' && sheet.segmentTextActive,
                  ]}>
                  Chia tiền nhóm
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setNewGroupType('FAMILY_FINANCE')}
                style={[
                  sheet.segmentBtn,
                  newGroupType === 'FAMILY_FINANCE' && sheet.segmentBtnActive,
                ]}>
                <Text
                  style={[
                    sheet.segmentText,
                    newGroupType === 'FAMILY_FINANCE' && sheet.segmentTextActive,
                  ]}>
                  Tài chính gia đình
                </Text>
              </Pressable>
            </View>
            <Text style={sheet.sheetLabel}>Tên nhóm</Text>
            <TextInput
              value={newGroupName}
              onChangeText={setNewGroupName}
              placeholder="VD: Du lịch Đà Lạt, Tiền trọ P302..."
              placeholderTextColor={colors.faint}
              style={sheet.input}
            />
            <View style={sheet.actions}>
              <Pressable onPress={() => setCreateOpen(false)} style={sheet.cancelBtn}>
                <Text style={sheet.cancelText}>Hủy</Text>
              </Pressable>
              <Pressable
                disabled={submitting}
                onPress={() => void handleCreateGroup()}
                style={[sheet.saveBtn, submitting && sheet.saveBtnDisabled]}>
                <Text style={sheet.saveText}>{submitting ? 'Đang tạo...' : 'Tạo nhóm'}</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* MODAL 2: THAM GIA NHÓM BẰNG MÃ MỜI */}
      <Modal
        visible={joinOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setJoinOpen(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={sheet.modalRoot}>
          <Pressable style={sheet.modalBackdrop} onPress={() => setJoinOpen(false)} />
          <View style={[sheet.sheet, { paddingBottom: Math.max(insets.bottom, 20) }]}>
            <View style={sheet.sheetHeader}>
              <Text style={sheet.sheetTitle}>Tham gia nhóm bằng mã mời</Text>
              <Text style={sheet.sheetHint}>
                Dán mã mời hoặc đường link mời từ chủ nhóm để gửi yêu cầu tham gia.
              </Text>
            </View>
            <Text style={sheet.sheetLabel}>Mã mời / Link mời</Text>
            <TextInput
              value={inviteInput}
              onChangeText={(t) => {
                setInviteInput(t);
                setInvitePreview(null);
              }}
              placeholder="Dán mã token hoặc link mời..."
              placeholderTextColor={colors.faint}
              autoCapitalize="none"
              style={sheet.input}
            />
            {invitePreview ? (
              <View style={styles.previewBox}>
                <Text style={styles.previewTitle}>Nhóm: {invitePreview.name}</Text>
                <Text style={styles.expenseMeta}>
                  Chủ nhóm: {invitePreview.ownerDisplayName}
                </Text>
              </View>
            ) : null}
            <View style={sheet.actions}>
              <Pressable onPress={() => setJoinOpen(false)} style={sheet.cancelBtn}>
                <Text style={sheet.cancelText}>Đóng</Text>
              </Pressable>
              <Pressable
                disabled={previewLoading}
                onPress={() => void handlePreviewInvite()}
                style={sheet.cancelBtn}>
                <Text style={sheet.cancelText}>
                  {previewLoading ? 'Đang kiểm tra...' : 'Kiểm tra mã'}
                </Text>
              </Pressable>
              <Pressable
                disabled={submitting}
                onPress={() => void handleJoinGroup()}
                style={[sheet.saveBtn, submitting && sheet.saveBtnDisabled]}>
                <Text style={sheet.saveText}>Xin tham gia</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* MODAL 3: QUẢN LÝ MÃ MỜI (CHỦ NHÓM) */}
      <Modal
        visible={inviteSheetOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setInviteSheetOpen(false)}>
        <View style={sheet.modalRoot}>
          <Pressable style={sheet.modalBackdrop} onPress={() => setInviteSheetOpen(false)} />
          <View style={[sheet.sheet, { paddingBottom: Math.max(insets.bottom, 20) }]}>
            <View style={sheet.sheetHeader}>
              <Text style={sheet.sheetTitle}>Mã mời thành viên</Text>
              <Text style={sheet.sheetHint}>
                Tạo mã mời hiệu lực 7 ngày và chia sẻ cho bạn bè nhập vào mục Tham gia nhóm.
              </Text>
            </View>
            {latestInvitation ? (
              <View style={styles.previewBox}>
                <Text style={sheet.sheetLabel}>Mã mời hiện tại</Text>
                <Text selectable style={styles.tokenText}>
                  {latestInvitation.token}
                </Text>
                <Pressable
                  onPress={() =>
                    void Share.share({
                      message: `Mã mời tham gia nhóm "${selectedGroup?.name}": ${latestInvitation.token}`,
                    })
                  }
                  style={[styles.smallPrimaryBtn, { alignSelf: 'flex-start', marginTop: 8 }]}>
                  <Share2 size={14} color={colors.onPrimary} strokeWidth={2} />
                  <Text style={styles.smallPrimaryText}>Chia sẻ mã mời</Text>
                </Pressable>
              </View>
            ) : (
              <Text style={styles.mutedHint}>
                Nhấn "Tạo mã mời mới" để sinh mã mời cho thành viên khác.
              </Text>
            )}
            <View style={sheet.actions}>
              <Pressable onPress={() => setInviteSheetOpen(false)} style={sheet.cancelBtn}>
                <Text style={sheet.cancelText}>Đóng</Text>
              </Pressable>
              {selectedGroup ? (
                <>
                  <Pressable
                    disabled={submitting}
                    onPress={() => void revokeInvitation(selectedGroup.id)}
                    style={sheet.dangerBtn}>
                    <Text style={sheet.dangerText}>Thu hồi</Text>
                  </Pressable>
                  <Pressable
                    disabled={submitting}
                    onPress={() => void createInvitation(selectedGroup.id)}
                    style={sheet.saveBtn}>
                    <Text style={sheet.saveText}>Tạo mã mời mới</Text>
                  </Pressable>
                </>
              ) : null}
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL 4: CẬP NHẬT THÔNG TIN VIETQR NHẬN TIỀN */}
      <Modal
        visible={paymentInfoOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setPaymentInfoOpen(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={sheet.modalRoot}>
          <Pressable style={sheet.modalBackdrop} onPress={() => setPaymentInfoOpen(false)} />
          <View style={[sheet.sheet, { paddingBottom: Math.max(insets.bottom, 20) }]}>
            <View style={sheet.sheetHeader}>
              <Text style={sheet.sheetTitle}>Thông tin VietQR nhận tiền</Text>
              <Text style={sheet.sheetHint}>
                Hệ thống tự sinh mã QR chuyển khoản khi thành viên khác cần hoàn trả cho bạn.
              </Text>
            </View>
            <Text style={sheet.sheetLabel}>Ngân hàng (mã ngắn)</Text>
            <TextInput
              value={bankName}
              onChangeText={setBankName}
              placeholder="VD: MB, VCB, TCB, ACB, BIDV..."
              placeholderTextColor={colors.faint}
              autoCapitalize="characters"
              style={sheet.input}
            />
            <Text style={sheet.sheetLabel}>Số tài khoản</Text>
            <TextInput
              value={bankAccount}
              onChangeText={setBankAccount}
              placeholder="Nhập số tài khoản nhận tiền"
              placeholderTextColor={colors.faint}
              keyboardType="number-pad"
              style={sheet.input}
            />
            <Text style={sheet.sheetLabel}>Tên chủ tài khoản (tùy chọn)</Text>
            <TextInput
              value={bankAccountName}
              onChangeText={setBankAccountName}
              placeholder="VD: NGUYEN VAN A"
              placeholderTextColor={colors.faint}
              autoCapitalize="characters"
              style={sheet.input}
            />
            <View style={sheet.actions}>
              <Pressable onPress={() => setPaymentInfoOpen(false)} style={sheet.cancelBtn}>
                <Text style={sheet.cancelText}>Hủy</Text>
              </Pressable>
              <Pressable
                disabled={submitting}
                onPress={() => void handleSavePaymentInfo()}
                style={[sheet.saveBtn, submitting && sheet.saveBtnDisabled]}>
                <Text style={sheet.saveText}>Lưu VietQR</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* MODAL 5: THÊM KHOẢN CHI NHÓM */}
      <Modal
        visible={expenseModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setExpenseModalOpen(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={sheet.modalRoot}>
          <Pressable style={sheet.modalBackdrop} onPress={() => setExpenseModalOpen(false)} />
          <ScrollView
            style={[sheet.sheetScroll, { maxHeight: '88%' }]}
            contentContainerStyle={[
              sheet.sheet,
              { paddingBottom: Math.max(insets.bottom, 22) },
            ]}
            keyboardShouldPersistTaps="handled">
            <View style={sheet.sheetHeader}>
              <Text style={sheet.sheetTitle}>Thêm khoản chi nhóm</Text>
              <Text style={sheet.sheetHint}>
                Bạn là người ứng tiền chi trước; chọn cách chia cho các thành viên trong nhóm.
              </Text>
            </View>

            <Text style={sheet.sheetLabel}>Tên khoản chi</Text>
            <TextInput
              value={expenseName}
              onChangeText={setExpenseName}
              placeholder="VD: Ăn lẩu tối, Vé tham quan, Tiền điện..."
              placeholderTextColor={colors.faint}
              style={sheet.input}
            />

            <Text style={sheet.sheetLabel}>Tổng số tiền (₫)</Text>
            <MoneyInput value={expenseDigits} onChangeDigits={setExpenseDigits} />

            <Text style={sheet.sheetLabel}>Ngày chi</Text>
            <DatePickerField
              value={expenseDate}
              onChange={setExpenseDate}
              format="iso"
              allowClear={false}
            />

            <Text style={sheet.sheetLabel}>Cách chia tiền</Text>
            <View style={sheet.segmentRow}>
              <Pressable
                onPress={() => setSplitMode('EQUAL')}
                style={[sheet.segmentBtn, splitMode === 'EQUAL' && sheet.segmentBtnActive]}>
                <Text
                  style={[
                    sheet.segmentText,
                    splitMode === 'EQUAL' && sheet.segmentTextActive,
                  ]}>
                  Chia đều
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setSplitMode('EXACT')}
                style={[sheet.segmentBtn, splitMode === 'EXACT' && sheet.segmentBtnActive]}>
                <Text
                  style={[
                    sheet.segmentText,
                    splitMode === 'EXACT' && sheet.segmentTextActive,
                  ]}>
                  Nhập số tiền riêng
                </Text>
              </Pressable>
            </View>

            <Text style={sheet.sheetLabel}>Thành viên tham gia khoản chi</Text>
            <View style={{ gap: 8 }}>
              {memberList.map((m) => {
                const checked = selectedMemberIds.includes(m.memberId);
                return (
                  <View key={m.memberId} style={styles.splitMemberBox}>
                    <Pressable
                      onPress={() => toggleExpenseMember(m.memberId)}
                      style={styles.splitMemberHeader}>
                      <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
                        {checked ? (
                          <Check size={13} color={colors.onPrimary} strokeWidth={2.5} />
                        ) : null}
                      </View>
                      <Text style={styles.memberName}>{m.displayName}</Text>
                      {checked && splitMode === 'EQUAL' ? (
                        <Text style={styles.equalShareLabel}>
                          {formatVnd(equalSharesPreview[m.memberId] ?? 0)}
                        </Text>
                      ) : null}
                    </Pressable>
                    {checked && splitMode === 'EXACT' ? (
                      <MoneyInput
                        value={exactDigitsMap[m.memberId] ?? ''}
                        onChangeDigits={(d) =>
                          setExactDigitsMap((prev) => ({ ...prev, [m.memberId]: d }))
                        }
                        placeholder="Nhập phần của thành viên này"
                      />
                    ) : null}
                  </View>
                );
              })}
            </View>

            <View style={sheet.actions}>
              <Pressable onPress={() => setExpenseModalOpen(false)} style={sheet.cancelBtn}>
                <Text style={sheet.cancelText}>Hủy</Text>
              </Pressable>
              <Pressable
                disabled={submitting}
                onPress={() => void handleSaveExpense()}
                style={[sheet.saveBtn, submitting && sheet.saveBtnDisabled]}>
                <Text style={sheet.saveText}>
                  {submitting ? 'Đang lưu...' : 'Lưu khoản chi'}
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>

      {/* MODAL 6: TẠO YÊU CẦU HOÀN TRẢ */}
      <Modal
        visible={settlementModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setSettlementModalOpen(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={sheet.modalRoot}>
          <Pressable style={sheet.modalBackdrop} onPress={() => setSettlementModalOpen(false)} />
          <ScrollView
            style={[sheet.sheetScroll, { maxHeight: '85%' }]}
            contentContainerStyle={[
              sheet.sheet,
              { paddingBottom: Math.max(insets.bottom, 22) },
            ]}
            keyboardShouldPersistTaps="handled">
            <View style={sheet.sheetHeader}>
              <Text style={sheet.sheetTitle}>Gửi yêu cầu hoàn trả</Text>
              <Text style={sheet.sheetHint}>
                Chọn người nhận và số tiền hoàn trả. Nếu chọn ví trích tiền, số dư ví sẽ được trừ
                tự động khi người nhận xác nhận.
              </Text>
            </View>

            <Text style={sheet.sheetLabel}>Người nhận</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={sheet.chipScroll}>
              {memberList.map((m) => {
                const active = m.memberId === settleToMemberId;
                return (
                  <Pressable
                    key={m.memberId}
                    onPress={() => setSettleToMemberId(m.memberId)}
                    style={[sheet.chip, active && sheet.chipActive]}>
                    <Text style={[sheet.chipText, active && sheet.chipTextActive]}>
                      {m.displayName}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Text style={sheet.sheetLabel}>Số tiền hoàn trả (₫)</Text>
            <MoneyInput value={settleDigits} onChangeDigits={setSettleDigits} />

            <Text style={sheet.sheetLabel}>Trích từ ví cá nhân (tùy chọn)</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={sheet.chipScroll}>
              <Pressable
                onPress={() => setSettleFromWalletId('')}
                style={[sheet.chip, settleFromWalletId === '' && sheet.chipActive]}>
                <Text style={[sheet.chipText, settleFromWalletId === '' && sheet.chipTextActive]}>
                  Không trừ ví
                </Text>
              </Pressable>
              {availableWallets.map((w) => {
                const active = w.id === settleFromWalletId;
                return (
                  <Pressable
                    key={w.id}
                    onPress={() => setSettleFromWalletId(w.id)}
                    style={[sheet.chip, active && sheet.chipActive]}>
                    <Text style={[sheet.chipText, active && sheet.chipTextActive]}>
                      {w.name} ({groupDigits(w.balance)} ₫)
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={sheet.actions}>
              <Pressable onPress={() => setSettlementModalOpen(false)} style={sheet.cancelBtn}>
                <Text style={sheet.cancelText}>Hủy</Text>
              </Pressable>
              <Pressable
                disabled={submitting}
                onPress={() => void handleSaveSettlement()}
                style={[sheet.saveBtn, submitting && sheet.saveBtnDisabled]}>
                <Text style={sheet.saveText}>Gửi hoàn trả</Text>
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>

      {/* MODAL 7: XÁC NHẬN NHẬN TIỀN HOÀN TRẢ */}
      <Modal
        visible={!!confirmSettlementId}
        transparent
        animationType="slide"
        onRequestClose={() => setConfirmSettlementId(null)}>
        <View style={sheet.modalRoot}>
          <Pressable
            style={sheet.modalBackdrop}
            onPress={() => setConfirmSettlementId(null)}
          />
          <View style={[sheet.sheet, { paddingBottom: Math.max(insets.bottom, 20) }]}>
            <View style={sheet.sheetHeader}>
              <Text style={sheet.sheetTitle}>Xác nhận đã nhận tiền</Text>
              <Text style={sheet.sheetHint}>
                Bạn có thể chọn ví để cộng tiền hoàn trả vào số dư cá nhân, hoặc bỏ qua nếu nhận
                ngoài ứng dụng.
              </Text>
            </View>
            <Text style={sheet.sheetLabel}>Cộng vào ví (tùy chọn)</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={sheet.chipScroll}>
              <Pressable
                onPress={() => setConfirmToWalletId('')}
                style={[sheet.chip, confirmToWalletId === '' && sheet.chipActive]}>
                <Text style={[sheet.chipText, confirmToWalletId === '' && sheet.chipTextActive]}>
                  Không cộng ví
                </Text>
              </Pressable>
              {availableWallets.map((w) => {
                const active = w.id === confirmToWalletId;
                return (
                  <Pressable
                    key={w.id}
                    onPress={() => setConfirmToWalletId(w.id)}
                    style={[sheet.chip, active && sheet.chipActive]}>
                    <Text style={[sheet.chipText, active && sheet.chipTextActive]}>
                      {w.name} ({groupDigits(w.balance)} ₫)
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            <View style={sheet.actions}>
              <Pressable onPress={() => setConfirmSettlementId(null)} style={sheet.cancelBtn}>
                <Text style={sheet.cancelText}>Đóng</Text>
              </Pressable>
              <Pressable
                disabled={submitting}
                onPress={async () => {
                  if (!selectedGroup || !confirmSettlementId) return;
                  const ok = await reviewSettlement(
                    selectedGroup.id,
                    confirmSettlementId,
                    'CONFIRMED',
                    confirmToWalletId || undefined,
                  );
                  if (ok) setConfirmSettlementId(null);
                }}
                style={[sheet.saveBtn, submitting && sheet.saveBtnDisabled]}>
                <Text style={sheet.saveText}>Xác nhận đã nhận</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL 8: XEM MÃ VIETQR */}
      <Modal
        visible={!!qrPreviewUrl}
        transparent
        animationType="fade"
        onRequestClose={() => setQrPreviewUrl(null)}>
        <View style={styles.qrOverlay}>
          <Pressable style={sheet.modalBackdrop} onPress={() => setQrPreviewUrl(null)} />
          <View style={styles.qrCard}>
            <View style={styles.qrHeader}>
              <Text style={sheet.sheetTitle}>Quét mã VietQR để chuyển khoản</Text>
              <Pressable hitSlop={8} onPress={() => setQrPreviewUrl(null)}>
                <X size={20} color={colors.onSurfaceVariant} />
              </Pressable>
            </View>
            {qrPreviewUrl ? (
              <Image source={{ uri: qrPreviewUrl }} style={styles.qrImage} contentFit="contain" />
            ) : null}
          </View>
        </View>
      </Modal>
      {/* MODAL 9: ĐỔI TÊN NHÓM */}
      <Modal
        visible={renameOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setRenameOpen(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={sheet.modalRoot}>
          <Pressable style={sheet.modalBackdrop} onPress={() => setRenameOpen(false)} />
          <View style={[sheet.sheet, { paddingBottom: Math.max(insets.bottom, 20) }]}>
            <View style={sheet.sheetHeader}>
              <Text style={sheet.sheetTitle}>Đổi tên nhóm</Text>
            </View>
            <Text style={sheet.sheetLabel}>Tên nhóm mới</Text>
            <TextInput
              value={renameValue}
              onChangeText={setRenameValue}
              placeholder="Nhập tên nhóm..."
              placeholderTextColor={colors.faint}
              style={sheet.input}
            />
            <View style={sheet.actions}>
              <Pressable onPress={() => setRenameOpen(false)} style={sheet.cancelBtn}>
                <Text style={sheet.cancelText}>Hủy</Text>
              </Pressable>
              <Pressable
                disabled={submitting}
                onPress={() => void handleRenameGroup()}
                style={[sheet.saveBtn, submitting && sheet.saveBtnDisabled]}>
                <Text style={sheet.saveText}>{submitting ? 'Đang lưu...' : 'Lưu'}</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* MODAL 10: MỜI BẠN BÈ VÀO NHÓM */}
      <Modal
        visible={inviteFriendOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setInviteFriendOpen(false)}>
        <View style={sheet.modalRoot}>
          <Pressable style={sheet.modalBackdrop} onPress={() => setInviteFriendOpen(false)} />
          <View style={[sheet.sheet, { paddingBottom: Math.max(insets.bottom, 20), maxHeight: '70%' }]}>
            <View style={sheet.sheetHeader}>
              <Text style={sheet.sheetTitle}>Mời bạn bè vào nhóm</Text>
              <Text style={sheet.sheetHint}>Chọn từ danh sách bạn bè của bạn để gửi lời mời trực tiếp.</Text>
            </View>
            <ScrollView style={{ maxHeight: 280 }}>
              {friends.length === 0 ? (
                <Text style={styles.mutedHint}>Bạn chưa có bạn bè nào. Hãy mở mục Bạn bè để kết bạn trước.</Text>
              ) : (
                friends.map((fr) => (
                  <View key={fr.userId} style={styles.pendingRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.pendingName}>{fr.displayName || fr.username}</Text>
                      <Text style={styles.mutedHint}>@{fr.username}</Text>
                    </View>
                    <Pressable
                      disabled={submitting}
                      onPress={() => void handleInviteFriend(fr.userId)}
                      style={styles.approveBtn}>
                      <UserPlus size={14} color={colors.onPrimary} strokeWidth={2} />
                      <Text style={styles.approveText}>Mời</Text>
                    </Pressable>
                  </View>
                ))
              )}
            </ScrollView>
            <Pressable onPress={() => setInviteFriendOpen(false)} style={[sheet.cancelBtn, { marginTop: 12 }]}>
              <Text style={sheet.cancelText}>Đóng</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <FriendsModal visible={friendsOpen} onClose={() => setFriendsOpen(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    paddingBottom: 112,
  },
  header: {
    height: 64,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    ...shadow.header,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  headerTitle: {
    ...type.titleLg,
    color: colors.onSurface,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconActionBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: colors.onPrimaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconActionPrimary: {
    backgroundColor: colors.primary,
  },
  bell: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellDot: {
    position: 'absolute',
    top: 9,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.error,
    borderWidth: 2,
    borderColor: colors.surface,
  },
  main: {
    paddingHorizontal: 18,
    paddingTop: 14,
    gap: 14,
  },
  groupPills: {
    gap: 8,
    paddingBottom: 2,
  },
  groupPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  groupPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  groupPillText: {
    ...type.labelMd,
    color: colors.onSurfaceVariant,
    maxWidth: 160,
  },
  groupPillTextActive: {
    color: colors.onPrimary,
  },
  emptyCard: {
    padding: 22,
    alignItems: 'center',
    gap: 12,
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: radius.full,
    backgroundColor: colors.onPrimaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    ...type.titleMd,
    color: colors.onSurface,
    textAlign: 'center',
  },
  emptyBody: {
    ...type.bodyMd,
    color: colors.onSurfaceVariant,
    textAlign: 'center',
  },
  emptyBtnRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    paddingTop: 4,
  },
  primaryCta: {
    minHeight: 46,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
    ...shadow.primaryButton,
  },
  primaryCtaText: {
    ...type.labelLg,
    color: colors.onPrimary,
  },
  secondaryCta: {
    minHeight: 46,
    borderRadius: radius.full,
    backgroundColor: colors.onPrimaryContainer,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  secondaryCtaText: {
    ...type.labelLg,
    color: colors.primary,
  },
  hero: {
    borderRadius: radius.card,
    padding: 20,
    gap: 12,
    ...shadow.hero,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  heroBadgeText: {
    ...type.labelSm,
    color: colors.onPrimary,
  },
  heroMemberCount: {
    ...type.labelMd,
    color: 'rgba(255, 255, 255, 0.88)',
  },
  heroTitle: {
    ...type.headlineMd,
    color: colors.onPrimary,
  },
  heroStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderRadius: radius.card,
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  heroStatItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  heroStatDivider: {
    width: 1,
    height: 26,
    backgroundColor: 'rgba(255, 255, 255, 0.24)',
  },
  heroStatLabel: {
    ...type.labelSm,
    color: 'rgba(255, 255, 255, 0.82)',
  },
  heroStatValue: {
    ...type.labelLg,
    color: colors.onPrimary,
  },
  heroToolbar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  heroToolBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  heroToolText: {
    ...type.labelMd,
    color: colors.onPrimary,
  },
  pendingCard: {
    padding: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: colors.onPrimaryContainer,
  },
  pendingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  pendingName: {
    ...type.titleSm,
    color: colors.onSurface,
    flex: 1,
  },
  pendingActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  approveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
  },
  approveText: {
    ...type.labelSm,
    color: colors.onPrimary,
  },
  rejectBtn: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    backgroundColor: colors.errorContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 8,
  },
  loadingText: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },
  tabSection: {
    gap: 12,
  },
  listCard: {
    padding: 16,
    gap: 10,
  },
  sectionTitle: {
    ...type.titleSm,
    color: colors.onSurface,
  },
  mutedHint: {
    ...type.bodyMd,
    color: colors.onSurfaceVariant,
  },
  rowBorder: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.outlineVariant,
    paddingTop: 10,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  memberInfo: {
    flex: 1,
    gap: 2,
  },
  memberName: {
    ...type.titleSm,
    color: colors.onSurface,
  },
  memberSub: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },
  memberRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  memberAmount: {
    ...type.titleSm,
    color: colors.onSurface,
  },
  suggestionBox: {
    gap: 8,
  },
  suggestionTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  suggestionFlow: {
    ...type.bodyMd,
    color: colors.onSurface,
    flex: 1,
  },
  bold: {
    fontWeight: '700',
  },
  suggestionAmount: {
    ...type.titleSm,
    color: colors.primary,
  },
  suggestionActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  smallPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
  },
  smallPrimaryText: {
    ...type.labelSm,
    color: colors.onPrimary,
  },
  smallOutlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surface,
  },
  smallOutlineText: {
    ...type.labelSm,
    color: colors.primary,
  },
  expenseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  expenseIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: colors.onPrimaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expenseBody: {
    flex: 1,
    gap: 2,
  },
  expenseTitle: {
    ...type.titleSm,
    color: colors.onSurface,
  },
  expenseMeta: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },
  expenseRight: {
    alignItems: 'flex-end',
    gap: 6,
  },
  expenseAmount: {
    ...type.titleSm,
    color: colors.onSurface,
  },
  settlementItem: {
    gap: 6,
  },
  previewBox: {
    padding: 12,
    borderRadius: radius.card,
    backgroundColor: colors.surfaceContainer,
    gap: 4,
  },
  previewTitle: {
    ...type.titleSm,
    color: colors.onSurface,
  },
  tokenText: {
    ...type.titleSm,
    color: colors.primary,
  },
  splitMemberBox: {
    padding: 10,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.background,
    gap: 8,
  },
  splitMemberHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.outline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  equalShareLabel: {
    ...type.labelMd,
    color: colors.primary,
    marginLeft: 'auto',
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
    gap: 8,
  },
  qrImage: {
    width: 260,
    height: 260,
    borderRadius: radius.card,
  },
});
