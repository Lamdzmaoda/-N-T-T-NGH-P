import { StyleSheet } from 'react-native';

import { colors, radius, type } from '@/theme/tokens';

export const profileStyles = StyleSheet.create({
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

  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: radius.control,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    ...type.titleLg,
    color: colors.onPrimary,
  },
  identityInfo: {
    flex: 1,
    gap: 2,
  },
  name: {
    ...type.titleMd,
    color: colors.onSurface,
  },
  email: {
    ...type.bodySm,
    color: colors.muted,
  },
  proBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.badge,
    backgroundColor: colors.primaryTint,
    borderWidth: 1,
    borderColor: 'rgba(37,99,235,0.20)',
  },
  proBadgeText: {
    ...type.badge,
    color: colors.primaryDark,
  },

  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    flex: 1,
    gap: 4,
  },
  statLabel: {
    ...type.fieldLabel,
    color: colors.label,
    textTransform: 'uppercase',
  },
  statValue: {
    ...type.titleMd,
    fontFamily: 'JetBrainsMono_800ExtraBold',
    color: colors.onSurface,
  },
  statCurrency: {
    ...type.bodySm,
    fontFamily: 'JetBrainsMono_700Bold',
    color: colors.muted,
  },
  statTrend: {
    ...type.badge,
    color: colors.successText,
  },

  sectionTitle: {
    ...type.fieldLabel,
    color: colors.label,
    textTransform: 'uppercase',
  },
  formCard: {
    gap: 12,
  },
  field: {
    gap: 4,
  },
  fieldLabel: {
    ...type.fieldLabel,
    color: colors.label,
    textTransform: 'uppercase',
  },
  input: {
    minHeight: 44,
    paddingHorizontal: 12,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.control,
    ...type.bodySm,
    color: colors.onSurface,
    paddingVertical: 10,
  },
  switchRow: {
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
  saveButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: radius.control,
  },
  saveButtonText: {
    ...type.labelLg,
    color: colors.onPrimary,
  },

  menuCard: {
    paddingVertical: 0,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  menuRowFirst: {
    borderTopWidth: 0,
  },
  menuText: {
    flex: 1,
    ...type.labelLg,
    color: colors.onSurface,
  },
  menuHint: {
    ...type.bodySm,
    color: colors.muted,
  },

  logout: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.dangerTint,
    borderWidth: 1,
    borderColor: 'rgba(225,29,72,0.20)',
    borderRadius: radius.control,
  },
  logoutText: {
    ...type.labelLg,
    color: colors.dangerText,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
});
