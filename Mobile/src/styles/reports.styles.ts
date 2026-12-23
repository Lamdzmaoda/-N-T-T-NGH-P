import { StyleSheet } from 'react-native';

import { colors, fonts, radius, shadow, type } from '@/theme/tokens';

/** Style màn Báo cáo — bám sát file thiết kế timo_style_th_ng_k.html. */
export const reportsStyles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 28,
  },

  /* ===== Header: quay lại + tiêu đề + tải báo cáo ===== */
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
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.97 }],
  },

  /* ===== Nội dung ===== */
  main: {
    gap: 20,
  },

  /* ===== Period switcher ===== */
  segmented: {
    flexDirection: 'row',
    padding: 4,
    backgroundColor: colors.surface,
    borderRadius: radius.full,
    shadowColor: colors.onSurface,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 1,
  },
  segment: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
  },
  segmentActive: {
    backgroundColor: colors.primary,
  },
  segmentText: {
    ...type.labelMd,
    color: colors.onSurfaceVariant,
  },
  segmentTextActive: {
    color: colors.onPrimary,
  },

  /* ===== KPI ===== */
  kpiRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 12,
  },
  kpiCard: {
    flex: 1,
    gap: 4,
    padding: 16,
    borderWidth: 0,
  },
  kpiLabel: {
    ...type.labelSm,
    color: colors.onSurfaceVariant,
  },
  kpiValue: {
    ...type.headlineMd,
    color: colors.onSurface,
  },
  kpiTrend: {
    ...type.labelSm,
  },

  /* ===== Card chung ===== */
  card: {
    gap: 16,
    padding: 16,
    borderWidth: 0,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardTitle: {
    ...type.titleMd,
    color: colors.onSurface,
  },
  headerBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: colors.secondaryContainer,
  },
  headerBadgeText: {
    ...type.labelSm,
    color: colors.onSecondaryContainer,
  },
  headerMuted: {
    ...type.labelMd,
    color: colors.success,
    fontVariant: ['tabular-nums'],
  },

  /* ===== Thanh tỉ lệ ===== */
  ratioBar: {
    flexDirection: 'row',
    height: 12,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceContainer,
    overflow: 'hidden',
    gap: 2,
  },
  ratioSegment: {
    height: '100%',
  },

  /* ===== Chú giải cơ cấu ===== */
  legendList: {
    gap: 0,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
  },
  legendRowFirst: {
    borderTopWidth: 0,
  },
  legendName: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
    minWidth: 0,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: radius.full,
    flexShrink: 0,
  },
  legendNameText: {
    ...type.labelMd,
    color: colors.onSurface,
  },
  legendValue: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
    fontVariant: ['tabular-nums'],
  },
  legendValueStrong: {
    ...type.bodySm,
    fontFamily: fonts.semibold,
    color: colors.onSurface,
  },

  /* ===== Biểu đồ tỷ lệ tiết kiệm ===== */
  bars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    height: 128,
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
    borderRadius: radius.full,
  },
  barLabel: {
    ...type.labelSm,
    color: colors.onSurfaceVariant,
    fontVariant: ['tabular-nums'],
  },
  barLabelActive: {
    color: colors.success,
  },
});
