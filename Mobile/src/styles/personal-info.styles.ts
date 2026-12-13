import { StyleSheet } from 'react-native';

import { colors, radius, shadow, type } from '@/theme/tokens';

export const personalInfoStyles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 12,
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

  scroll: {
    paddingHorizontal: 16,
    gap: 20,
    paddingBottom: 28,
  },

  identityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarWrap: {
    width: 48,
    height: 48,
    flexShrink: 0,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: 48,
    height: 48,
  },
  avatarText: {
    ...type.headlineMd,
    color: colors.onPrimary,
  },
  cameraBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  identityInfo: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  name: {
    ...type.titleMd,
    color: colors.onSurface,
  },
  email: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },
  proBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radius.badge,
    backgroundColor: colors.secondaryContainer,
    flexShrink: 0,
  },
  proBadgeText: {
    ...type.labelSm,
    color: colors.onSecondaryContainer,
  },

  formCard: {
    padding: 20,
    gap: 12,
  },
  field: {
    gap: 4,
  },
  fieldLabel: {
    ...type.labelMd,
    color: colors.onSurfaceVariant,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  rowItem: {
    flex: 1,
    gap: 4,
  },
  readOnlyText: {
    color: colors.onSurfaceVariant,
  },
  helper: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },

  staticBox: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.control,
  },
  staticText: {
    ...type.bodyMd,
    color: colors.onSurfaceVariant,
  },

  passwordField: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 12,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.control,
  },
  passwordDots: {
    ...type.bodyMd,
    color: colors.onSurface,
    letterSpacing: 2,
  },
  passwordAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
  },
  passwordActionText: {
    ...type.labelMd,
    color: colors.primary,
  },

  switchRow: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 4,
  },
  switchLabel: {
    ...type.labelMd,
    color: colors.onSurface,
  },

  successBanner: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.DEFAULT,
    backgroundColor: colors.successContainer,
    alignItems: 'center',
  },
  successBannerText: {
    ...type.labelMd,
    color: colors.onSuccessContainer,
  },

  actions: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 4,
  },
  saveButton: {
    flex: 1,
    borderRadius: radius.full,
  },
  logoutButton: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: radius.full,
    backgroundColor: colors.errorContainer,
  },
  logoutText: {
    ...type.labelMd,
    color: colors.onErrorContainer,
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
