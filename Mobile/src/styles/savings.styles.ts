import { StyleSheet } from 'react-native';

import { colors, radius, shadow, type } from '@/theme/tokens';

/** Style màn Tiết kiệm — bám sát timo_style_ti_t_ki_m.html. */
export const savingsStyles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },

  /* ===== Header: nút back tròn + tiêu đề + chuông ===== */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    minWidth: 0,
  },
  headerBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.header,
  },
  headerDot: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.error,
  },
  headerTitle: {
    ...type.headlineMd,
    color: colors.onSurface,
    flexShrink: 1,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.96 }],
  },

  scroll: {
    paddingHorizontal: 16,
    paddingBottom: 28,
    gap: 20,
  },

  /* ===== Card tổng tiết kiệm ===== */
  summary: {
    borderRadius: radius.card,
    padding: 20,
    gap: 8,
    ...shadow.hero,
  },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  summaryLabel: {
    ...type.labelMd,
    color: colors.onPrimaryContainer,
    flexShrink: 1,
  },
  summaryBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: colors.whiteSoft,
    flexShrink: 1,
  },
  summaryBadgeText: {
    ...type.labelSm,
    color: colors.onPrimary,
    fontVariant: ['tabular-nums'],
  },
  summaryValue: {
    ...type.displaySm,
    color: colors.onPrimary,
    fontVariant: ['tabular-nums'],
  },

  /* ===== Danh sách mục tiêu ===== */
  list: {
    gap: 12,
  },
  card: {
    gap: 12,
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
  iconRound: {
    borderRadius: radius.full,
  },
  identityText: {
    gap: 4,
    flexShrink: 1,
    minWidth: 0,
  },
  name: {
    ...type.titleSm,
    color: colors.onSurface,
  },
  meta: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
    fontVariant: ['tabular-nums'],
  },
  percentBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.full,
    flexShrink: 0,
  },
  percentBadgeText: {
    ...type.labelSm,
    fontVariant: ['tabular-nums'],
  },

  track: {
    width: '100%',
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceContainer,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radius.full,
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
    fontVariant: ['tabular-nums'],
  },
  footerAction: {
    ...type.labelMd,
    color: colors.primary,
  },

  /* ===== CTA thêm mục tiêu ===== */
  addButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.secondaryContainer,
    borderRadius: radius.full,
    paddingHorizontal: 20,
  },
  addButtonText: {
    ...type.labelLg,
    color: colors.onSecondaryContainer,
  },
});
