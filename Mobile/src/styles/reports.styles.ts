import { StyleSheet } from 'react-native';

import { colors, radius, type } from '@/theme/tokens';

export const reportsStyles = StyleSheet.create({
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
    borderRadius: radius.card,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  segment: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.control,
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

  kpiRow: {
    flexDirection: 'row',
    gap: 12,
  },
  kpiCard: {
    flex: 1,
    gap: 4,
  },
  kpiLabel: {
    ...type.fieldLabel,
    color: colors.label,
    textTransform: 'uppercase',
  },
  kpiValue: {
    ...type.titleLg,
    fontFamily: 'JetBrainsMono_800ExtraBold',
    color: colors.onSurface,
  },
  kpiCurrency: {
    ...type.bodySm,
    fontFamily: 'JetBrainsMono_700Bold',
    color: colors.muted,
  },
  kpiTrend: {
    ...type.badge,
  },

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
  headerBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.badge,
    backgroundColor: colors.primaryTint,
  },
  headerBadgeText: {
    ...type.badge,
    color: colors.primaryDark,
  },
  headerMuted: {
    ...type.badge,
    color: colors.successText,
  },

  ratioBar: {
    flexDirection: 'row',
    height: 12,
    borderRadius: radius.full,
    backgroundColor: colors.background,
    overflow: 'hidden',
    gap: 2,
  },
  ratioSegment: {
    height: '100%',
  },

  legendList: {
    marginTop: 4,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  legendRowFirst: {
    borderTopWidth: 0,
  },
  legendName: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  legendSquare: {
    width: 12,
    height: 12,
    borderRadius: 3,
  },
  legendNameText: {
    ...type.labelMd,
    color: colors.onSurface,
  },
  legendValue: {
    ...type.bodySm,
    color: colors.muted,
  },
  legendValueStrong: {
    fontFamily: 'JetBrainsMono_700Bold',
    color: colors.onSurface,
  },

  bars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    height: 132,
    paddingTop: 12,
  },
  barCol: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
  },
  barTrack: {
    flex: 1,
    width: '100%',
    justifyContent: 'flex-end',
  },
  bar: {
    width: '100%',
    borderTopLeftRadius: radius.sm,
    borderTopRightRadius: radius.sm,
    backgroundColor: colors.primary,
  },
  barLabel: {
    ...type.badge,
    color: colors.muted,
  },
  barLabelActive: {
    color: colors.successText,
    fontFamily: 'JetBrainsMono_700Bold',
  },
});
