import { StyleSheet } from 'react-native';

import { colors, radius, shadow, type } from '@/theme/tokens';

/** Style dùng chung cho 3 màn tạo giao dịch: Chi tiêu / Thu nhập / Chuyển khoản. */
export const transactionFormStyles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },

  /* ===== Header: nút back tròn + tiêu đề ===== */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 12,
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
  headerTitleWrap: {
    flex: 1,
    minWidth: 0,
  },
  headerTitle: {
    ...type.headlineMd,
    color: colors.onSurface,
  },
  headerSubtitle: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },
  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.96 }],
  },

  /* ===== Nội dung ===== */
  scroll: {
    paddingHorizontal: 16,
    paddingBottom: 32,
    gap: 16,
  },
  amountCard: {
    padding: 20,
    gap: 8,
  },
  amountLabel: {
    ...type.labelMd,
    color: colors.onSurfaceVariant,
    textTransform: 'uppercase',
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  amountInput: {
    ...type.displayLg,
    color: colors.onSurface,
    flex: 1,
    paddingVertical: 4,
    fontVariant: ['tabular-nums'],
  },
  amountPlaceholder: {
    color: colors.faint,
  },
  currency: {
    ...type.displaySm,
    color: colors.onSurfaceVariant,
  },

  section: {
    gap: 8,
  },
  sectionLabel: {
    ...type.labelMd,
    color: colors.onSurfaceVariant,
    textTransform: 'uppercase',
    paddingHorizontal: 4,
  },
  chipScroll: {
    gap: 8,
    paddingBottom: 2,
  },
  chip: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    ...type.labelMd,
    color: colors.onSurfaceVariant,
  },
  chipTextActive: {
    color: colors.onPrimary,
  },
  hint: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
    paddingHorizontal: 4,
  },
  noteInput: {
    minHeight: 48,
    paddingHorizontal: 16,
    borderRadius: radius.control,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    ...type.bodyMd,
    color: colors.onSurface,
  },
  footer: {
    paddingTop: 4,
  },
});
