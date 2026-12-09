import { StyleSheet } from 'react-native';

import { colors, radius, shadow, type } from '@/theme/tokens';

/** Style màn Thông báo — bám sát timo_style_th_ng_b_o.html. */
export const notificationsStyles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },

  /* ===== Header: nút back tròn + tiêu đề + "Đọc hết" ===== */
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
  headerTitle: {
    ...type.headlineMd,
    color: colors.onSurface,
    flexShrink: 1,
  },
  markAll: {
    minHeight: 44,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
  },
  markAllText: {
    ...type.labelMd,
    color: colors.primary,
  },
  markAllDisabled: {
    opacity: 0.4,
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

  /* ===== Chip lọc ===== */
  chips: {
    gap: 8,
    paddingBottom: 4,
  },
  chip: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    ...shadow.header,
  },
  chipActive: {
    backgroundColor: colors.primary,
    shadowOpacity: 0,
    elevation: 0,
  },
  chipText: {
    ...type.labelMd,
    color: colors.onSurfaceVariant,
  },
  chipTextActive: {
    color: colors.onPrimary,
  },

  /* ===== Nhóm theo ngày ===== */
  group: {
    gap: 8,
  },
  groupTitle: {
    ...type.labelMd,
    color: colors.onSurfaceVariant,
    textTransform: 'uppercase',
    paddingHorizontal: 4,
  },
  groupCard: {
    paddingVertical: 0,
    borderWidth: 0,
    overflow: 'hidden',
  },

  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
  },
  rowFirst: {
    borderTopWidth: 0,
  },
  rowUnread: {
    backgroundColor: colors.surfaceContainerLow,
  },
  iconRound: {
    borderRadius: radius.full,
  },
  content: {
    flex: 1,
    gap: 4,
    minWidth: 0,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: {
    ...type.titleSm,
    color: colors.onSurface,
    flexShrink: 1,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    flexShrink: 0,
  },
  message: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },
  time: {
    ...type.labelSm,
    color: colors.onSurfaceVariant,
    fontVariant: ['tabular-nums'],
  },

  /* ===== Empty state ===== */
  emptyCard: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 32,
    borderWidth: 0,
  },
  emptyTitle: {
    ...type.titleSm,
    color: colors.onSurface,
  },
  emptyText: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
    textAlign: 'center',
  },
});
