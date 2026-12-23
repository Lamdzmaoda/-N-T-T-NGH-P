import { StyleSheet } from 'react-native';

import { colors, radius, shadow, type } from '@/theme/tokens';

export const debtsStyles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },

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
    flexShrink: 1,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    ...shadow.header,
  },
  headerTitle: {
    ...type.headlineMd,
    color: colors.onSurface,
  },
  bellButton: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    ...shadow.header,
  },
  bellDot: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.error,
  },

  scroll: {
    paddingHorizontal: 16,
    gap: 20,
    paddingBottom: 28,
  },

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
    borderRadius: radius.badge,
    backgroundColor: colors.whiteSoft,
  },
  heroBadgeText: {
    ...type.labelSm,
    color: colors.onPrimary,
  },
  heroValue: {
    ...type.displaySm,
    color: colors.onPrimary,
  },
  heroStats: {
    flexDirection: 'row',
    gap: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.whiteSoft,
  },
  heroStat: {
    flex: 1,
    gap: 4,
  },
  heroStatLabel: {
    ...type.labelSm,
    color: colors.onPrimaryContainer,
  },
  heroStatValue: {
    ...type.titleMd,
    color: colors.onPrimary,
  },

  filters: {
    flexDirection: 'row',
    gap: 4,
    padding: 4,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    ...shadow.header,
  },
  filter: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
  },
  filterActive: {
    backgroundColor: colors.primary,
  },
  filterText: {
    ...type.labelMd,
    color: colors.onSurfaceVariant,
  },
  filterTextActive: {
    color: colors.onPrimary,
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
    flex: 1,
    minWidth: 0,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  identityText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  name: {
    ...type.titleSm,
    color: colors.onSurface,
  },
  meta: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },
  statusOpen: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.badge,
    flexShrink: 0,
  },
  statusOpenText: {
    ...type.labelSm,
  },
  statusSettled: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.badge,
    backgroundColor: colors.surfaceContainer,
    flexShrink: 0,
  },
  statusSettledText: {
    ...type.labelSm,
    color: colors.onSurfaceVariant,
  },

  cardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  amount: {
    ...type.headlineMd,
    flexShrink: 1,
  },
  amountPositive: {
    color: colors.success,
  },
  amountNegative: {
    color: colors.error,
  },
  amountSettled: {
    color: colors.onSurfaceVariant,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  actionButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.badge,
    backgroundColor: colors.secondaryContainer,
  },
  actionButtonSettled: {
    backgroundColor: colors.surfaceContainer,
  },
  actionText: {
    ...type.labelMd,
    color: colors.onSecondaryContainer,
  },
  actionTextSettled: {
    color: colors.onSurfaceVariant,
  },
  trashButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },

  empty: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 32,
    paddingHorizontal: 16,
  },
  emptyText: {
    ...type.bodyMd,
    color: colors.onSurfaceVariant,
    textAlign: 'center',
  },

  addButton: {
    borderRadius: radius.full,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
  },
  modalScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.sheet,
    padding: 20,
    gap: 12,
    ...shadow.popover,
  },
  modalTitle: {
    ...type.titleMd,
    color: colors.onSurface,
  },
  modalSubtitle: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },
  field: {
    gap: 4,
  },
  fieldLabel: {
    ...type.labelMd,
    color: colors.onSurfaceVariant,
  },
  typeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  typeChip: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  typeChipActive: {
    backgroundColor: colors.secondaryContainer,
    borderColor: colors.secondaryContainer,
  },
  typeChipText: {
    ...type.labelMd,
    color: colors.onSurfaceVariant,
  },
  typeChipTextActive: {
    color: colors.onSecondaryContainer,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 4,
  },
  modalButton: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: radius.full,
  },
  modalCancel: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalCancelText: {
    ...type.labelMd,
    color: colors.onSurface,
  },
  modalSubmit: {
    backgroundColor: colors.primary,
  },
  modalSubmitText: {
    ...type.labelMd,
    color: colors.onPrimary,
  },

  pressed: {
    opacity: 0.92,
    transform: [{ scale: 0.98 }],
  },
});
