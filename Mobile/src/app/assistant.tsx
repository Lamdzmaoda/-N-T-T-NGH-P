// Màn hình Trợ lý AI
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import {
  AlertTriangle,
  ArrowLeft,
  Bot,
  Camera,
  Check,
  ChevronRight,
  History,
  ImagePlus,
  Pencil,
  Plus,
  ScanLine,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react-native';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { BouncingPressable } from '@/components/ui/bouncing-pressable';
import { Card } from '@/components/ui/card';
import { formatVnd } from '@/lib/format';
import { toast } from '@/lib/toast';
import { useAiStore } from '@/stores/useAiStore';
import { useCategoryStore } from '@/stores/useCategoryStore';
import { useTransactionStore } from '@/stores/useTransactionStore';
import { useWalletStore } from '@/stores/useWalletStore';
import { sheetStyles as sheet } from '@/styles/sheet.styles';
import { colors, radius, shadow, type } from '@/theme/tokens';
import type { TransactionDraftDto } from '@/types/ai';

const QUICK_PROMPTS = [
  'Tổng kết thu chi tháng này của tôi',
  'Hôm nay ăn trưa hết 65k bằng ví tiền mặt',
  'Danh mục nào tôi đang tiêu nhiều nhất?',
  'Tư vấn cách tiết kiệm 20% thu nhập',
];

export default function AssistantScreen() {
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);

  const sessions = useAiStore((s) => s.sessions);
  const activeSessionId = useAiStore((s) => s.activeSessionId);
  const messages = useAiStore((s) => s.messages);
  const quota = useAiStore((s) => s.quota);
  const loadingSessions = useAiStore((s) => s.loadingSessions);
  const loadingHistory = useAiStore((s) => s.loadingHistory);
  const isSending = useAiStore((s) => s.isSending);
  const isScanning = useAiStore((s) => s.isScanning);

  const initAi = useAiStore((s) => s.initAi);
  const selectSession = useAiStore((s) => s.selectSession);
  const createSession = useAiStore((s) => s.createSession);
  const renameSession = useAiStore((s) => s.renameSession);
  const deleteSession = useAiStore((s) => s.deleteSession);
  const sendMessage = useAiStore((s) => s.sendMessage);
  const scanReceipt = useAiStore((s) => s.scanReceipt);
  const dismissDraft = useAiStore((s) => s.dismissDraft);

  const wallets = useWalletStore((s) => s.wallets);
  const fetchMyWallets = useWalletStore((s) => s.fetchMyWallets);
  const categories = useCategoryStore((s) => s.categories);
  const fetchAllCategories = useCategoryStore((s) => s.fetchAllCategories);
  const createTransaction = useTransactionStore((s) => s.createTransaction);

  const [input, setInput] = useState('');
  const [savingDraftIdx, setSavingDraftIdx] = useState<number | null>(null);

  const [sessionSheetOpen, setSessionSheetOpen] = useState(false);
  const [scanSheetOpen, setScanSheetOpen] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');

  useEffect(() => {
    void initAi();
    void fetchMyWallets();
    void fetchAllCategories();
  }, [initAi, fetchMyWallets, fetchAllCategories]);

  useEffect(() => {
    const timer = setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 120);
    return () => clearTimeout(timer);
  }, [messages.length, isSending]);

  const activeSession = sessions.find((s) => s.id === activeSessionId) ?? null;

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const handleSend = async (rawText?: string) => {
    const text = (rawText ?? input).trim();
    if (!text || isSending) return;
    setInput('');
    await sendMessage(text);
  };

  const handleConfirmDraft = async (draft: TransactionDraftDto, msgIndex: number) => {
    const spendingWallets = wallets.filter((w) => w.isActive && w.type !== 'SAVING');
    const resolvedWalletId =
      draft.walletId || spendingWallets[0]?.id || wallets[0]?.id || '';

    const matchingTypeCategories = categories.filter(
      (c) => c.isActive && c.type === draft.type,
    );
    const resolvedCategoryId =
      draft.categoryId ||
      matchingTypeCategories.find(
        (c) =>
          draft.categoryName &&
          c.name.toLowerCase() === draft.categoryName.toLowerCase(),
      )?.id ||
      matchingTypeCategories[0]?.id ||
      '';

    if (!resolvedWalletId) {
      toast.error('Bạn cần tạo ít nhất 1 ví trước khi lưu giao dịch.');
      return;
    }
    if (!resolvedCategoryId) {
      toast.error('Không tìm thấy danh mục phù hợp để lưu giao dịch.');
      return;
    }

    try {
      setSavingDraftIdx(msgIndex);
      await createTransaction({
        walletId: resolvedWalletId,
        categoryId: resolvedCategoryId,
        amount: draft.amount,
        type: draft.type,
        transactionDate: draft.transactionDate || new Date().toISOString(),
        note: draft.note || 'Tạo nhanh từ Trợ lý AI',
      });
      dismissDraft(msgIndex);
      toast.success('Đã lưu giao dịch vào sổ thu chi!');
    } catch {
      // createTransaction đã tự xử lý thông báo lỗi nếu có
    } finally {
      setSavingDraftIdx(null);
    }
  };

  const handleRenameSubmit = async () => {
    if (!renamingId || !renameText.trim()) return;
    const ok = await renameSession(renamingId, renameText.trim());
    if (ok) {
      setRenamingId(null);
      setRenameText('');
    }
  };

  const launchReceiptPicker = async (fromCamera: boolean) => {
    try {
      const perm = fromCamera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        toast.error(
          fromCamera
            ? 'Cần cấp quyền máy ảnh để chụp hóa đơn.'
            : 'Cần cấp quyền thư viện ảnh để chọn hóa đơn.',
        );
        return;
      }

      const result = fromCamera
        ? await ImagePicker.launchCameraAsync({
            mediaTypes: ['images'],
            quality: 0.8,
          })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            quality: 0.8,
          });

      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      await scanReceipt({
        uri: asset.uri,
        name: asset.fileName ?? `receipt-${Date.now()}.jpg`,
        type: asset.mimeType ?? 'image/jpeg',
      });
    } catch {
      toast.error('Không thể mở trình chọn ảnh hóa đơn.');
    }
  };

  const handleScanReceiptPress = () => {
    if (isScanning || isSending) return;
    setScanSheetOpen(true);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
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
            <View style={{ flex: 1 }}>
              <Text style={styles.headerTitle} numberOfLines={1}>
                {activeSession?.title || 'Trợ lý PFT AI'}
              </Text>
              <Text style={styles.headerSub} numberOfLines={1}>
                {quota
                  ? `Còn ${quota.dailyChatRemaining}/${quota.dailyChatLimit} lượt hỏi • ${quota.dailyScanRemaining} lượt quét`
                  : 'Tư vấn tài chính & tạo nhanh giao dịch'}
              </Text>
            </View>
          </View>

          <View style={styles.headerActions}>
            <BouncingPressable
              accessibilityRole="button"
              accessibilityLabel="Tạo phiên chat mới"
              onPress={() => void createSession()}
              scaleTo={0.92}
              style={styles.iconBtn}>
              <Plus size={19} color={colors.primary} strokeWidth={2.1} />
            </BouncingPressable>
            <BouncingPressable
              accessibilityRole="button"
              accessibilityLabel="Danh sách phiên chat"
              onPress={() => setSessionSheetOpen(true)}
              scaleTo={0.92}
              style={styles.iconBtn}>
              <History size={19} color={colors.primary} strokeWidth={2} />
            </BouncingPressable>
          </View>
        </View>

        {/* Nội dung hội thoại */}
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.chatContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          {loadingSessions || loadingHistory ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={styles.loadingText}>Đang đồng bộ hội thoại AI...</Text>
            </View>
          ) : null}

          {!loadingHistory && messages.length === 0 ? (
            <Card style={styles.welcomeCard}>
              <View style={styles.botAvatarLarge}>
                <Bot size={26} color={colors.primary} strokeWidth={1.9} />
              </View>
              <Text style={styles.welcomeTitle}>Xin chào! Mình là Trợ lý PFT AI</Text>
              <Text style={styles.welcomeBody}>
                Bạn có thể hỏi số liệu thu chi thực tế, phân tích ngân sách hoặc nhắn tự nhiên
                (ví dụ: "Ăn sáng phở bò 45k") để mình tạo sẵn bản nháp giao dịch cho bạn duyệt.
              </Text>
              <View style={styles.promptGrid}>
                <Pressable onPress={handleScanReceiptPress} style={styles.promptChip}>
                  <ImagePlus size={14} color={colors.primary} strokeWidth={2} />
                  <Text style={styles.promptText}>Quét ảnh hóa đơn bằng Gemini Vision</Text>
                </Pressable>
                {QUICK_PROMPTS.map((p) => (
                  <Pressable
                    key={p}
                    onPress={() => void handleSend(p)}
                    style={styles.promptChip}>
                    <Sparkles size={14} color={colors.primary} strokeWidth={2} />
                    <Text style={styles.promptText}>{p}</Text>
                  </Pressable>
                ))}
              </View>
            </Card>
          ) : null}

          {messages.map((msg, idx) => {
            const isUser = msg.role === 'user';
            return (
              <View
                key={msg.id ?? `msg-${idx}`}
                style={[styles.msgGroup, isUser ? styles.msgRight : styles.msgLeft]}>
                <View
                  style={[
                    styles.bubble,
                    isUser ? styles.bubbleUser : styles.bubbleAssistant,
                  ]}>
                  <Text style={isUser ? styles.textUser : styles.textAssistant}>
                    {msg.content}
                  </Text>
                </View>

                {/* Thẻ bản nháp giao dịch do AI bóc tách */}
                {msg.draft ? (
                  <Card style={styles.draftCard}>
                    <View style={styles.draftTop}>
                      <Text style={styles.draftBadge}>
                        Bản nháp {msg.draft.type === 'INCOME' ? 'Khoản thu' : 'Khoản chi'}
                      </Text>
                      <Text
                        style={[
                          styles.draftAmount,
                          {
                            color:
                              msg.draft.type === 'INCOME' ? colors.success : colors.error,
                          },
                        ]}>
                        {msg.draft.type === 'INCOME' ? '+' : '-'}
                        {formatVnd(msg.draft.amount)}
                      </Text>
                    </View>
                    <Text style={styles.draftMeta}>
                      Danh mục: {msg.draft.categoryName || 'Tự động chọn'} • Ví:{' '}
                      {msg.draft.walletName || 'Ví mặc định'}
                    </Text>
                    {msg.draft.note ? (
                      <Text style={styles.draftMeta}>Ghi chú: {msg.draft.note}</Text>
                    ) : null}
                    {msg.draft.warningMessage ? (
                      <View style={styles.warningRow}>
                        <AlertTriangle size={14} color={colors.error} strokeWidth={2} />
                        <Text style={styles.warningText}>{msg.draft.warningMessage}</Text>
                      </View>
                    ) : null}

                    <View style={styles.draftActions}>
                      <Pressable
                        onPress={() => dismissDraft(idx)}
                        style={styles.draftCancelBtn}>
                        <X size={14} color={colors.onSurfaceVariant} strokeWidth={2} />
                        <Text style={styles.draftCancelText}>Bỏ qua</Text>
                      </Pressable>
                      <Pressable
                        disabled={savingDraftIdx === idx}
                        onPress={() => void handleConfirmDraft(msg.draft!, idx)}
                        style={styles.draftConfirmBtn}>
                        <Check size={14} color={colors.onPrimary} strokeWidth={2.2} />
                        <Text style={styles.draftConfirmText}>
                          {savingDraftIdx === idx ? 'Đang lưu...' : 'Xác nhận lưu'}
                        </Text>
                      </Pressable>
                    </View>
                  </Card>
                ) : null}
              </View>
            );
          })}
        </ScrollView>

        {/* Thanh nhập tin nhắn + Quét hóa đơn */}
        <View
          style={[
            styles.inputBar,
            { paddingBottom: Math.max(insets.bottom, 12) },
          ]}>
          <BouncingPressable
            accessibilityRole="button"
            accessibilityLabel="Quét ảnh hóa đơn"
            disabled={isScanning || isSending}
            onPress={handleScanReceiptPress}
            scaleTo={0.9}
            style={[
              styles.scanBtn,
              (isScanning || isSending) && { opacity: 0.5 },
            ]}>
            {isScanning ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <ImagePlus size={20} color={colors.primary} strokeWidth={2} />
            )}
          </BouncingPressable>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder="Nhắn hoặc chọn ảnh hóa đơn..."
            placeholderTextColor={colors.faint}
            style={styles.input}
            returnKeyType="send"
            editable={!isSending && !isScanning}
            onSubmitEditing={() => void handleSend()}
          />
          <BouncingPressable
            accessibilityRole="button"
            accessibilityLabel="Gửi tin nhắn"
            disabled={isSending || !input.trim()}
            onPress={() => void handleSend()}
            scaleTo={0.9}
            style={[
              styles.sendBtn,
              (isSending || !input.trim()) && { opacity: 0.5 },
            ]}>
            {isSending ? (
              <ActivityIndicator size="small" color={colors.onPrimary} />
            ) : (
              <Send size={18} color={colors.onPrimary} strokeWidth={2.1} />
            )}
          </BouncingPressable>
        </View>
      </KeyboardAvoidingView>

      {/* MODAL QUẢN LÝ PHIÊN TRÒ CHUYỆN AI */}
      <Modal
        visible={sessionSheetOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setSessionSheetOpen(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={sheet.modalRoot}>
          <Pressable
            style={sheet.modalBackdrop}
            onPress={() => setSessionSheetOpen(false)}
          />
          <ScrollView
            style={[sheet.sheetScroll, { maxHeight: '82%' }]}
            contentContainerStyle={[
              sheet.sheet,
              { paddingBottom: Math.max(insets.bottom, 22) },
            ]}
            keyboardShouldPersistTaps="handled">
            <View style={styles.sheetTopRow}>
              <Text style={sheet.sheetTitle}>Lịch sử phiên trò chuyện</Text>
              <Pressable
                onPress={async () => {
                  await createSession();
                  setSessionSheetOpen(false);
                }}
                style={styles.newSessionPill}>
                <Plus size={15} color={colors.onPrimary} strokeWidth={2.2} />
                <Text style={styles.newSessionText}>Phiên mới</Text>
              </Pressable>
            </View>

            {renamingId ? (
              <View style={styles.renameBox}>
                <Text style={sheet.sheetLabel}>Đổi tên phiên</Text>
                <TextInput
                  value={renameText}
                  onChangeText={setRenameText}
                  placeholder="Nhập tiêu đề mới..."
                  placeholderTextColor={colors.faint}
                  style={sheet.input}
                />
                <View style={sheet.actions}>
                  <Pressable onPress={() => setRenamingId(null)} style={sheet.cancelBtn}>
                    <Text style={sheet.cancelText}>Hủy</Text>
                  </Pressable>
                  <Pressable onPress={() => void handleRenameSubmit()} style={sheet.saveBtn}>
                    <Text style={sheet.saveText}>Lưu tên</Text>
                  </Pressable>
                </View>
              </View>
            ) : null}

            {sessions.length === 0 ? (
              <Text style={styles.loadingText}>
                Chưa có phiên trò chuyện nào. Hãy gửi tin nhắn đầu tiên!
              </Text>
            ) : (
              sessions.map((s) => {
                const active = s.id === activeSessionId;
                return (
                  <View
                    key={s.id}
                    style={[
                      styles.sessionRow,
                      active && styles.sessionRowActive,
                    ]}>
                    <Pressable
                      style={{ flex: 1 }}
                      onPress={() => {
                        void selectSession(s.id);
                        setSessionSheetOpen(false);
                      }}>
                      <Text
                        style={[
                          styles.sessionTitle,
                          active && { color: colors.primary },
                        ]}
                        numberOfLines={1}>
                        {s.title || 'Cuộc trò chuyện mới'}
                      </Text>
                      {s.lastMessageAt ? (
                        <Text style={styles.sessionDate}>
                          {s.lastMessageAt.slice(0, 16).replace('T', ' ')}
                        </Text>
                      ) : null}
                    </Pressable>
                    <Pressable
                      hitSlop={8}
                      onPress={() => {
                        setRenamingId(s.id);
                        setRenameText(s.title);
                      }}>
                      <Pencil size={16} color={colors.onSurfaceVariant} strokeWidth={1.9} />
                    </Pressable>
                    <Pressable
                      hitSlop={8}
                      onPress={() =>
                        Alert.alert('Xóa phiên chat', `Xóa "${s.title}"?`, [
                          { text: 'Hủy', style: 'cancel' },
                          {
                            text: 'Xóa',
                            style: 'destructive',
                            onPress: () => void deleteSession(s.id),
                          },
                        ])
                      }>
                      <Trash2 size={16} color={colors.error} strokeWidth={1.9} />
                    </Pressable>
                  </View>
                );
              })
            )}

            <View style={sheet.actions}>
              <Pressable onPress={() => setSessionSheetOpen(false)} style={sheet.cancelBtn}>
                <Text style={sheet.cancelText}>Đóng</Text>
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>

      {/* MODAL QUÉT HÓA ĐƠN AI */}
      <Modal
        visible={scanSheetOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setScanSheetOpen(false)}>
        <View style={sheet.modalRoot}>
          <Pressable style={sheet.modalBackdrop} onPress={() => setScanSheetOpen(false)} />
          <View style={[sheet.sheet, { paddingBottom: Math.max(insets.bottom, 22) }]}>
            <LinearGradient
              colors={[colors.primary, colors.primaryContainer]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.scanHero}>
              <View style={styles.scanHeroIcon}>
                <ScanLine size={24} color={colors.onPrimary} strokeWidth={2} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.scanHeroTitle}>Quét hóa đơn AI</Text>
                <Text style={styles.scanHeroSub}>
                  {quota
                    ? `Còn ${quota.dailyScanRemaining}/${quota.dailyScanLimit} lượt quét hôm nay`
                    : 'Tự động bóc tách số tiền, cửa hàng & danh mục'}
                </Text>
              </View>
              <Pressable hitSlop={8} onPress={() => setScanSheetOpen(false)}>
                <X size={20} color={colors.onPrimary} />
              </Pressable>
            </LinearGradient>

            <Text style={styles.scanTip}>
              Mẹo: Chụp rõ phần tổng tiền và tên cửa hàng để Gemini Vision nhận diện chính xác
              nhất.
            </Text>

            <View style={{ gap: 10 }}>
              <BouncingPressable
                onPress={() => {
                  setScanSheetOpen(false);
                  void launchReceiptPicker(true);
                }}
                scaleTo={0.97}
                style={styles.scanOptionCard}>
                <View style={[styles.scanOptionIcon, { backgroundColor: colors.onPrimaryContainer }]}>
                  <Camera size={22} color={colors.primary} strokeWidth={2} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.scanOptionTitle}>Chụp ảnh hóa đơn</Text>
                  <Text style={styles.scanOptionDesc}>
                    Mở camera để chụp trực tiếp hóa đơn giấy
                  </Text>
                </View>
                <ChevronRight size={19} color={colors.onSurfaceVariant} strokeWidth={1.9} />
              </BouncingPressable>

              <BouncingPressable
                onPress={() => {
                  setScanSheetOpen(false);
                  void launchReceiptPicker(false);
                }}
                scaleTo={0.97}
                style={styles.scanOptionCard}>
                <View style={[styles.scanOptionIcon, { backgroundColor: colors.successContainer }]}>
                  <ImagePlus size={22} color={colors.success} strokeWidth={2} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.scanOptionTitle}>Chọn từ thư viện ảnh</Text>
                  <Text style={styles.scanOptionDesc}>
                    Tải ảnh hóa đơn hoặc ảnh chuyển khoản có sẵn
                  </Text>
                </View>
                <ChevronRight size={19} color={colors.onSurfaceVariant} strokeWidth={1.9} />
              </BouncingPressable>
            </View>

            <Pressable
              onPress={() => setScanSheetOpen(false)}
              style={[sheet.cancelBtn, { width: '100%' }]}>
              <Text style={sheet.cancelText}>Đóng</Text>
            </Pressable>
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
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    ...shadow.header,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  roundBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...type.titleMd,
    color: colors.onSurface,
  },
  headerSub: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: colors.onPrimaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatContent: {
    padding: 16,
    gap: 12,
    paddingBottom: 24,
  },
  loadingRow: {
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
  welcomeCard: {
    padding: 20,
    alignItems: 'center',
    gap: 10,
  },
  botAvatarLarge: {
    width: 54,
    height: 54,
    borderRadius: radius.full,
    backgroundColor: colors.onPrimaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  welcomeTitle: {
    ...type.titleMd,
    color: colors.onSurface,
    textAlign: 'center',
  },
  welcomeBody: {
    ...type.bodyMd,
    color: colors.onSurfaceVariant,
    textAlign: 'center',
  },
  promptGrid: {
    width: '100%',
    gap: 8,
    paddingTop: 6,
  },
  promptChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.control,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  promptText: {
    ...type.bodyMd,
    color: colors.onSurface,
    flex: 1,
  },
  msgGroup: {
    gap: 8,
    maxWidth: '88%',
  },
  msgRight: {
    alignSelf: 'flex-end',
  },
  msgLeft: {
    alignSelf: 'flex-start',
  },
  bubble: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: radius.card,
  },
  bubbleUser: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 6,
  },
  bubbleAssistant: {
    backgroundColor: colors.surface,
    borderBottomLeftRadius: 6,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  textUser: {
    ...type.bodyMd,
    color: colors.onPrimary,
  },
  textAssistant: {
    ...type.bodyMd,
    color: colors.onSurface,
  },
  draftCard: {
    padding: 14,
    gap: 6,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  draftTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  draftBadge: {
    ...type.labelMd,
    color: colors.primary,
  },
  draftAmount: {
    ...type.titleMd,
  },
  draftMeta: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },
  warningRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 2,
  },
  warningText: {
    ...type.bodySm,
    color: colors.error,
    flex: 1,
  },
  draftActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    paddingTop: 6,
  },
  draftCancelBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceContainer,
  },
  draftCancelText: {
    ...type.labelSm,
    color: colors.onSurfaceVariant,
  },
  draftConfirmBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
  },
  draftConfirmText: {
    ...type.labelSm,
    color: colors.onPrimary,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingTop: 10,
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.outlineVariant,
  },
  input: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: radius.full,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    ...type.bodyMd,
    color: colors.onSurface,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.primaryButton,
  },
  scanBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.onPrimaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  newSessionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
  },
  newSessionText: {
    ...type.labelSm,
    color: colors.onPrimary,
  },
  renameBox: {
    padding: 12,
    borderRadius: radius.control,
    backgroundColor: colors.surfaceContainer,
    gap: 8,
  },
  sessionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.background,
  },
  sessionRowActive: {
    borderColor: colors.primary,
    backgroundColor: colors.onPrimaryContainer,
  },
  sessionTitle: {
    ...type.titleSm,
    color: colors.onSurface,
  },
  sessionDate: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },
  scanHero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: radius.card,
  },
  scanHeroIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanHeroTitle: {
    ...type.titleMd,
    color: colors.onPrimary,
  },
  scanHeroSub: {
    ...type.bodySm,
    color: 'rgba(255, 255, 255, 0.88)',
  },
  scanTip: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },
  scanOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: radius.card,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  scanOptionIcon: {
    width: 46,
    height: 46,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanOptionTitle: {
    ...type.titleSm,
    color: colors.onSurface,
  },
  scanOptionDesc: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },
});
