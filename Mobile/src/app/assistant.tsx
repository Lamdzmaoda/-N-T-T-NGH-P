import { router } from 'expo-router';
import { ArrowLeft, Bot, Send } from 'lucide-react-native';
import { useRef, useState, type ComponentRef } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuthStore } from '@/stores/useAuthStore';
import { assistantStyles as styles } from '@/styles/assistant.styles';
import { colors } from '@/theme/tokens';

type Message = {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  time: string;
};

const QUICK_PROMPTS = ['Phân tích tháng 12', 'Gợi ý tiết kiệm', 'Tổng chi tháng này'];

function nowTime() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

let messageSeq = 0;
function nextMessageId(prefix: 'u' | 'a') {
  messageSeq += 1;
  return `${prefix}-${messageSeq}`;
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
  const user = useAuthStore((s) => s.user);
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const firstName = (user?.full_name ?? 'Nam').trim().split(' ').pop() ?? 'Nam';

  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'm1',
      role: 'assistant',
      text: `Chào ${firstName}! Mục Mua sắm đang vượt 6% hạn mức tháng 12. Bạn muốn mình phân tích hay gợi ý cắt giảm?`,
      time: nowTime(),
    },
    {
      id: 'm2',
      role: 'user',
      text: 'Phân tích giúp mình tuần này nhé',
      time: nowTime(),
    },
    {
      id: 'm3',
      role: 'assistant',
      text: 'Tuần này bạn có 4 giao dịch ăn uống, tổng 625.000 ₫ (giảm 10% so với tuần trước). Chi tiêu đang trong tầm kiểm soát, chỉ cần chú ý mục Mua sắm.',
      time: nowTime(),
    },
  ]);

  const send = (text: string) => {
    const value = text.trim();
    if (!value) return;
    const stamp = nowTime();
    const userMessage: Message = {
      id: nextMessageId('u'),
      role: 'user',
      text: value,
      time: stamp,
    };
    const assistantMessage: Message = {
      id: nextMessageId('a'),
      role: 'assistant',
      text: replyFor(value),
      time: stamp,
    };
    setMessages((prev) => [...prev, userMessage, assistantMessage]);
    setInput('');
  };

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Quay lại"
          onPress={goBack}
          style={styles.backBtn}>
          <ArrowLeft size={20} color={colors.onSurface} strokeWidth={1.75} />
        </Pressable>

        <View style={styles.botAvatar}>
          <Bot size={20} color={colors.onPrimary} strokeWidth={1.75} />
        </View>

        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>Trợ lý PFT AI</Text>
          <Text style={styles.headerSubtitle}>Trực tuyến • Sẵn sàng hỗ trợ</Text>
        </View>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.scroll}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
          showsVerticalScrollIndicator={false}>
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
                  <Text style={[styles.bubbleText, isUser && styles.bubbleTextUser]}>
                    {message.text}
                  </Text>
                  <Text style={[styles.bubbleTime, isUser && styles.bubbleTimeUser]}>
                    {message.time}
                  </Text>
                </View>
              </View>
            );
          })}

          <View style={styles.quickRow}>
            {QUICK_PROMPTS.map((prompt) => (
              <Pressable
                key={prompt}
                onPress={() => send(prompt)}
                style={({ pressed }) => [styles.quickChip, pressed && styles.pressed]}>
                <Text style={styles.quickChipText}>{prompt}</Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>

        <View style={[styles.inputBar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder="Nhắn cho PFT AI..."
            placeholderTextColor={colors.muted}
            style={styles.input}
            multiline
            onSubmitEditing={() => send(input)}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Gửi"
            onPress={() => send(input)}
            style={({ pressed }) => [styles.sendBtn, pressed && styles.pressed]}>
            <Send size={18} color={colors.onPrimary} strokeWidth={1.75} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
