import { StyleSheet } from 'react-native';

import { colors, radius, type } from '@/theme/tokens';

export const dashboardStyles = StyleSheet.create({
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

  /* Greeting */
  greeting: {
    gap: 4,
  },
  greetingTitle: {
    ...type.titleLg,
    color: colors.onSurface,
  },
  greetingDate: {
    ...type.bodySm,
    color: colors.muted,
  },

  /* 2×2 stat grid */
  statRow: {
    flexDirection: 'row',
    gap: 12,
  },

  /* Generic card header */
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardTitle: {
    ...type.titleSm,
    color: colors.onSurface,
  },
  viewAll: {
    ...type.labelMd,
    color: colors.primary,
  },

  /* Chart legend */
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 2,
  },
  legendText: {
    ...type.badge,
    color: colors.muted,
  },

  /* Donut */
  donutWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutCenterLabel: {
    ...type.badge,
    color: colors.muted,
    textTransform: 'uppercase',
  },
  donutCenterValue: {
    ...type.titleSm,
    color: colors.onSurface,
  },
  donutLegend: {
    gap: 8,
  },
  donutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  donutName: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  donutNameText: {
    ...type.bodySm,
    color: colors.onSurface,
  },
  donutValue: {
    ...type.bodySm,
    color: colors.muted,
  },
  donutValueStrong: {
    fontFamily: 'JetBrainsMono_600SemiBold',
    color: colors.onSurface,
  },

  /* Recent transactions */
  txList: {
    marginTop: 4,
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  txRowFirst: {
    borderTopWidth: 0,
    paddingTop: 4,
  },
  txLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  txInfo: {
    flex: 1,
    gap: 2,
  },
  txTitle: {
    ...type.labelLg,
    color: colors.onSurface,
  },
  txSub: {
    ...type.bodySm,
    color: colors.muted,
  },
  txRight: {
    alignItems: 'flex-end',
    gap: 2,
  },
  txAmount: {
    ...type.labelLg,
    fontFamily: 'JetBrainsMono_700Bold',
  },
  txTime: {
    ...type.badge,
    color: colors.muted,
  },

  /* Budgets */
  budgetList: {
    gap: 12,
  },
  budgetRow: {
    gap: 4,
  },
  budgetTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  budgetName: {
    ...type.bodySm,
    fontFamily: 'JetBrainsMono_600SemiBold',
    color: colors.onSurface,
  },
  budgetMeta: {
    ...type.bodySm,
    color: colors.muted,
  },
  budgetPercent: {
    fontFamily: 'JetBrainsMono_600SemiBold',
  },

  /* Floating AI button */
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 92,
    width: 52,
    height: 52,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.32,
    shadowRadius: 18,
    elevation: 8,
  },
  fabOnline: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.success,
    borderWidth: 2,
    borderColor: colors.surface,
  },
  fabPressed: {
    transform: [{ scale: 0.96 }],
  },
});
