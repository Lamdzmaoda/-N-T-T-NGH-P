// Màn hình Thông báo
import { router } from 'expo-router';
import {
  AlertTriangle,
  ArrowLeft,
  Banknote,
  BellOff,
  Bot,
  PiggyBank,
  Users,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card } from '@/components/ui/card';
import { IconChip } from '@/components/ui/icon-chip';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { notificationsStyles as styles } from '@/styles/notifications.styles';
import { colors, type Tone } from '@/theme/tokens';
import type { NotificationResponse, NotificationType } from '@/types/notification';

type Filter = 'all' | 'unread' | 'warning';

function atDay(dayOffset: number, hour: number, minute: number): string {
  const d = new Date();
  d.setDate(d.getDate() - dayOffset);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

/** Dữ liệu mẫu đúng file thiết kế, dùng khi backend trả danh sách rỗng. */
const FALLBACK: NotificationResponse[] = [
  {
    id: 'sample-1',
    title: 'Vượt hạn mức Mua sắm',
    message: 'Bạn đã chi 1.480.000 ₫ / 1.400.000 ₫ (106%) trong tháng 12.',
    type: 'BUDGET_EXCEEDED',
    isRead: false,
    createdAt: new Date(Date.now() - 10 * 60_000).toISOString(),
  },
  {
    id: 'sample-2',
    title: 'Biến động số dư Vietcombank',
    message: '+18.500.000 ₫ (Lương tháng 12) đã được ghi nhận tự động.',
    type: 'SYSTEM',
    isRead: false,
    createdAt: atDay(0, 9, 0),
  },
  {
    id: 'sample-3',
    title: 'Gợi ý từ MoniQ AI',
    message: 'Bạn tiết kiệm tốt hơn 12% so với tháng trước. Nạp thêm vào Quỹ dự phòng nhé!',
    type: 'CHAT_MESSAGE',
    isRead: true,
    createdAt: atDay(1, 18, 30),
  },
  {
    id: 'sample-4',
    title: 'Quỹ dự phòng đạt 85%',
    message: 'Còn 7.500.000 ₫ nữa là hoàn thành mục tiêu 50.000.000 ₫.',
    type: 'BUDGET_WARNING',
    isRead: true,
    createdAt: atDay(1, 14, 15),
  },
];

function visualFor(type: NotificationType): { icon: LucideIcon; tone: Tone } {
  switch (type) {
    case 'BUDGET_EXCEEDED':
      return { icon: AlertTriangle, tone: 'danger' };
    case 'BUDGET_WARNING':
      return { icon: PiggyBank, tone: 'warning' };
    case 'FRIEND_REQUEST':
    case 'GROUP_INVITATION':
    case 'GROUP_EXPENSE_ADDED':
      return { icon: Users, tone: 'purple' };
    case 'SETTLEMENT_REMINDER':
      return { icon: Banknote, tone: 'warning' };
    case 'CHAT_MESSAGE':
      return { icon: Bot, tone: 'purple' };
    default:
      return { icon: Banknote, tone: 'success' };
  }
}

function startOfDay(date: Date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function groupLabel(dateStr: string) {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'Khác';
  const today = startOfDay(new Date());
  const diff = Math.round((today.getTime() - startOfDay(d).getTime()) / 86_400_000);
  if (diff === 0) return 'Hôm nay';
  if (diff === 1) return 'Hôm qua';
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function timeLabel(dateStr: string) {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  const diff = Date.now() - d.getTime();
  if (diff >= 0 && diff < 60 * 60_000) {
    const minutes = Math.max(1, Math.round(diff / 60_000));
    return `${minutes} phút trước`;
  }
  const hhmm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return `${hhmm} · ${groupLabel(dateStr)}`;
}

export default function NotificationsScreen() {
  const notifications = useNotificationStore((s) => s.notifications);
  const unreadCount = useNotificationStore((s) => s.unreadCount);
  const fetchNotifications = useNotificationStore((s) => s.fetchNotifications);
  const markAsRead = useNotificationStore((s) => s.markAsRead);
  const markAllAsRead = useNotificationStore((s) => s.markAllAsRead);

  const [filter, setFilter] = useState<Filter>('all');
  // Khi backend rỗng, giữ dữ liệu mẫu trong state để thao tác đọc vẫn hoạt động.
  const [sample, setSample] = useState<NotificationResponse[]>(FALLBACK);

  useEffect(() => {
    void fetchNotifications();
  }, [fetchNotifications]);

  const usingSample = notifications.length === 0;
  const source = usingSample ? sample : notifications;

  const filtered = useMemo(() => {
    return source.filter((item) => {
      if (filter === 'unread') return !item.isRead;
      if (filter === 'warning') {
        return item.type === 'BUDGET_WARNING' || item.type === 'BUDGET_EXCEEDED';
      }
      return true;
    });
  }, [source, filter]);

  const groups = useMemo(() => {
    const map = new Map<string, NotificationResponse[]>();
    for (const item of filtered) {
      const key = groupLabel(item.createdAt);
      const list = map.get(key) ?? [];
      list.push(item);
      map.set(key, list);
    }
    return Array.from(map.entries());
  }, [filtered]);

  const unread = usingSample
    ? sample.filter((n) => !n.isRead).length
    : unreadCount;

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const onMarkRead = (item: NotificationResponse) => {
    if (item.isRead) return;
    if (usingSample) {
      setSample((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)),
      );
      return;
    }
    void markAsRead(item.id);
  };

  const onMarkAll = () => {
    if (unread === 0) return;
    if (usingSample) {
      setSample((prev) => prev.map((n) => ({ ...n, isRead: true })));
      return;
    }
    void markAllAsRead();
  };

  const filters: { key: Filter; label: string }[] = [
    { key: 'all', label: `Tất cả (${source.length})` },
    { key: 'unread', label: `Chưa đọc (${unread})` },
    { key: 'warning', label: 'Cảnh báo' },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header: back + tiêu đề + Đọc hết */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Quay lại"
            onPress={goBack}
            style={({ pressed }) => [styles.headerBtn, pressed && styles.pressed]}>
            <ArrowLeft size={20} color={colors.onSurface} strokeWidth={1.75} />
          </Pressable>
          <Text style={styles.headerTitle}>Thông báo</Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Đọc hết"
          disabled={unread === 0}
          onPress={onMarkAll}
          style={({ pressed }) => [styles.markAll, pressed && styles.pressed]}>
          <Text style={[styles.markAllText, unread === 0 && styles.markAllDisabled]}>
            Đọc hết
          </Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Chip lọc */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}>
          {filters.map((item) => {
            const active = filter === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => setFilter(item.key)}
                style={[styles.chip, active && styles.chipActive]}>
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {groups.length === 0 ? (
          <Card style={styles.emptyCard}>
            <IconChip icon={BellOff} tone="primary" size={48} style={styles.iconRound} />
            <Text style={styles.emptyTitle}>Không có thông báo nào</Text>
            <Text style={styles.emptyText}>
              Thông báo mới về giao dịch, ngân sách và trợ lý AI sẽ xuất hiện tại đây.
            </Text>
          </Card>
        ) : (
          groups.map(([label, items]) => (
            <View key={label} style={styles.group}>
              <Text style={styles.groupTitle}>{label}</Text>
              <Card padded={false} style={styles.groupCard}>
                {items.map((item, index) => {
                  const visual = visualFor(item.type);
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => onMarkRead(item)}
                      style={[
                        styles.row,
                        index === 0 && styles.rowFirst,
                        !item.isRead && styles.rowUnread,
                      ]}>
                      <IconChip icon={visual.icon} tone={visual.tone} style={styles.iconRound} />
                      <View style={styles.content}>
                        <View style={styles.titleRow}>
                          <Text style={styles.title} numberOfLines={1}>
                            {item.title}
                          </Text>
                          {!item.isRead ? (
                            <View style={styles.unreadDot} accessibilityLabel="Chưa đọc" />
                          ) : null}
                        </View>
                        <Text style={styles.message}>{item.message}</Text>
                        <Text style={styles.time}>{timeLabel(item.createdAt)}</Text>
                      </View>
                    </Pressable>
                  );
                })}
              </Card>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
