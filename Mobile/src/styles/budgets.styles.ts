import { StyleSheet } from 'react-native';

import { colors, radius, shadow, type } from '@/theme/tokens';

/** Style màn Ngân sách — bám sát timo_style_ng_n_s_ch.html. */
export const budgetsStyles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },

  /* ===== Header: nút back tròn + tiêu đề + nút thêm ===== */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 20,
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
  headerBtnAdd: {
    backgroundColor: colors.secondaryContainer,
  },
  headerTitle: {
    ...type.headlineMd,
    color: colors.onSurface,
    flexShrink: 1,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.96 }],
  },

  scroll: {
    paddingHorizontal: 16,
    paddingBottom: 28,
    gap: 20,
  },

  /* ===== Card tổng quan (gradient primary → primary-container) ===== */
  summary: {
    borderRadius: radius.card,
    padding: 20,
    gap: 8,
    ...shadow.hero,
  },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  summaryLabel: {
    ...type.labelMd,
    color: colors.onPrimaryContainer,
    flexShrink: 1,
  },
  summaryBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: colors.whiteSoft,
  },
  summaryBadgeText: {
    ...type.labelSm,
    color: colors.onPrimary,
    fontVariant: ['tabular-nums'],
  },
  summaryValue: {
    ...type.displaySm,
    color: colors.onPrimary,
    fontVariant: ['tabular-nums'],
  },
  summaryTotal: {
    ...type.bodyMd,
    color: colors.onPrimaryContainer,
  },
  summaryTrack: {
    width: '100%',
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.whiteSoftStrong,
    overflow: 'hidden',
  },
  summaryFill: {
    height: '100%',
    borderRadius: radius.full,
    backgroundColor: colors.onPrimary,
  },
  summaryFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  summaryFooterText: {
    ...type.bodySm,
    color: colors.onPrimaryContainer,
  },
  summaryRemaining: {
    ...type.labelMd,
    color: colors.onPrimary,
    fontVariant: ['tabular-nums'],
  },

  /* ===== Danh sách theo danh mục ===== */
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 4,
  },
  sectionTitle: {
    ...type.labelMd,
    color: colors.onSurfaceVariant,
    textTransform: 'uppercase',
  },
  sectionCount: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },

  list: {
    gap: 12,
  },
  card: {
    gap: 12,
    borderWidth: 0,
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
    minWidth: 0,
  },
  iconRound: {
    borderRadius: radius.full,
  },
  identityText: {
    gap: 2,
    flexShrink: 1,
    minWidth: 0,
  },
  name: {
    ...type.titleSm,
    color: colors.onSurface,
  },
  meta: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
    fontVariant: ['tabular-nums'],
  },
  metaExceeded: {
    color: colors.error,
  },
  percentBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.full,
    flexShrink: 0,
  },
  percentBadgeText: {
    ...type.labelSm,
    fontVariant: ['tabular-nums'],
  },

  track: {
    width: '100%',
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceContainer,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radius.full,
  },

  /* ===== Bottom sheet thêm ngân sách ===== */
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.overlay,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    paddingHorizontal: 20,
    paddingTop: 20,
    gap: 16,
  },
  sheetTitle: {
    ...type.titleMd,
    color: colors.onSurface,
  },
  sheetHint: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },
  sheetLabel: {
    ...type.labelMd,
    color: colors.onSurfaceVariant,
    textTransform: 'uppercase',
  },
  catScroll: {
    gap: 8,
    paddingBottom: 2,
  },
  catChip: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  catChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  catChipText: {
    ...type.labelMd,
    color: colors.onSurfaceVariant,
  },
  catChipTextActive: {
    color: colors.onPrimary,
  },
  amountInput: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: radius.control,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    ...type.titleMd,
    color: colors.onSurface,
    fontVariant: ['tabular-nums'],
  },
  sheetActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sheetCancel: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetCancelText: {
    ...type.labelMd,
    color: colors.onSurfaceVariant,
  },
  sheetSave: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.primaryButton,
  },
  sheetSaveText: {
    ...type.labelMd,
    color: colors.onPrimary,
  },
  sheetSaveDisabled: {
    opacity: 0.5,
    shadowOpacity: 0,
    elevation: 0,
  },
});
