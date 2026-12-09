import { StyleSheet } from 'react-native';

import { colors, radius, shadow, type } from '@/theme/tokens';

/** Style dùng chung cho các bottom-sheet Modal (Ví, Giao dịch, Tiết kiệm). */
export const sheetStyles = StyleSheet.create({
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
    gap: 14,
  },
  /** Giới hạn chiều cao đặt trên ScrollView (không đặt trên content) để nền trắng phủ hết nội dung. */
  sheetScroll: {
    flexGrow: 0,
  },
  sheetHeader: {
    gap: 4,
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
  chipScroll: {
    gap: 8,
    paddingBottom: 2,
  },
  /** Khung cố định cho hàng chip cuộn ngang — tránh ScrollView bị co chiều cao làm cắt chip. */
  chipRow: {
    height: 58,
    justifyContent: 'center',
  },
  chipScrollView: {
    flexGrow: 0,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    minHeight: 46,
    paddingHorizontal: 16,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    ...type.labelLg,
    color: colors.onSurfaceVariant,
  },
  chipTextActive: {
    color: colors.onPrimary,
  },
  input: {
    minHeight: 46,
    paddingHorizontal: 14,
    borderRadius: radius.control,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    ...type.bodyMd,
    color: colors.onSurface,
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
  segmentRow: {
    flexDirection: 'row',
    gap: 6,
    backgroundColor: colors.surfaceContainer,
    borderRadius: radius.full,
    padding: 4,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentBtnActive: {
    backgroundColor: colors.surface,
    ...shadow.header,
  },
  segmentText: {
    ...type.labelMd,
    color: colors.onSurfaceVariant,
  },
  segmentTextActive: {
    color: colors.primary,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 44,
  },
  switchLabel: {
    ...type.bodyMd,
    color: colors.onSurface,
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 4,
  },
  cancelBtn: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    ...type.labelMd,
    color: colors.onSurfaceVariant,
  },
  dangerBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: radius.full,
    backgroundColor: colors.errorContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerText: {
    ...type.labelMd,
    color: colors.onErrorContainer,
  },
  saveBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.primaryButton,
  },
  saveText: {
    ...type.labelMd,
    color: colors.onPrimary,
  },
  saveBtnDisabled: {
    opacity: 0.5,
    shadowOpacity: 0,
    elevation: 0,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.97 }],
  },
});
