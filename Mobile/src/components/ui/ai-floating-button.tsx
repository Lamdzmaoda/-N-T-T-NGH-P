import { LinearGradient } from 'expo-linear-gradient';
import { router, usePathname } from 'expo-router';
import { Sparkles } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuthStore } from '@/stores/useAuthStore';
import { colors, radius, shadow } from '@/theme/tokens';

const SIZE = 60;
const MARGIN = 12;
/** Khoảng cách mặc định phía trên thanh tab để nút không che điều hướng. */
const TAB_BAR_OFFSET = 100;

/** Ẩn nút AI ở các màn xác thực và chính màn trợ lý để tránh trùng lặp. */
const HIDDEN_PATHS = ['/login', '/register', '/verify-otp', '/assistant'];

/** Ghi nhớ vị trí giữa các lần component bị remount (fast refresh / điều hướng). */
let savedPosition: { x: number; y: number } | null = null;

/**
 * Nút trợ lý PFT AI nổi trên toàn ứng dụng.
 * - Kéo thả tự do trong màn hình (tự giới hạn trong vùng an toàn, bám mép trái/phải).
 * - Chạm (không kéo) để mở màn Trợ lý PFT AI.
 */
export function AIFloatingButton() {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const token = useAuthStore((s) => s.token);

  const [translateX] = useState(() => new Animated.Value(0));
  const [translateY] = useState(() => new Animated.Value(0));
  const [bounds, setBounds] = useState({ width: 0, height: 0 });

  const position = useRef({ x: 0, y: 0 });
  const startPosition = useRef({ x: 0, y: 0 });
  const startTouch = useRef({ x: 0, y: 0 });
  const dragged = useRef(0);
  const placed = useRef(false);

  const maxX = Math.max(MARGIN, bounds.width - SIZE - MARGIN);
  const maxY = Math.max(
    insets.top + MARGIN,
    bounds.height - insets.bottom - SIZE - MARGIN,
  );

  const moveTo = (x: number, y: number) => {
    translateX.setValue(x);
    translateY.setValue(y);
  };

  const clamp = (x: number, y: number) => ({
    x: Math.min(Math.max(MARGIN, x), maxX),
    y: Math.min(Math.max(insets.top + MARGIN, y), maxY),
  });

  const handleLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (width > 0 && height > 0) setBounds({ width, height });
  };

  // Đặt nút lần đầu: dùng lại vị trí đã lưu, nếu chưa có thì ở góc phải trên thanh tab.
  useEffect(() => {
    if (placed.current || bounds.width === 0 || bounds.height === 0) return;

    const defaultPosition = {
      x: bounds.width - SIZE - 20,
      y: bounds.height - insets.bottom - SIZE - TAB_BAR_OFFSET,
    };
    const initial = savedPosition ?? defaultPosition;
    const next = clamp(initial.x, initial.y);

    position.current = next;
    moveTo(next.x, next.y);
    placed.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bounds.width, bounds.height, insets.bottom]);

  // Khi xoay màn hình / đổi kích thước, giữ nút trong khung nhìn.
  useEffect(() => {
    if (!placed.current || bounds.width === 0) return;
    const next = clamp(position.current.x, position.current.y);
    position.current = next;
    moveTo(next.x, next.y);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bounds.width, bounds.height, insets.top, insets.bottom]);

  const handleGrant = (event: GestureResponderEvent) => {
    startPosition.current = position.current;
    startTouch.current = {
      x: event.nativeEvent.pageX,
      y: event.nativeEvent.pageY,
    };
    dragged.current = 0;
  };

  const handleMove = (event: GestureResponderEvent) => {
    const dx = event.nativeEvent.pageX - startTouch.current.x;
    const dy = event.nativeEvent.pageY - startTouch.current.y;
    dragged.current = Math.max(dragged.current, Math.hypot(dx, dy));
    moveTo(startPosition.current.x + dx, startPosition.current.y + dy);
  };

  const handleRelease = (event: GestureResponderEvent) => {
    const dx = event.nativeEvent.pageX - startTouch.current.x;
    const dy = event.nativeEvent.pageY - startTouch.current.y;
    const released = startPosition.current.x + dx;
    // Bám vào mép trái/phải gần nhất để nút không che nội dung ở giữa màn hình.
    const snappedX = released + SIZE / 2 < bounds.width / 2 ? MARGIN : maxX;
    const next = clamp(snappedX, startPosition.current.y + dy);
    position.current = next;
    savedPosition = next;
    Animated.parallel([
      Animated.spring(translateX, {
        toValue: next.x,
        useNativeDriver: false,
        friction: 7,
        tension: 70,
      }),
      Animated.spring(translateY, {
        toValue: next.y,
        useNativeDriver: false,
        friction: 7,
        tension: 70,
      }),
    ]).start();

    // Chạm nhẹ (không kéo) thì mở trợ lý.
    if (dragged.current < 8) router.push('/assistant');
  };

  const hidden =
    pathname.startsWith('/admin') ||
    HIDDEN_PATHS.some(
      (path) => pathname === path || pathname.startsWith(`${path}/`),
    );
  if (!token || hidden) return null;

  return (
    <View style={styles.overlay} pointerEvents="box-none" onLayout={handleLayout}>
      <Animated.View
        accessibilityRole="button"
        accessibilityLabel="Mở trợ lý MoniQ AI"
        accessibilityHint="Kéo để di chuyển, chạm để mở trợ lý"
        style={[styles.bubble, { transform: [{ translateX }, { translateY }] }]}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={handleGrant}
        onResponderMove={handleMove}
        onResponderRelease={handleRelease}
        onResponderTerminationRequest={() => false}>
        <LinearGradient
          colors={[colors.primary, colors.primaryContainer]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradient}>
          <Sparkles size={20} color={colors.onPrimary} strokeWidth={1.9} />
          <Text style={styles.label}>AI</Text>
        </LinearGradient>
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
    bottom: 0,
    zIndex: 50,
    elevation: 50,
  },
  bubble: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: SIZE,
    height: SIZE,
    borderRadius: radius.full,
    ...shadow.hero,
  },
  gradient: {
    flex: 1,
    borderRadius: radius.full,
    borderWidth: 2,
    borderColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
  },
  label: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    lineHeight: 12,
    letterSpacing: 0.5,
    color: colors.onPrimary,
  },
});
