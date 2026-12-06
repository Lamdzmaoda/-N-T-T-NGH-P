import { StyleSheet } from 'react-native';

import { colors, radius, type } from '@/theme/tokens';

export const budgetsStyles = StyleSheet.create({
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
    flexShrink: 1,
  },
  summaryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.badge,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(37,99,235,0.20)',
  },
  summaryBadgeText: {
    ...type.badge,
    color: colors.primaryDark,
  },
  summaryValue: {
    ...type.displaySm,
    color: colors.onSurface,
  },
  summaryTotal: {
    ...type.bodySm,
    fontFamily: 'JetBrainsMono_700Bold',
    color: colors.muted,
  },
  summaryFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  summaryFooterText: {
    ...type.bodySm,
    color: colors.muted,
  },
  summaryRemaining: {
    ...type.labelMd,
    color: colors.successText,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sectionTitle: {
    ...type.fieldLabel,
    color: colors.label,
    textTransform: 'uppercase',
  },
  sectionCount: {
    ...type.badge,
    color: colors.muted,
  },

  list: {
    gap: 12,
  },
  card: {
    gap: 12,
  },
  cardExceeded: {
    borderColor: 'rgba(225,29,72,0.30)',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexShrink: 1,
  },
  identityText: {
    gap: 2,
    flexShrink: 1,
  },
  name: {
    ...type.labelLg,
    color: colors.onSurface,
  },
  meta: {
    ...type.bodySm,
    color: colors.muted,
  },
  metaExceeded: {
    color: colors.dangerText,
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
});
