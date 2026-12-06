import { StyleSheet } from 'react-native';

import { colors, radius, type } from '@/theme/tokens';

export const notificationsStyles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 28,
    gap: 20,
  },

  chips: {
    gap: 8,
  },
  chip: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: radius.control,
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

  markAll: {
    ...type.labelMd,
    color: colors.primary,
    paddingHorizontal: 8,
  },

  group: {
    gap: 8,
  },
  groupTitle: {
    ...type.fieldLabel,
    color: colors.label,
    textTransform: 'uppercase',
    paddingHorizontal: 4,
  },
  groupCard: {
    paddingVertical: 0,
  },

  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  rowFirst: {
    borderTopWidth: 0,
  },
  rowUnread: {
    backgroundColor: 'rgba(239,246,255,0.4)',
  },
  content: {
    flex: 1,
    gap: 4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: {
    ...type.labelLg,
    color: colors.onSurface,
    flexShrink: 1,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  message: {
    ...type.bodySm,
    color: colors.muted,
  },
  time: {
    ...type.badge,
    color: colors.muted,
  },

  empty: {
    ...type.bodySm,
    color: colors.muted,
    textAlign: 'center',
    paddingVertical: 32,
  },
});
