import { StyleSheet } from 'react-native';

import { colors, fonts, radius, shadow, type } from '@/theme/tokens';

/** Style màn Tổng quan — bám sát file thiết kế timo_style_trang_ch.html. */
export const dashboardStyles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 28,
  },

  /* ===== Header: avatar + greeting + chuông ===== */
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
    width: 44,
    height: 44,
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
  greetingWrap: {
    flex: 1,
    minWidth: 0,
  },
  greetingTitle: {
    ...type.titleMd,
    color: colors.onSurface,
  },
  greetingDate: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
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

  /* ===== Nội dung chính ===== */
  main: {
    gap: 20,
  },

  /* ===== Hero card gradient Tổng tài sản ===== */
  hero: {
    borderRadius: radius.card,
    padding: 20,
    gap: 12,
    ...shadow.hero,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  heroLabel: {
    ...type.labelMd,
    color: colors.onPrimaryContainer,
  },
  heroBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: colors.whiteSoft,
  },
  heroBadgeText: {
    ...type.labelSm,
    color: colors.onPrimary,
  },
  heroValue: {
    ...type.displayLg,
    color: colors.onPrimary,
  },
  heroTrend: {
    ...type.labelMd,
    color: colors.onPrimaryContainer,
  },

  /* ===== Ô chức năng nhanh ===== */
  quickCard: {
    padding: 12,
    borderWidth: 0,
  },
  quickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  quickItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    minHeight: 44,
    justifyContent: 'center',
  },
  quickIconWrap: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: {
    ...type.labelSm,
    color: colors.onSurface,
    textAlign: 'center',
  },

  /* ===== Thẻ chỉ số ===== */
  statsSection: {
    gap: 12,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 12,
  },
  statCard: {
    flex: 1,
    padding: 16,
    gap: 8,
    justifyContent: 'space-between',
    borderWidth: 0,
  },
  statIconWrap: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statBody: {
    gap: 4,
  },
  statLabel: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },
  statValue: {
    ...type.headlineMd,
    color: colors.onSurface,
  },
  statTrend: {
    ...type.labelSm,
  },

  /* Thẻ Tiết kiệm nằm ngang */
  savingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: 16,
    borderWidth: 0,
  },
  savingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    minWidth: 0,
  },
  savingInfo: {
    flex: 1,
    minWidth: 0,
  },
  savingBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: colors.secondaryContainer,
  },
  savingBadgeText: {
    ...type.labelSm,
    color: colors.onSecondaryContainer,
  },

  /* ===== Card chung ===== */
  card: {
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
  cardTotal: {
    ...type.labelMd,
    color: colors.onSurfaceVariant,
  },

  /* ===== Legend dòng tiền ===== */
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
    borderRadius: radius.full,
  },
  legendText: {
    ...type.labelSm,
    color: colors.onSurfaceVariant,
  },

  /* ===== Cơ cấu chi tiêu (danh sách) ===== */
  catList: {
    gap: 8,
  },
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  catName: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minWidth: 0,
    flexShrink: 1,
  },
  catDot: {
    width: 10,
    height: 10,
    borderRadius: radius.full,
    flexShrink: 0,
  },
  catNameText: {
    ...type.bodySm,
    color: colors.onSurface,
  },
  catValue: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
    fontVariant: ['tabular-nums'],
  },
  catValueStrong: {
    ...type.bodySm,
    fontFamily: fonts.semibold,
    color: colors.onSurface,
  },
});
