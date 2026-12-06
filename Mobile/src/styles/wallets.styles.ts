import { StyleSheet } from 'react-native';

import { colors, type } from '@/theme/tokens';

export const walletsStyles = StyleSheet.create({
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

  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  summaryInfo: {
    gap: 4,
    flexShrink: 1,
  },
  summaryLabel: {
    ...type.fieldLabel,
    color: colors.primaryDark,
    textTransform: 'uppercase',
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
  summaryBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(37,99,235,0.20)',
    flexShrink: 0,
  },
  summaryBadgeText: {
    ...type.badge,
    color: colors.primaryDark,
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
  },
  name: {
    ...type.titleSm,
    color: colors.onSurface,
  },
  typeBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  typeBadgeText: {
    ...type.badge,
  },
  includePill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    flexShrink: 0,
  },
  includePillText: {
    ...type.badge,
  },

  amount: {
    ...type.displaySm,
    color: colors.onSurface,
  },
  amountCurrency: {
    ...type.bodyMd,
    fontFamily: 'JetBrainsMono_700Bold',
    color: colors.muted,
  },

  footer: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  footerText: {
    ...type.bodySm,
    color: colors.muted,
  },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.success,
  },
  statusText: {
    ...type.bodySm,
    color: colors.successText,
  },

  addButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 20,
  },
  addButtonText: {
    ...type.labelLg,
    color: colors.onSurface,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
});
