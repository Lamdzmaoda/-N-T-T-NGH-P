// Màn hình Nhóm cộng đồng
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Bell, MessageSquareText, PiggyBank, Users } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AvatarMenuButton } from '@/components/ui/avatar-menu-button';
import { Card } from '@/components/ui/card';
import { IconChip } from '@/components/ui/icon-chip';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { colors, radius, shadow, type } from '@/theme/tokens';

/**
 * Trang Nhóm & Cộng đồng (khung giao diện chờ để phát triển tính năng chi tiết sau).
 */
export default function CommunityScreen() {
  const unreadCount = useNotificationStore((s) => s.unreadCount);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <AvatarMenuButton />
            <Text style={styles.headerTitle} numberOfLines={1}>
              Cộng đồng
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Thông báo"
            onPress={() => router.push('/notifications')}
            style={({ pressed }) => [styles.bell, pressed && styles.pressed]}>
            <Bell size={22} color={colors.onSurface} strokeWidth={1.75} />
            {unreadCount > 0 ? <View style={styles.bellDot} /> : null}
          </Pressable>
        </View>

        <View style={styles.main}>
          <LinearGradient
            colors={[colors.primary, colors.primaryContainer]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.hero}>
            <View style={styles.heroTop}>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>Sắp ra mắt</Text>
              </View>
            </View>
            <Text style={styles.heroTitle}>Nhóm &amp; Cộng đồng MoniQ</Text>
            <Text style={styles.heroSubtitle}>
              Không gian lập quỹ chung, chia tiền nhóm và trao đổi kinh nghiệm quản lý tài chính.
            </Text>
          </LinearGradient>

          <Card style={styles.card}>
            <View style={styles.row}>
              <IconChip icon={Users} tone="primary" size={44} />
              <View style={styles.rowBody}>
                <Text style={styles.rowTitle}>Nhóm chi tiêu chung</Text>
                <Text style={styles.rowDesc}>
                  Chia sẻ hóa đơn, theo dõi công nợ cùng bạn bè và gia đình.
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.row}>
              <IconChip icon={PiggyBank} tone="success" size={44} />
              <View style={styles.rowBody}>
                <Text style={styles.rowTitle}>Thử thách tiết kiệm</Text>
                <Text style={styles.rowDesc}>
                  Tham gia mục tiêu tiết kiệm định kỳ cùng cộng đồng MoniQ.
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.row}>
              <IconChip icon={MessageSquareText} tone="warning" size={44} />
              <View style={styles.rowBody}>
                <Text style={styles.rowTitle}>Diễn đàn chia sẻ</Text>
                <Text style={styles.rowDesc}>
                  Trao đổi mẹo tối ưu dòng tiền và kiểm soát ngân sách hàng tháng.
                </Text>
              </View>
            </View>
          </Card>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 28,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingBottom: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    minWidth: 0,
  },
  headerTitle: {
    ...type.headlineMd,
    color: colors.onSurface,
    flexShrink: 1,
  },
  bell: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.header,
  },
  bellDot: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.error,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.97 }],
  },
  main: {
    gap: 20,
  },
  hero: {
    borderRadius: radius.card,
    padding: 20,
    gap: 10,
    ...shadow.hero,
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: colors.whiteSoft,
  },
  badgeText: {
    ...type.labelSm,
    color: colors.onPrimary,
  },
  heroTitle: {
    ...type.headlineMd,
    color: colors.onPrimary,
  },
  heroSubtitle: {
    ...type.bodyMd,
    color: colors.onPrimaryContainer,
  },
  card: {
    gap: 14,
    padding: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rowBody: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    ...type.titleSm,
    color: colors.onSurface,
  },
  rowDesc: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },
  divider: {
    height: 1,
    backgroundColor: colors.outlineVariant,
  },
});
