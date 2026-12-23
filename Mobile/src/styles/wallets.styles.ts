import { StyleSheet } from 'react-native';

import { colors, radius, shadow, type } from '@/theme/tokens';

/** Style màn Ví của tôi — bám sát file thiết kế timo_style_v_h_ti_n.html. */
export const walletsStyles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 28,
  },

  /* ===== Header: avatar + tiêu đề + chuông ===== */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingBottom: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    minWidth: 0,
  },
  avatar: {
    width: 40,
    height: 40,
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

  /* ===== Nội dung ===== */
  main: {
    gap: 20,
  },

  /* ===== Hero: Tổng số dư ===== */
  summary: {
    borderRadius: radius.card,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    ...shadow.hero,
  },
  summaryInfo: {
    gap: 4,
    flexShrink: 1,
    minWidth: 0,
  },
  summaryLabel: {
    ...type.labelMd,
    color: colors.onPrimaryContainer,
  },
  summaryValue: {
    ...type.displaySm,
    color: colors.onPrimary,
  },
  summaryBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: colors.whiteSoft,
    flexShrink: 0,
  },
  summaryBadgeText: {
    ...type.labelSm,
    color: colors.onPrimary,
  },

  /* ===== Danh sách ví ===== */
  list: {
    gap: 12,
  },
  card: {
    gap: 12,
    padding: 16,
    borderWidth: 0,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexShrink: 1,
    minWidth: 0,
  },
  identityText: {
    gap: 2,
    flexShrink: 1,
    minWidth: 0,
  },
  name: {
    ...type.titleMd,
    color: colors.onSurface,
  },
  typeLabel: {
    ...type.labelSm,
  },
  includePill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: colors.secondaryContainer,
    flexShrink: 0,
  },
  includePillText: {
    ...type.labelSm,
    color: colors.onSecondaryContainer,
  },

  amount: {
    ...type.displaySm,
    color: colors.onSurface,
  },

  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  footerText: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },
  statusText: {
    ...type.labelSm,
    color: colors.success,
  },

  /* ===== Nút thêm ví ===== */
  addButton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.secondaryContainer,
    borderRadius: radius.full,
    paddingHorizontal: 20,
  },
  addButtonText: {
    ...type.labelLg,
    color: colors.onSecondaryContainer,
  },
});
