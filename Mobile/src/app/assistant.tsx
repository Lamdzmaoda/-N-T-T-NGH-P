// Màn hình Trợ lý AI
import { router } from 'expo-router';
import {
  ArrowLeft,
  Bot,
  ImagePlus,
  QrCode,
  ReceiptText,
  Send,
} from 'lucide-react-native';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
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

import { Card } from '@/components/ui/card';
import { formatVnd } from '@/lib/format';
import { useCategoryStore } from '@/stores/useCategoryStore';
import { useTransactionStore } from '@/stores/useTransactionStore';
import { useWalletStore } from '@/stores/useWalletStore';
import { assistantStyles as styles } from '@/styles/assistant.styles';
import { colors } from '@/theme/tokens';
import type { Category } from '@/types/category';
import type { Wallet } from '@/types/wallet';

type Message = {
  id: string;
  role: 'assistant' | 'user';
  text: string;
};

type Draft = {
  amount: number;
  categoryId?: string;
  categoryName: string;
  walletId?: string;
  walletName: string;
  note: string;
};

/** Backend chưa có API đếm lượt AI → giữ quota cục bộ đúng như thiết kế. */
const QUOTA_TOTAL = 30;
const INITIAL_QUOTA = 24;
const INITIAL_SCANS = 10;

const INITIAL_MESSAGES: Message[] = [
  {
    id: 'm1',
    role: 'user',
    text: 'Hôm nay tôi đi ăn tối với bạn hết 350k',
  },
  {
    id: 'm2',
    role: 'assistant',
    text: 'Đã tạo bản nháp chi tiêu Ăn uống 350.000 ₫. Bạn kiểm tra và bấm Xác nhận lưu nhé!',
  },
];

let messageSeq = 0;
function nextMessageId(prefix: 'u' | 'a') {
  messageSeq += 1;
  return `${prefix}-${messageSeq}`;
}

/**
 * Đọc số tiền từ câu tiếng Việt: "55k" → 55.000, "1,5tr" → 1.500.000,
 * "350.000" → 350.000. Không đủ rõ ràng thì trả null để khỏi tạo nháp sai.
 */
function parseAmount(text: string): number | null {
  const normalized = text
    .toLowerCase()
    .replace(/(\d)\.(?=\d{3}(\D|$))/g, '$1')
    .replace(/,/g, '.');

  const match = normalized.match(/(\d+(?:\.\d+)?)\s*(k|nghìn|ngàn|tr|triệu)?/);
  if (!match) return null;

  const value = Number(match[1]);
  if (!Number.isFinite(value) || value <= 0) return null;

  const unit = match[2];
  if (unit === 'k' || unit === 'nghìn' || unit === 'ngàn') return Math.round(value * 1_000);
  if (unit === 'tr' || unit === 'triệu') return Math.round(value * 1_000_000);
  return value >= 1_000 ? Math.round(value) : null;
}

type CategoryHint = { keywords: string[]; pattern: RegExp };

const CATEGORY_HINTS: CategoryHint[] = [
  {
    keywords: ['ăn', 'uống', 'trưa', 'tối', 'cơm', 'phở', 'bún', 'cà phê', 'cafe', 'coffee'],
    pattern: /ăn|uống|thực phẩm|cà phê|cafe/,
  },
  {
    keywords: ['mua', 'sắm', 'quần', 'áo', 'siêu thị'],
    pattern: /mua|sắm|quần áo|siêu thị/,
  },
  {
    keywords: ['xe', 'grab', 'xăng', 'di chuyển', 'taxi', 'bus'],
    pattern: /di chuyển|xe|xăng|grab|taxi/,
  },
  {
    keywords: ['điện', 'nước', 'hoá đơn', 'hóa đơn', 'internet', 'wifi'],
    pattern: /hoá đơn|hóa đơn|điện|nước|internet|wifi/,
  },
];

function findCategory(text: string, categories: Category[]): Category | undefined {
  const expense = categories.filter((c) => c.type === 'EXPENSE' && c.isActive !== false);
  if (expense.length === 0) return undefined;

  const value = text.toLowerCase();
  for (const hint of CATEGORY_HINTS) {
    if (!hint.keywords.some((word) => value.includes(word))) continue;
    return expense.find((c) => hint.pattern.test(c.name.toLowerCase())) ?? expense[0];
  }
  return expense[0];
}

function findWallet(text: string, wallets: Wallet[]): Wallet | undefined {
  const value = text.toLowerCase();
  return (
    wallets.find((w) => {
      const name = w.name.toLowerCase();
      return value.includes(name) || name.includes(value);
    }) ??
    wallets.find((w) => w.isActive) ??
    wallets[0]
  );
}

function buildDraft(text: string, categories: Category[], wallets: Wallet[]): Draft | null {
  const amount = parseAmount(text);
  if (!amount) return null;

  const category = findCategory(text, categories);
  const wallet = findWallet(text, wallets);

  return {
    amount,
    categoryId: category?.id,
    categoryName: category?.name ?? 'Ăn uống',
    walletId: wallet?.id,
    walletName: wallet?.name ?? 'Ví MoMo',
    note: text.trim().slice(0, 120),
  };
}

function replyFor(text: string): string {
  const value = text.toLowerCase();
  if (value.includes('tiết kiệm') || value.includes('cắt giảm')) {
    return 'Tháng này bạn tiết kiệm được 8.630.000 ₫ (tăng 4,1%). Mình gợi ý giữ chi tiêu tuần này dưới 450.000 ₫ và ưu tiên nạp thêm vào Quỹ dự phòng nhé.';
  }
  if (value.includes('mua sắm')) {
    return 'Mục Mua sắm đang vượt 6% hạn mức (1.480.000 / 1.400.000 ₫). Bạn nên tạm dừng các khoản mua không thiết yếu trong 10 ngày tới.';
  }
  if (value.includes('chi') || value.includes('phân tích') || value.includes('tháng')) {
    return 'Trong tháng 12, tổng chi của bạn là 9.870.000 ₫. Ăn uống chiếm 32%, Di chuyển 18%, Mua sắm 15%, Hoá đơn 12% và Khác 23%. Mức chi đang tăng 12,4% so với tháng trước.';
  }
  if (value.includes('ví') || value.includes('số dư')) {
    return 'Tổng số dư 4 ví của bạn là 72.530.000 ₫. Vietcombank đang chiếm phần lớn, bạn có thể cân đối thêm sang Quỹ dự phòng.';
  }
  return 'Đã ghi nhận! Mình đang theo dõi dòng tiền và sẽ nhắc bạn nếu sắp chạm hạn mức chi tiêu.';
}

export default function AssistantScreen() {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const wallets = useWalletStore((s) => s.wallets);
  const fetchMyWallets = useWalletStore((s) => s.fetchMyWallets);
  const categories = useCategoryStore((s) => s.categories);
  const fetchAllCategories = useCategoryStore((s) => s.fetchAllCategories);
  const createTransaction = useTransactionStore((s) => s.createTransaction);

  const [messages, setMessages] = useState<Message[]>(INITIAL_MESSAGES);
  const [input, setInput] = useState('');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [quota, setQuota] = useState(INITIAL_QUOTA);
  const [scansLeft, setScansLeft] = useState(INITIAL_SCANS);
  const [savingDraft, setSavingDraft] = useState(false);

  useEffect(() => {
    void fetchMyWallets();
    void fetchAllCategories();
  }, [fetchMyWallets, fetchAllCategories]);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/profile');
  };

  const send = (text: string) => {
    const value = text.trim();
    if (!value) return;
    if (quota <= 0) {
      Alert.alert('Hết lượt trò chuyện', 'Bạn đã dùng hết lượt hỏi MoniQ AI trong tháng này.');
      return;
    }

    const userMessage: Message = {
      id: nextMessageId('u'),
      role: 'user',
      text: value,
    };

    const nextDraft = buildDraft(value, categories, wallets);
    const reply = nextDraft
      ? `Đã tạo bản nháp chi tiêu ${nextDraft.categoryName} ${formatVnd(nextDraft.amount)}. Bạn kiểm tra và bấm Xác nhận lưu nhé!`
      : replyFor(value);

    const assistantMessage: Message = {
      id: nextMessageId('a'),
      role: 'assistant',
      text: reply,
    };

    if (nextDraft) setDraft(nextDraft);
    setMessages((prev) => [...prev, userMessage, assistantMessage]);
    setQuota((prev) => Math.max(0, prev - 1));
    setInput('');
    requestAnimationFrame(() =>
      scrollRef.current?.scrollToEnd({ animated: true }),
    );
  };

  /**
   * Chưa có endpoint OCR hóa đơn và app chưa cài image-picker,
   * nên mô phỏng kết quả quét bằng dữ liệu mẫu cục bộ (đúng thiết kế).
   */
  const simulateReceiptScan = () => {
    if (scansLeft <= 0) {
      Alert.alert('Hết lượt quét', 'Bạn đã dùng hết 10 lượt quét hóa đơn trong tháng.');
      return;
    }

    const category = findCategory('ăn uống', categories);
    const wallet = findWallet('momo', wallets);

    setDraft({
      amount: 350000,
      categoryId: category?.id,
      categoryName: category?.name ?? 'Ăn uống',
      walletId: wallet?.id,
      walletName: wallet?.name ?? 'Ví MoMo',
      note: 'Hóa đơn quét bằng MoniQ AI',
    });
    setScansLeft((prev) => Math.max(0, prev - 1));
  };

  const clearDraft = () => setDraft(null);

  const confirmDraft = async () => {
    if (!draft || savingDraft) return;

    if (!draft.walletId || !draft.categoryId) {
      Alert.alert(
        'Chưa thể lưu',
        'Bạn cần có ít nhất một ví và một danh mục chi tiêu để lưu giao dịch này.',
      );
      return;
    }

    setSavingDraft(true);
    try {
      const ok = await createTransaction({
        walletId: draft.walletId,
        categoryId: draft.categoryId,
        amount: draft.amount,
        type: 'EXPENSE',
        note: draft.note,
      });
      if (!ok) return;
      setMessages((prev) => [
        ...prev,
        {
          id: nextMessageId('a'),
          role: 'assistant',
          text: `Đã lưu giao dịch ${draft.categoryName} ${formatVnd(draft.amount)}.`,
        },
      ]);
      setDraft(null);
      requestAnimationFrame(() =>
        scrollRef.current?.scrollToEnd({ animated: true }),
      );
    } finally {
      setSavingDraft(false);
    }
  };

  const resetChat = () => {
    setMessages(INITIAL_MESSAGES);
    setDraft(null);
    setInput('');
    setQuota(INITIAL_QUOTA);
    setScansLeft(INITIAL_SCANS);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header: back + tiêu đề + quota */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Quay lại"
            onPress={goBack}
            style={({ pressed }) => [styles.headerBtn, pressed && styles.pressed]}>
            <ArrowLeft size={20} color={colors.onSurface} strokeWidth={1.75} />
          </Pressable>
          <Text style={styles.headerTitle} numberOfLines={1}>
            Trợ lý MoniQ AI
          </Text>
        </View>

        <View style={styles.quotaBadge}>
          <Text style={styles.quotaText}>
            {quota}/{QUOTA_TOTAL} lượt
          </Text>
        </View>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {/* Giới thiệu + Làm mới */}
          <View style={styles.intro}>
            <Text style={styles.introText}>
              Tự động bóc tách giao dịch, quét hóa đơn &amp; cố vấn tài chính cá nhân
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Làm mới cuộc trò chuyện"
              onPress={resetChat}
              style={({ pressed }) => [styles.resetBtn, pressed && styles.pressed]}>
              <Text style={styles.resetText}>Làm mới</Text>
            </Pressable>
          </View>

          {/* Card 1: Quét hóa đơn */}
          <Card style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.cardHeaderLeft}>
                <View style={styles.iconSecondary}>
                  <QrCode size={20} color={colors.onSecondaryContainer} strokeWidth={1.75} />
                </View>
                <View style={styles.cardInfo}>
                  <Text style={styles.cardTitle}>Quét hóa đơn</Text>
                  <Text style={styles.cardSubtitle}>Tải ảnh hóa đơn để AI tự bóc tách</Text>
                </View>
              </View>
              <View style={styles.quotaChip}>
                <Text style={styles.quotaChipText}>{scansLeft}/10</Text>
              </View>
            </View>

            <View style={styles.dropzone}>
              <View style={styles.dropIcon}>
                <ImagePlus size={22} color={colors.primary} strokeWidth={1.75} />
              </View>
              <Text style={styles.dropLabel}>Chọn ảnh hóa đơn (JPG, PNG, WEBP)</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Chọn ảnh hóa đơn"
                onPress={simulateReceiptScan}
                style={({ pressed }) => [styles.scanBtn, pressed && styles.pressed]}>
                <Text style={styles.scanBtnText}>Chọn ảnh hóa đơn</Text>
              </Pressable>
            </View>
          </Card>

          {/* Card 2: Bản nháp giao dịch */}
          <Card style={styles.card}>
            {draft ? (
              <View style={styles.draftFilled}>
                <View style={styles.draftTop}>
                  <View style={styles.draftBadge}>
                    <Text style={styles.draftBadgeText}>Bản nháp từ AI</Text>
                  </View>
                  <Text style={styles.draftStatus}>Chờ xác nhận</Text>
                </View>

                <View style={styles.draftGrid}>
                  <View style={styles.draftCell}>
                    <Text style={styles.draftCellLabel}>Loại</Text>
                    <Text style={[styles.draftCellValue, styles.draftValueExpense]}>
                      Chi tiêu
                    </Text>
                  </View>
                  <View style={styles.draftCell}>
                    <Text style={styles.draftCellLabel}>Số tiền</Text>
                    <Text style={styles.draftCellValue}>{formatVnd(draft.amount)}</Text>
                  </View>
                  <View style={styles.draftCell}>
                    <Text style={styles.draftCellLabel}>Ví thanh toán</Text>
                    <Text style={styles.draftCellValue} numberOfLines={1}>
                      {draft.walletName}
                    </Text>
                  </View>
                  <View style={styles.draftCell}>
                    <Text style={styles.draftCellLabel}>Danh mục</Text>
                    <Text style={styles.draftCellValue} numberOfLines={1}>
                      {draft.categoryName}
                    </Text>
                  </View>
                </View>

                <View style={styles.draftActions}>
                  <Pressable
                    onPress={clearDraft}
                    style={({ pressed }) => [styles.draftCancel, pressed && styles.pressed]}>
                    <Text style={styles.draftCancelText}>Hủy</Text>
                  </Pressable>
                  <Pressable
                    disabled={savingDraft}
                    onPress={() => void confirmDraft()}
                    style={({ pressed }) => [
                      styles.draftConfirm,
                      savingDraft && styles.draftDisabled,
                      pressed && styles.pressed,
                    ]}>
                    <Text style={styles.draftConfirmText}>
                      {savingDraft ? 'Đang lưu...' : 'Xác nhận lưu'}
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <View style={styles.draftEmpty}>
                <View style={styles.draftEmptyIcon}>
                  <ReceiptText
                    size={20}
                    color={colors.onSurfaceVariant}
                    strokeWidth={1.75}
                  />
                </View>
                <Text style={styles.draftEmptyTitle}>Chưa có bản nháp giao dịch</Text>
                <Text style={styles.draftEmptyText}>
                  Quét ảnh hóa đơn ở trên hoặc nhắn cho MoniQ AI (ví dụ: &quot;Ăn trưa
                  55k&quot;) để tạo bản nháp.
                </Text>
              </View>
            )}
          </Card>

          {/* Card 3: Cố vấn tài chính */}
          <Card padded={false} style={styles.chatCard}>
            <View style={styles.chatHeader}>
              <View style={styles.chatHeaderLeft}>
                <View style={styles.chatAvatar}>
                  <Bot size={18} color={colors.onPrimary} strokeWidth={1.75} />
                </View>
                <View style={styles.chatInfo}>
                  <Text style={styles.chatTitle}>Cố vấn tài chính</Text>
                  <Text style={styles.chatSubtitle}>Sẵn sàng hỗ trợ</Text>
                </View>
              </View>
              <View style={styles.onlineBadge}>
                <Text style={styles.onlineText}>Trực tuyến</Text>
              </View>
            </View>

            <View style={styles.thread}>
              {messages.map((message) => {
                const isUser = message.role === 'user';
                return (
                  <View
                    key={message.id}
                    style={[styles.bubbleRow, isUser && styles.bubbleRowUser]}>
                    <View
                      style={[
                        styles.bubble,
                        isUser ? styles.bubbleUser : styles.bubbleAssistant,
                      ]}>
                      <Text
                        style={[styles.bubbleText, isUser && styles.bubbleTextUser]}>
                        {message.text}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>

            <View style={styles.inputBar}>
              <TextInput
                value={input}
                onChangeText={setInput}
                placeholder="Nhắn cho MoniQ AI..."
                placeholderTextColor={colors.faint}
                style={styles.input}
                returnKeyType="send"
                onSubmitEditing={() => send(input)}
                blurOnSubmit={false}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Gửi tin nhắn"
                disabled={!input.trim()}
                onPress={() => send(input)}
                style={({ pressed }) => [
                  styles.sendBtn,
                  !input.trim() && styles.sendDisabled,
                  pressed && styles.pressed,
                ]}>
                <Send size={20} color={colors.onPrimary} strokeWidth={1.75} />
              </Pressable>
            </View>
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
