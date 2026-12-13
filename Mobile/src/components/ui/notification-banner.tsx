import { router, usePathname } from 'expo-router';
import { AlertTriangle, Bell } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BieuTuongTron } from '@/components/ui/bieu-tuong-tron';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { colors, radius, shadow, type } from '@/theme/tokens';
import type { NotificationResponse } from '@/types/notification';

/** Không hiện banner ở các màn xác thực. */
const HIDDEN_PATHS = ['/login', '/register', '/verify-otp'];

/** Số giây banner tự thu vào. */
const AUTO_HIDE_MS = 4500;

function toneFor(item: NotificationResponse): 'danger' | 'warning' | 'primary' {
  if (item.type === 'BUDGET_EXCEEDED') return 'danger';
  if (item.type === 'BUDGET_WARNING' || item.type === 'SETTLEMENT_REMINDER') return 'warning';
  return 'primary';
}

/**
 * Banner nhỏ trượt từ trên xuống mỗi khi WebSocket nhận thông báo mới,
 * tự thu vào sau vài giây. Chạm vào banner để mở danh sách thông báo.
 */
export function NotificationBanner() {
  const latest = useNotificationStore((s) => s.latestRealtime);
  const pathname = usePathname();
  const insets = useSafeAreaInsets();

  const [translateY] = useState(() => new Animated.Value(-160));
  /** seq của banner đã đóng — banner mới có seq khác sẽ tự hiện lại. */
  const [closedSeq, setClosedSeq] = useState<number | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const item = latest?.notification ?? null;
  const seq = latest?.seq ?? null;

  useEffect(() => {
    if (!latest) return;

    translateY.setValue(-160);
    Animated.spring(translateY, {
      toValue: 0,
      useNativeDriver: true,
      friction: 9,
      tension: 80,
    }).start();

    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => {
      Animated.timing(translateY, {
        toValue: -160,
        duration: 220,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) setClosedSeq(latest.seq);
      });
    }, AUTO_HIDE_MS);

    return () => {
      if (closeTimer.current) {
        clearTimeout(closeTimer.current);
        closeTimer.current = null;
      }
    };
  }, [latest, translateY]);

  const hidden =
    HIDDEN_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`)) ||
    !item ||
    seq === closedSeq;

  if (hidden || !item || seq === null) return null;

  const tone = toneFor(item);

  const onPress = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    Animated.timing(translateY, {
      toValue: -160,
      duration: 180,
      useNativeDriver: true,
    }).start(() => setClosedSeq(seq));
    router.push('/notifications');
  };

  return (
    <View style={[styles.overlay, { paddingTop: insets.top + 8 }]} pointerEvents="box-none">
      <Animated.View style={{ transform: [{ translateY }] }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Mở thông báo"
          onPress={onPress}
          style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
          <BieuTuongTron
            icon={tone === 'primary' ? Bell : AlertTriangle}
            tone={tone}
            size={36}
          />
          <View style={styles.body}>
            <Text style={styles.title} numberOfLines={1}>
              {item.title}
            </Text>
            <Text style={styles.message} numberOfLines={2}>
              {item.message}
            </Text>
          </View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    zIndex: 60,
    elevation: 60,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: 12,
    ...shadow.popover,
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  title: {
    ...type.titleSm,
    color: colors.onSurface,
  },
  message: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },
  pressed: {
    opacity: 0.9,
  },
});
