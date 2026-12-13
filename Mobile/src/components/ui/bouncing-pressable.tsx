import { useRef, type ReactNode } from 'react';
import {
  Animated,
  Pressable,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

type Props = Omit<PressableProps, 'style' | 'children'> & {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  /** Tỉ lệ thu nhỏ khi nhấn (mặc định 0.95). */
  scaleTo?: number;
  /** Độ mờ khi nhấn (mặc định 0.88). */
  activeOpacity?: number;
  /** Màu hiệu ứng gợn sóng trên Android. */
  rippleColor?: string;
};

/**
 * Nút bấm có hiệu ứng nhún lò xo (spring) và gợn sóng khi chạm vào chức năng.
 */
export function BouncingPressable({
  children,
  style,
  containerStyle,
  scaleTo = 0.95,
  activeOpacity = 0.88,
  rippleColor = 'rgba(15, 118, 110, 0.14)',
  disabled,
  onPressIn,
  onPressOut,
  android_ripple,
  ...rest
}: Props) {
  const anim = useRef(new Animated.Value(0)).current;

  const handlePressIn = (e: GestureResponderEvent) => {
    Animated.spring(anim, {
      toValue: 1,
      speed: 45,
      bounciness: 6,
      useNativeDriver: true,
    }).start();
    onPressIn?.(e);
  };

  const handlePressOut = (e: GestureResponderEvent) => {
    Animated.spring(anim, {
      toValue: 0,
      speed: 32,
      bounciness: 8,
      useNativeDriver: true,
    }).start();
    onPressOut?.(e);
  };

  const scale = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, scaleTo],
  });

  const opacity = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, activeOpacity],
  });

  return (
    <Animated.View style={[containerStyle, { transform: [{ scale }], opacity }]}>
      <Pressable
        disabled={disabled}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        android_ripple={
          disabled ? undefined : (android_ripple ?? { color: rippleColor, borderless: false })
        }
        style={style}
        {...rest}>
        {children}
      </Pressable>
    </Animated.View>
  );
}
