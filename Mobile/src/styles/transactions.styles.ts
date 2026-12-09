import { StyleSheet } from 'react-native';

import { colors, radius, shadow, type } from '@/theme/tokens';

/** Style màn Giao dịch — bám sát file thiết kế timo_style_giao_d_ch.html. */
export const transactionsStyles = StyleSheet.create({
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
    gap: 16,
  },

  /* ===== Search bar ===== */
  searchBox: {
    minHeight: 44,
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.full,
    ...shadow.card,
  },
  searchIcon: {
    position: 'absolute',
    left: 16,
    zIndex: 1,
  },
  searchInput: {
    minHeight: 44,
    paddingLeft: 44,
    paddingRight: 16,
    paddingVertical: 0,
    textAlignVertical: 'center',
    ...type.bodySm,
    color: colors.onSurface,
  },

  /* ===== Filter chips ===== */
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
    shadowColor: colors.onSurface,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 1,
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

  /* ===== 3 lối vào tạo giao dịch ===== */
  quickCard: {
    padding: 12,
  },
  quickRow: {
    flexDirection: 'row',
    gap: 4,
  },
  quickItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    borderRadius: radius.control,
  },
  quickIconWrap: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: {
    ...type.labelMd,
    color: colors.onSurface,
  },
  quickHint: {
    ...type.labelSm,
    color: colors.onSurfaceVariant,
  },

  /* ===== Nhóm giao dịch ===== */
  group: {
    gap: 8,
  },
  groupTitle: {
    ...type.labelMd,
    color: colors.onSurfaceVariant,
    paddingHorizontal: 4,
  },
  groupCard: {
    padding: 16,
    borderWidth: 0,
  },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
  },
  rowFirst: {
    paddingTop: 0,
    borderTopWidth: 0,
  },
  rowLast: {
    paddingBottom: 0,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    minWidth: 0,
  },
  info: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    ...type.titleSm,
    color: colors.onSurface,
  },
  subtitle: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },
  right: {
    alignItems: 'flex-end',
    gap: 2,
    flexShrink: 0,
  },
  amount: {
    ...type.labelLg,
    fontVariant: ['tabular-nums'],
  },
  time: {
    ...type.labelSm,
    color: colors.onSurfaceVariant,
    fontVariant: ['tabular-nums'],
  },

  empty: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
    textAlign: 'center',
    paddingVertical: 24,
  },
});
