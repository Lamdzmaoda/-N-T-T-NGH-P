import { StyleSheet } from 'react-native';

import { colors, fonts, radius, shadow, type } from '@/theme/tokens';

/** Style dùng chung cho màn Đăng nhập / Đăng ký (timo_style_ng_nh_p.html / timo_style_ng_k.html). */
export const authStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    flexGrow: 1,
    // Bố cục gốc: header ở trên, form ở giữa, link chuyển màn ở đáy.
    justifyContent: 'space-between',
    paddingHorizontal: 16, // px-lg
    paddingTop: 20, // pt-xl (đăng ký)
    paddingBottom: 24, // pb-2xl
    gap: 16, // my-lg
  },
  scrollLogin: {
    paddingTop: 24, // pt-2xl (đăng nhập)
  },

  /* ===== Đăng nhập: Brand & Greeting ===== */
  header: {
    gap: 12, // gap-md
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
    gap: 8, // gap-sm
  },
  logo: {
    width: 40, // w-10
    height: 40, // h-10
    borderRadius: radius.DEFAULT,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.primaryButton,
  },
  logoText: {
    ...type.titleMd,
    color: colors.onPrimary,
  },
  brandName: {
    ...type.titleMd,
    color: colors.onSurface,
  },
  secureBadge: {
    paddingHorizontal: 12, // px-md
    paddingVertical: 4, // py-xs
    borderRadius: radius.full,
    backgroundColor: colors.successContainer,
  },
  secureText: {
    ...type.labelSm,
    color: colors.onSuccessContainer,
  },

  headline: {
    gap: 4, // gap-xs
  },
  headlineLogin: {
    paddingTop: 8, // pt-sm (chỉ màn đăng nhập)
  },
  heading: {
    ...type.displaySm,
    color: colors.onSurface,
  },
  subheading: {
    ...type.bodyMd,
    color: colors.onSurfaceVariant,
  },

  /* ===== Đăng ký: nút quay lại ===== */
  backBtn: {
    width: 44, // w-touch-min
    height: 44, // h-touch-min
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
    ...shadow.header,
  },

  /* ===== Form card ===== */
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: 20, // p-xl
    gap: 12, // gap-md
    ...shadow.card,
  },

  field: {
    gap: 4, // gap-xs
  },
  label: {
    ...type.labelMd,
    color: colors.onSurfaceVariant,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 44, // h-touch-min
    paddingHorizontal: 16, // px-lg
    backgroundColor: colors.background,
    borderRadius: radius.DEFAULT,
    // Viền trong suốt để focus ring không làm nhảy layout.
    borderWidth: 2,
    borderColor: 'transparent',
  },
  inputWrapFocused: {
    borderColor: colors.primary, // focus:ring-2 focus:ring-primary
  },
  inputWrapError: {
    borderColor: colors.error,
  },
  input: {
    flex: 1,
    minHeight: 40,
    paddingVertical: 0,
    textAlignVertical: 'center',
    ...type.bodyMd,
    color: colors.onSurface,
  },
  eyeBtn: {
    width: 32,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    ...type.bodySm,
    color: colors.error,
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
    gap: 8, // gap-sm
    minHeight: 44, // min-h-touch-min
  },
  checkbox: {
    width: 16, // w-4
    height: 16, // h-4
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.outline,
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
    paddingHorizontal: 20, // px-2xl
    backgroundColor: colors.primary,
    borderRadius: radius.full,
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
    gap: 12, // gap-md
    paddingVertical: 4, // py-xs
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: colors.outlineVariant,
  },
  orText: {
    ...type.labelSm,
    color: colors.onSurfaceVariant,
  },

  socialRow: {
    flexDirection: 'row',
    gap: 8, // gap-sm
  },
  socialBtn: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    backgroundColor: colors.background,
  },
  socialText: {
    ...type.labelMd,
    color: colors.onSurface,
  },

  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 4, // ml-xs
    minHeight: 44, // min-h-touch-min
  },
  footerText: {
    ...type.bodyMd,
    color: colors.onSurfaceVariant,
  },
  footerLink: {
    ...type.labelLg,
    color: colors.primary,
  },

  /* ===== Đăng nhập: lối vào cấu hình địa chỉ máy chủ ===== */
  serverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 44,
  },
  serverText: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },

  /* ===== Đăng ký: đồng ý điều khoản ===== */
  agreeRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingVertical: 4,
  },
  agreeCheckbox: {
    marginTop: 2,
  },
  agreeText: {
    flex: 1,
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },
  agreeLink: {
    color: colors.primary,
    fontFamily: fonts.semibold,
  },

  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.97 }],
  },
});
