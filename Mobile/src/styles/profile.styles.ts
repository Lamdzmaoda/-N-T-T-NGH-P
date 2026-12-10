import { StyleSheet } from 'react-native';

import { colors, radius, shadow, type } from '@/theme/tokens';

export const profileStyles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 12,
  },
  headerTitle: {
    ...type.headlineMd,
    color: colors.onSurface,
  },
  headerBell: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    ...shadow.header,
  },
  bellDot: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.error,
  },

  scroll: {
    paddingHorizontal: 16,
    gap: 20,
    paddingBottom: 28,
  },

  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.secondaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    flexShrink: 0,
  },
  avatarImage: {
    width: 44,
    height: 44,
  },
  avatarText: {
    ...type.titleMd,
    color: colors.onSecondaryContainer,
  },
  identity: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  name: {
    ...type.titleMd,
    color: colors.onSurface,
  },
  email: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },
  identityRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 0,
  },
  proBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radius.badge,
    backgroundColor: colors.secondaryContainer,
  },
  proBadgeText: {
    ...type.labelSm,
    color: colors.onSecondaryContainer,
  },

  tipCard: {
    backgroundColor: colors.surfaceContainer,
    borderRadius: radius.card,
    padding: 16,
    gap: 8,
  },
  tipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tipTitle: {
    ...type.titleSm,
    color: colors.primary,
  },
  tipText: {
    ...type.bodySm,
    color: colors.onSurface,
  },
  tipLink: {
    ...type.labelMd,
    color: colors.primary,
    alignSelf: 'flex-start',
    paddingVertical: 2,
  },

  section: {
    gap: 8,
  },
  sectionLabel: {
    ...type.labelMd,
    color: colors.onSurfaceVariant,
    textTransform: 'uppercase',
    paddingHorizontal: 4,
  },
  menuCard: {
    paddingVertical: 0,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 44,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  rowDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  menuInfo: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  menuText: {
    ...type.titleSm,
    color: colors.onSurface,
  },
  menuHint: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },
  pill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.badge,
    backgroundColor: colors.secondaryContainer,
  },
  pillText: {
    ...type.labelSm,
    color: colors.onSecondaryContainer,
  },
  unreadPill: {
    minWidth: 22,
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.badge,
    backgroundColor: colors.errorContainer,
  },
  unreadPillText: {
    ...type.labelSm,
    color: colors.onErrorContainer,
  },

  logout: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    borderRadius: radius.full,
    backgroundColor: colors.errorContainer,
  },
  logoutText: {
    ...type.labelLg,
    color: colors.onErrorContainer,
  },

  pressed: {
    opacity: 0.92,
    transform: [{ scale: 0.98 }],
  },
});
