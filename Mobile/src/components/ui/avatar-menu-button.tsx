import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { ChevronRight, LogOut, Mail, Phone, UserRound } from 'lucide-react-native';
import { useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuthStore } from '@/stores/useAuthStore';
import { colors, radius, shadow, type } from '@/theme/tokens';

type Props = {
  /** Đường kính avatar (mặc định 40). */
  size?: number;
  /** Style của nút avatar — dùng lại style avatar hiện có ở từng màn. */
  style?: StyleProp<ViewStyle>;
  /** Style chữ cái đầu khi chưa có ảnh đại diện. */
  textStyle?: StyleProp<TextStyle>;
};

/**
 * Avatar ở header: chạm vào sẽ bung một ô nhỏ hiển thị thông tin người dùng
 * (tên, tài khoản, email, số điện thoại) kèm lối tắt tới hồ sơ và đăng xuất.
 */
export function AvatarMenuButton({ size = 40, style, textStyle }: Props) {
  const user = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [open, setOpen] = useState(false);

  const displayName = user?.full_name?.trim() || user?.username || 'Người dùng';
  const initial = displayName.charAt(0).toUpperCase();
  const avatarUrl = user?.avatarUrl ?? null;
  const cardWidth = Math.min(300, width - 32);

  const go = (href: Href) => {
    setOpen(false);
    router.push(href);
  };

  const onLogout = () => {
    setOpen(false);
    Alert.alert('Đăng xuất', 'Bạn có chắc muốn đăng xuất khỏi MoniQ?', [
      { text: 'Huỷ', style: 'cancel' },
      {
        text: 'Đăng xuất',
        style: 'destructive',
        onPress: async () => {
          await signOut();
          router.replace('/login');
        },
      },
    ]);
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Thông tin người dùng"
        onPress={() => setOpen(true)}
        style={({ pressed }) => [
          style,
          { width: size, height: size },
          pressed && styles.pressed,
        ]}>
        {avatarUrl ? (
          <Image
            source={avatarUrl}
            style={{ width: size, height: size, borderRadius: size / 2 }}
            contentFit="cover"
          />
        ) : (
          <Text style={textStyle}>{initial}</Text>
        )}
      </Pressable>

      <Modal
        transparent
        visible={open}
        animationType="fade"
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={() => setOpen(false)}>
        <View style={styles.root}>
          <Pressable
            accessibilityLabel="Đóng thông tin người dùng"
            onPress={() => setOpen(false)}
            style={styles.backdrop}
          />

          <View style={[styles.card, { width: cardWidth, top: insets.top + size + 34 }]}>
            <View style={styles.cardHeader}>
              <View style={styles.bigAvatar}>
                {avatarUrl ? (
                  <Image
                    source={avatarUrl}
                    style={styles.bigAvatarImage}
                    contentFit="cover"
                  />
                ) : (
                  <Text style={styles.bigAvatarText}>{initial}</Text>
                )}
              </View>
              <View style={styles.identity}>
                <Text style={styles.name} numberOfLines={1}>
                  {displayName}
                </Text>
                {user?.username ? (
                  <Text style={styles.handle} numberOfLines={1}>
                    @{user.username}
                  </Text>
                ) : null}
              </View>
            </View>

            <View style={styles.infoList}>
              <View style={styles.infoRow}>
                <Mail size={15} color={colors.onSurfaceVariant} strokeWidth={1.75} />
                <Text style={styles.infoText} numberOfLines={1}>
                  {user?.email || 'Chưa cập nhật email'}
                </Text>
              </View>
              {user?.phone ? (
                <View style={styles.infoRow}>
                  <Phone size={15} color={colors.onSurfaceVariant} strokeWidth={1.75} />
                  <Text style={styles.infoText} numberOfLines={1}>
                    {user.phone}
                  </Text>
                </View>
              ) : null}
            </View>

            <View style={styles.divider} />

            <Pressable
              accessibilityRole="button"
              onPress={() => go('/personal-info')}
              style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
              <UserRound size={18} color={colors.primary} strokeWidth={1.75} />
              <Text style={styles.actionText}>Thông tin cá nhân</Text>
              <ChevronRight size={18} color={colors.onSurfaceVariant} strokeWidth={1.75} />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={onLogout}
              style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
              <LogOut size={18} color={colors.error} strokeWidth={1.75} />
              <Text style={[styles.actionText, styles.logoutText]}>Đăng xuất</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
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
  card: {
    position: 'absolute',
    left: 16,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: 16,
    gap: 12,
    ...shadow.popover,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  bigAvatar: {
    width: 48,
    height: 48,
    borderRadius: radius.full,
    backgroundColor: colors.secondaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    flexShrink: 0,
  },
  bigAvatarImage: {
    width: 48,
    height: 48,
    borderRadius: radius.full,
  },
  bigAvatarText: {
    ...type.titleLg,
    color: colors.onSecondaryContainer,
  },
  identity: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  name: {
    ...type.titleMd,
    color: colors.onSurface,
  },
  handle: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },
  infoList: {
    gap: 8,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoText: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
    flex: 1,
    minWidth: 0,
  },
  divider: {
    height: 1,
    backgroundColor: colors.outlineVariant,
  },
  action: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: radius.DEFAULT,
    paddingHorizontal: 8,
    backgroundColor: colors.surfaceContainerLow,
  },
  actionText: {
    ...type.labelLg,
    color: colors.onSurface,
    flex: 1,
  },
  logoutText: {
    color: colors.error,
  },
  pressed: {
    opacity: 0.85,
  },
});
