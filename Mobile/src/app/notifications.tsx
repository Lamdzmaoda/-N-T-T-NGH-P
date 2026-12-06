import { router } from 'expo-router';
import {
  AlertTriangle,
  Banknote,
  Bell,
  Bot,
  Users,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card } from '@/components/ui/card';
import { IconChip } from '@/components/ui/icon-chip';
import { ScreenHeader } from '@/components/ui/screen-header';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { notificationsStyles as styles } from '@/styles/notifications.styles';
import { type Tone } from '@/theme/tokens';
import type { NotificationResponse, NotificationType } from '@/types/notification';

type Filter = 'all' | 'unread' | 'warning';

const FALLBACK: NotificationResponse[] = [
  {
    id: 'n1',
    title: 'Vượt hạn mức Mua sắm',
    message: 'Bạn đã chi 1.480.000 ₫ / 1.400.000 ₫ (106%) trong tháng 12.',
    type: 'BUDGET_EXCEEDED',
    isRead: false,
    createdAt: new Date(Date.now() - 10 * 60_000).toISOString(),
  },
  {
    id: 'n2',
    title: 'Biến động số dư Vietcombank',
    message: '+18.500.000 ₫ (Lương tháng 12) đã được ghi nhận tự động.',
    type: 'SYSTEM',
    isRead: false,
    createdAt: new Date(new Date().setHours(9, 0, 0, 0)).toISOString(),
  },
  {
    id: 'n3',
    title: 'Gợi ý từ PFT AI',
    message: 'Bạn tiết kiệm tốt hơn 12% so với tháng trước. Nạp thêm vào Quỹ dự phòng nhé!',
    type: 'CHAT_MESSAGE',
    isRead: true,
    createdAt: new Date(new Date().setDate(new Date().getDate() - 1)).toISOString(),
  },
  {
    id: 'n4',
    title: 'Quỹ dự phòng đạt 85%',
    message: 'Còn 7.500.000 ₫ nữa là hoàn thành mục tiêu 50.000.000 ₫.',
    type: 'BUDGET_WARNING',
    isRead: true,
    createdAt: new Date(new Date().setDate(new Date().getDate() - 1)).toISOString(),
  },
];

function visualFor(type: NotificationType): { icon: LucideIcon; tone: Tone } {
  switch (type) {
    case 'BUDGET_EXCEEDED':
      return { icon: AlertTriangle, tone: 'danger' };
    case 'BUDGET_WARNING':
      return { icon: AlertTriangle, tone: 'warning' };
    case 'FRIEND_REQUEST':
    case 'GROUP_INVITATION':
    case 'GROUP_EXPENSE_ADDED':
      return { icon: Users, tone: 'purple' };
    case 'SETTLEMENT_REMINDER':
      return { icon: Banknote, tone: 'warning' };
    case 'CHAT_MESSAGE':
      return { icon: Bot, tone: 'purple' };
    default:
      return { icon: Bell, tone: 'primary' };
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
  const label = groupLabel(dateStr);
  if (label === 'Hôm nay' || label === 'Hôm qua') return `${hhmm} · ${label}`;
  return `${hhmm} · ${label}`;
}

export default function NotificationsScreen() {
  const notifications = useNotificationStore((s) => s.notifications);
  const unreadCount = useNotificationStore((s) => s.unreadCount);
  const fetchNotifications = useNotificationStore((s) => s.fetchNotifications);
  const markAsRead = useNotificationStore((s) => s.markAsRead);
  const markAllAsRead = useNotificationStore((s) => s.markAllAsRead);

  const [filter, setFilter] = useState<Filter>('all');

  useEffect(() => {
    void fetchNotifications();
  }, [fetchNotifications]);

  const source = notifications.length > 0 ? notifications : FALLBACK;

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

  const unread = notifications.length > 0 ? unreadCount : source.filter((n) => !n.isRead).length;

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const filters: { key: Filter; label: string }[] = [
    { key: 'all', label: `Tất cả (${source.length})` },
    { key: 'unread', label: `Chưa đọc (${unread})` },
    { key: 'warning', label: 'Cảnh báo' },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title="Thông báo"
        onBack={goBack}
        right={
          unread > 0 ? (
            <Pressable hitSlop={8} onPress={() => void markAllAsRead()}>
              <Text style={styles.markAll} numberOfLines={1}>
                Đọc tất cả
              </Text>
            </Pressable>
          ) : undefined
        }
      />

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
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
          <Text style={styles.empty}>Không có thông báo nào.</Text>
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
                      onPress={() => {
                        if (!item.isRead) void markAsRead(item.id);
                      }}
                      style={[
                        styles.row,
                        index === 0 && styles.rowFirst,
                        !item.isRead && styles.rowUnread,
                      ]}>
                      <IconChip icon={visual.icon} tone={visual.tone} />
                      <View style={styles.content}>
                        <View style={styles.titleRow}>
                          <Text style={styles.title} numberOfLines={1}>
                            {item.title}
                          </Text>
                          {!item.isRead ? <View style={styles.unreadDot} /> : null}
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
