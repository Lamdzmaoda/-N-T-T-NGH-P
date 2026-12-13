import { Bell } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, shadow, type } from '@/theme/tokens';

type Props = {
  title: string;
  subtitle?: string;
  /** Chữ cái đầu của tên người dùng. */
  initial?: string;
  unread?: boolean;
  onAvatarPress?: () => void;
  onBellPress?: () => void;
};

/** Header trang chính: avatar + lời chào/tiêu đề + chuông thông báo. */
export function ThanhDauTrang({
  title,
  subtitle,
  initial = 'N',
  unread = false,
  onAvatarPress,
  onBellPress,
}: Props) {
  return (
    <View style={styles.bar}>
      <View style={styles.left}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Thông tin cá nhân"
          disabled={!onAvatarPress}
          onPress={onAvatarPress}
          style={({ pressed }) => [styles.avatar, pressed && styles.pressed]}>
          <Text style={styles.avatarText}>{initial}</Text>
        </Pressable>

        <View style={styles.info}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={unread ? 'Thông báo chưa đọc' : 'Thông báo'}
        disabled={!onBellPress}
        onPress={onBellPress}
        style={({ pressed }) => [styles.bell, pressed && styles.pressed]}>
        <Bell size={22} color={colors.onSurface} strokeWidth={1.75} />
        {unread ? <View style={styles.dot} /> : null}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 12,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    minWidth: 0,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.secondaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  avatarText: {
    ...type.titleMd,
    color: colors.onSecondaryContainer,
  },
  info: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    ...type.titleMd,
    color: colors.onSurface,
  },
  subtitle: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },
  bell: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    ...shadow.header,
  },
  dot: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.error,
  },
  pressed: {
    opacity: 0.87,
    transform: [{ scale: 0.96 }],
  },
});
