import { StyleSheet } from 'react-native';

import { colors, radius, shadow, type } from '@/theme/tokens';

/** Style màn Trợ lý PFT AI — bám sát timo_style_tr_l_pft_ai.html. */
export const assistantStyles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },

  /* ===== Header: nút back tròn + tiêu đề + quota ===== */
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
  headerTitle: {
    ...type.headlineMd,
    color: colors.onSurface,
    flexShrink: 1,
  },
  quotaBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: colors.secondaryContainer,
  },
  quotaText: {
    ...type.labelSm,
    color: colors.onSecondaryContainer,
    fontVariant: ['tabular-nums'],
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

  /* ===== Dòng giới thiệu + Làm mới ===== */
  intro: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  introText: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
    flex: 1,
  },
  resetBtn: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    ...shadow.header,
  },
  resetText: {
    ...type.labelSm,
    color: colors.primary,
  },

  /* ===== Card chung ===== */
  card: {
    gap: 12,
    borderWidth: 0,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  iconRound: {
    borderRadius: radius.full,
  },
  iconSecondary: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: colors.secondaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  cardTitle: {
    ...type.titleMd,
    color: colors.onSurface,
  },
  cardSubtitle: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },
  cardInfo: {
    flexShrink: 1,
    minWidth: 0,
  },
  quotaChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceContainer,
  },
  quotaChipText: {
    ...type.labelSm,
    color: colors.onSurfaceVariant,
    fontVariant: ['tabular-nums'],
  },

  /* ===== Quét hóa đơn ===== */
  dropzone: {
    borderRadius: radius.DEFAULT,
    backgroundColor: colors.background,
    padding: 16,
    alignItems: 'center',
    gap: 8,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.outlineVariant,
  },
  dropIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.header,
  },
  dropLabel: {
    ...type.labelMd,
    color: colors.onSurface,
    textAlign: 'center',
  },
  scanBtn: {
    minHeight: 44,
    paddingHorizontal: 20,
    borderRadius: radius.full,
    backgroundColor: colors.secondaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanBtnText: {
    ...type.labelMd,
    color: colors.onSecondaryContainer,
  },

  /* ===== Bản nháp giao dịch ===== */
  draftEmpty: {
    paddingVertical: 4,
    alignItems: 'center',
    gap: 8,
  },
  draftEmptyIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  draftEmptyTitle: {
    ...type.titleSm,
    color: colors.onSurface,
  },
  draftEmptyText: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
    textAlign: 'center',
  },
  draftFilled: {
    gap: 12,
  },
  draftTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  draftBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: colors.secondaryContainer,
  },
  draftBadgeText: {
    ...type.labelSm,
    color: colors.onSecondaryContainer,
  },
  draftStatus: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },
  draftGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    backgroundColor: colors.background,
    borderRadius: radius.DEFAULT,
    padding: 12,
  },
  draftCell: {
    flexBasis: '45%',
    flexGrow: 1,
    gap: 2,
  },
  draftCellLabel: {
    ...type.labelSm,
    color: colors.onSurfaceVariant,
  },
  draftCellValue: {
    ...type.labelMd,
    color: colors.onSurface,
    fontVariant: ['tabular-nums'],
  },
  draftValueExpense: {
    color: colors.error,
  },
  draftActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  draftCancel: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  draftCancelText: {
    ...type.labelMd,
    color: colors.onSurfaceVariant,
  },
  draftConfirm: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: 20,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.primaryButton,
  },
  draftConfirmText: {
    ...type.labelMd,
    color: colors.onPrimary,
  },
  draftDisabled: {
    opacity: 0.6,
  },

  /* ===== Cố vấn tài chính (chat) ===== */
  chatCard: {
    padding: 0,
    gap: 0,
    borderWidth: 0,
    overflow: 'hidden',
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
  },
  chatHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
    minWidth: 0,
  },
  chatAvatar: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  chatInfo: {
    gap: 2,
    flexShrink: 1,
    minWidth: 0,
  },
  chatTitle: {
    ...type.titleSm,
    color: colors.onSurface,
  },
  chatSubtitle: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },
  onlineBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: colors.successContainer,
  },
  onlineText: {
    ...type.labelSm,
    color: colors.onSuccessContainer,
  },
  thread: {
    padding: 16,
    gap: 12,
  },
  bubbleRow: {
    flexDirection: 'row',
  },
  bubbleRowUser: {
    justifyContent: 'flex-end',
  },
  bubble: {
    maxWidth: '85%',
    borderRadius: radius.card,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  bubbleAssistant: {
    backgroundColor: colors.surfaceContainer,
  },
  bubbleUser: {
    backgroundColor: colors.primary,
    maxWidth: '82%',
  },
  bubbleText: {
    ...type.bodySm,
    color: colors.onSurface,
  },
  bubbleTextUser: {
    color: colors.onPrimary,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
  },
  input: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.background,
    borderRadius: radius.full,
    ...type.bodySm,
    color: colors.onSurface,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  sendDisabled: {
    opacity: 0.5,
  },
});
