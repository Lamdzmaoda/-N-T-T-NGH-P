import {
  AlertTriangle,
  Banknote,
  Bell,
  Bot,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BieuTuongTron } from '@/components/ui/bieu-tuong-tron';
import { colors, radius, shadow, type } from '@/theme/tokens';
import type { NotificationResponse, NotificationType } from '@/types/notification';

type Props = {
  visible: boolean;
  onClose: () => void;
  items: NotificationResponse[];
  unread: number;
  onViewAll: () => void;
  onItemPress?: (item: NotificationResponse) => void;
};

function visualFor(kind: NotificationType): { icon: LucideIcon; tone: 'danger' | 'warning' | 'purple' | 'primary' } {
  switch (kind) {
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

function thoiGian(dateStr: string) {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '';
  const diff = Date.now() - date.getTime();
  if (diff >= 0 && diff < 60 * 60_000) {
    return `${Math.max(1, Math.round(diff / 60_000))} phút trước`;
  }
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

/** Ngăn kéo thông báo trượt từ cạnh phải giống bản HTML. */
export function NganKeoThongBao({ visible, onClose, items, unread, onViewAll, onItemPress }: Props) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [translateX] = useState(() => new Animated.Value(420));

  useEffect(() => {
    if (visible) {
      translateX.setValue(420);
      Animated.timing(translateX, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, translateX]);

  const close = () => {
    Animated.timing(translateX, {
      toValue: 420,
      duration: 180,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) onClose();
    });
  };

  const panelWidth = Math.min(312, width - 32);
  const preview = items.slice(0, 3);

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={close}>
      <View style={styles.root}>
        <Pressable accessibilityLabel="Đóng thông báo" onPress={close} style={styles.backdrop} />

        <Animated.View
          style={[
            styles.panel,
            {
              width: panelWidth,
              top: insets.top + 16,
              right: 16,
              maxHeight: height - insets.top - 32,
              transform: [{ translateX }],
            },
          ]}>
          <View style={styles.handleWrap}>
            <View style={styles.handle} />
          </View>

          <View style={styles.content}>
            <View style={styles.header}>
              <View style={styles.headerLeft}>
                <Text style={styles.headerTitle}>Thông báo</Text>
                {unread > 0 ? (
                  <View style={styles.countPill}>
                    <Text style={styles.countText}>{unread} mới</Text>
                  </View>
                ) : null}
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Đóng thông báo"
                onPress={close}
                style={styles.closeBtn}>
                <X size={18} color={colors.onSurfaceVariant} strokeWidth={1.75} />
              </Pressable>
            </View>

            <ScrollView
              style={styles.list}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}>
              {preview.length === 0 ? (
                <Text style={styles.empty}>Bạn chưa có thông báo nào.</Text>
              ) : (
                preview.map((item) => {
                  const visual = visualFor(item.type);
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => {
                        onItemPress?.(item);
                        close();
                      }}
                      style={({ pressed }) => [
                        styles.item,
                        !item.isRead && styles.itemUnread,
                        pressed && styles.pressed,
                      ]}>
                      <BieuTuongTron icon={visual.icon} tone={visual.tone} size={32} />
                      <View style={styles.itemInfo}>
                        <Text style={styles.itemTitle} numberOfLines={2}>
                          {item.title}
                        </Text>
                        <Text style={styles.itemMessage} numberOfLines={2}>
                          {item.message}
                        </Text>
                        <Text style={styles.itemTime}>{thoiGian(item.createdAt)}</Text>
                      </View>
                    </Pressable>
                  );
                })
              )}
            </ScrollView>

            <Pressable
              accessibilityRole="button"
              onPress={() => {
                close();
                onViewAll();
              }}
              style={({ pressed }) => [styles.viewAll, pressed && styles.pressed]}>
              <Text style={styles.viewAllText}>Xem tất cả thông báo</Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.overlay,
  },
  panel: {
    position: 'absolute',
    bottom: 16,
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    overflow: 'hidden',
    ...shadow.popover,
  },
  handleWrap: {
    width: 20,
    backgroundColor: colors.surfaceContainerLow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  handle: {
    width: 4,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: 'rgba(123,116,133,0.5)',
  },
  content: {
    flex: 1,
    padding: 16,
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
    minWidth: 0,
  },
  headerTitle: {
    ...type.titleMd,
    color: colors.onSurface,
  },
  countPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: colors.errorContainer,
  },
  countText: {
    ...type.labelSm,
    color: colors.onErrorContainer,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    flexGrow: 0,
  },
  listContent: {
    gap: 8,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 8,
    borderRadius: radius.DEFAULT,
    backgroundColor: colors.surfaceContainerLow,
  },
  itemUnread: {
    backgroundColor: colors.surfaceContainerLow,
  },
  itemInfo: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  itemTitle: {
    ...type.titleSm,
    color: colors.onSurface,
  },
  itemMessage: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },
  itemTime: {
    ...type.labelSm,
    color: colors.onSurfaceVariant,
  },
  empty: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
    textAlign: 'center',
    paddingVertical: 12,
  },
  viewAll: {
    minHeight: 44,
    borderRadius: radius.full,
    backgroundColor: colors.secondaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  viewAllText: {
    ...type.labelMd,
    color: colors.onSecondaryContainer,
  },
  pressed: {
    opacity: 0.85,
  },
});
