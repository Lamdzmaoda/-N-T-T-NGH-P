import { Bell } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, type } from '@/theme/tokens';

type Props = {
  title: string;
  /** Chữ cái đầu của tên người dùng. */
  initial?: string;
  unread?: boolean;
  onAvatarPress?: () => void;
  onBellPress?: () => void;
};

/** App bar 56px: avatar trái, tiêu đề giữa, chuông phải. */
export function AppBar({ title, initial = 'N', unread = false, onAvatarPress, onBellPress }: Props) {
  return (
    <View style={styles.bar}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Thông tin cá nhân"
        onPress={onAvatarPress}
        style={({ pressed }) => [styles.avatar, pressed && styles.pressed]}>
        <Text style={styles.avatarText}>{initial}</Text>
      </Pressable>

      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Thông báo"
        onPress={onBellPress}
        style={({ pressed }) => [styles.bell, pressed && styles.pressed]}>
        <Bell size={20} color={colors.onSurface} strokeWidth={1.75} />
        {unread ? <View style={styles.dot} /> : null}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: radius.control,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primaryTint,
    borderWidth: 1,
    borderColor: 'rgba(37,99,235,0.20)',
  },
  avatarText: {
    ...type.labelMd,
    color: colors.primaryDark,
  },
  title: {
    ...type.titleSm,
    color: colors.onSurface,
    flex: 1,
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  bell: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.danger,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
});
