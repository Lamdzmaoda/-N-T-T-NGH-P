import { StyleSheet } from 'react-native';

import { colors, radius, shadow, type } from '@/theme/tokens';

/** Style dùng chung cho 2 màn đăng nhập / đăng ký (pft_ng_nh_p_hi_n_i.html). */
export const authStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 24,
    gap: 16,
  },

  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  brandLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logo: {
    width: 40,
    height: 40,
    borderRadius: radius.control,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.primaryButton,
  },
  logoText: {
    ...type.titleMd,
    fontFamily: 'JetBrainsMono_800ExtraBold',
    color: colors.onPrimary,
  },
  brandInfo: {
    gap: 2,
  },
  brandName: {
    ...type.titleSm,
    color: colors.onSurface,
  },
  brandSub: {
    ...type.badge,
    color: colors.muted,
  },
  secureBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.badge,
    backgroundColor: colors.successTint,
    borderWidth: 1,
    borderColor: 'rgba(5,150,105,0.20)',
  },
  secureDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.success,
  },
  secureText: {
    ...type.badge,
    color: colors.successText,
  },

  headline: {
    gap: 4,
  },
  heading: {
    ...type.displaySm,
    color: colors.onSurface,
  },
  subheading: {
    ...type.bodySm,
    color: colors.muted,
  },

  segmented: {
    flexDirection: 'row',
    gap: 4,
    padding: 4,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.card,
    ...shadow.card,
  },
  segment: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.control,
  },
  segmentActive: {
    backgroundColor: colors.primary,
    ...shadow.primaryButton,
  },
  segmentText: {
    ...type.labelLg,
    color: colors.muted,
  },
  segmentTextActive: {
    color: colors.onPrimary,
  },

  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sheet,
    padding: 20,
    gap: 16,
    ...shadow.popover,
  },

  field: {
    gap: 4,
  },
  label: {
    ...type.fieldLabel,
    color: colors.label,
    textTransform: 'uppercase',
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 12,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.control,
  },
  inputWrapError: {
    borderColor: colors.danger,
  },
  input: {
    flex: 1,
    minHeight: 42,
    paddingVertical: 10,
    ...type.bodyMd,
    color: colors.onSurface,
  },
  eyeBtn: {
    width: 32,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    ...type.badge,
    color: colors.dangerText,
  },

  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  rememberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 44,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  rememberText: {
    ...type.bodySm,
    color: colors.onSurface,
  },
  forgotText: {
    ...type.labelMd,
    color: colors.primary,
  },

  submit: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 20,
    backgroundColor: colors.primary,
    borderRadius: radius.control,
    ...shadow.primaryButton,
  },
  submitText: {
    ...type.labelLg,
    color: colors.onPrimary,
  },
  submitDisabled: {
    opacity: 0.6,
  },

  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 2,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  orText: {
    ...type.badge,
    color: colors.faint,
  },

  googleBtn: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.control,
    backgroundColor: colors.surface,
  },
  googleIcon: {
    ...type.labelLg,
    fontFamily: 'JetBrainsMono_800ExtraBold',
    color: '#4285F4',
  },
  googleText: {
    ...type.labelMd,
    color: colors.label,
  },

  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 4,
  },
  footerText: {
    ...type.bodySm,
    color: colors.muted,
  },
  footerLink: {
    ...type.labelMd,
    color: colors.primary,
  },

  agreeRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingVertical: 4,
  },
  agreeCheckbox: {
    marginTop: 1,
  },
  agreeText: {
    flex: 1,
    ...type.bodySm,
    color: colors.muted,
  },
  agreeLink: {
    color: colors.primary,
    fontFamily: 'JetBrainsMono_700Bold',
  },

  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
});
