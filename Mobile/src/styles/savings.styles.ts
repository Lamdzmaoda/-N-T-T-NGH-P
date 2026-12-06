import { StyleSheet } from 'react-native';

import { colors, radius, type } from '@/theme/tokens';

export const savingsStyles = StyleSheet.create({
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

  segmented: {
    flexDirection: 'row',
    gap: 4,
    padding: 4,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.control,
  },
  segment: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
  },
  segmentActive: {
    backgroundColor: colors.primaryTint,
  },
  segmentText: {
    ...type.labelMd,
    color: colors.muted,
  },
  segmentTextActive: {
    color: colors.primaryDark,
  },

  summary: {
    gap: 8,
  },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  summaryLabel: {
    ...type.fieldLabel,
    color: colors.primaryDark,
    textTransform: 'uppercase',
  },
  summaryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.badge,
    backgroundColor: colors.successTint,
    borderWidth: 1,
    borderColor: 'rgba(5,150,105,0.20)',
  },
  summaryBadgeText: {
    ...type.badge,
    color: colors.successText,
  },
  summaryValue: {
    ...type.displayMd,
    color: colors.onSurface,
  },
  summaryCurrency: {
    ...type.bodyMd,
    fontFamily: 'JetBrainsMono_700Bold',
    color: colors.muted,
  },

  list: {
    gap: 12,
  },
  card: {
    gap: 12,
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
  },
  identityText: {
    gap: 4,
    flexShrink: 1,
  },
  name: {
    ...type.titleSm,
    color: colors.onSurface,
  },
  meta: {
    ...type.bodySm,
    color: colors.muted,
  },
  percentBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.badge,
    borderWidth: 1,
    flexShrink: 0,
  },
  percentBadgeText: {
    ...type.badge,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  footerText: {
    ...type.bodySm,
    color: colors.muted,
  },
  footerAction: {
    ...type.bodySm,
    fontFamily: 'JetBrainsMono_600SemiBold',
    color: colors.primaryDark,
  },

  emptyCard: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 32,
  },
  emptyTitle: {
    ...type.titleSm,
    color: colors.onSurface,
  },
  emptyText: {
    ...type.bodySm,
    color: colors.muted,
    textAlign: 'center',
  },

  addButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    borderRadius: radius.control,
    paddingHorizontal: 20,
  },
  addButtonText: {
    ...type.labelLg,
    color: colors.primary,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
});
