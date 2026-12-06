import { StyleSheet } from 'react-native';

import { colors, radius, type } from '@/theme/tokens';

export const transactionsStyles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },

  searchWrap: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    paddingLeft: 12,
    paddingRight: 4,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.control,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    ...type.bodySm,
    color: colors.onSurface,
    paddingVertical: 10,
  },
  searchIconBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },

  scroll: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 28,
    gap: 20,
  },

  chips: {
    gap: 8,
    paddingBottom: 4,
  },
  chip: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActive: {
    backgroundColor: colors.primaryTint,
    borderColor: 'rgba(37,99,235,0.20)',
  },
  chipText: {
    ...type.labelMd,
    color: colors.muted,
  },
  chipTextActive: {
    color: colors.primaryDark,
  },

  group: {
    gap: 8,
  },
  groupTitle: {
    ...type.fieldLabel,
    color: colors.label,
    textTransform: 'uppercase',
    paddingVertical: 4,
  },
  groupCard: {
    paddingVertical: 0,
    paddingHorizontal: 16,
  },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  rowFirst: {
    borderTopWidth: 0,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  info: {
    flex: 1,
    gap: 2,
  },
  title: {
    ...type.labelLg,
    color: colors.onSurface,
  },
  subtitle: {
    ...type.bodySm,
    color: colors.muted,
  },
  right: {
    alignItems: 'flex-end',
    gap: 2,
  },
  amount: {
    ...type.labelLg,
    fontFamily: 'JetBrainsMono_700Bold',
  },
  time: {
    ...type.badge,
    color: colors.muted,
  },

  empty: {
    ...type.bodySm,
    color: colors.muted,
    textAlign: 'center',
    paddingVertical: 24,
  },

  fab: {
    position: 'absolute',
    right: 16,
    bottom: 92,
    width: 56,
    height: 56,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  fabPressed: {
    transform: [{ scale: 0.98 }],
  },
});
