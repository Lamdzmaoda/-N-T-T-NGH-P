import { StyleSheet } from 'react-native';

import { colors, radius, shadow, type } from '@/theme/tokens';

/** Style cho màn xác thực OTP (timo_style_x_c_th_c_otp.html). */
export const otpStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16, // px-lg
    paddingVertical: 20, // py-xl
  },
  wrap: {
    width: '100%',
    maxWidth: 304, // max-w-[304px]
    alignSelf: 'center',
  },

  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: 16, // p-lg
    gap: 12, // gap-md
    // shadow-[0_8px_28px_rgba(29,26,35,0.08)]
    shadowColor: colors.onSurface,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 28,
    elevation: 4,
  },

  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8, // gap-sm
  },
  topLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconTile: {
    width: 32, // w-8
    height: 32, // h-8
    borderRadius: radius.full,
    backgroundColor: colors.secondaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...type.titleMd,
    color: colors.onSurface,
  },
  closeBtn: {
    width: 32, // w-8
    height: 32, // h-8
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },

  desc: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },
  descEmail: {
    ...type.labelMd,
    color: colors.onSurface,
  },

  fieldGroup: {
    gap: 4, // gap-xs
  },
  otpRow: {
    flexDirection: 'row',
    gap: 4, // gap-xs
  },
  otpInput: {
    flex: 1,
    minWidth: 0,
    height: 44, // h-touch-min
    paddingHorizontal: 0,
    paddingVertical: 0,
    textAlign: 'center',
    textAlignVertical: 'center',
    backgroundColor: colors.background,
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: 'transparent',
    ...type.titleMd,
    color: colors.onSurface,
    fontVariant: ['tabular-nums'],
  },
  otpInputFocused: {
    borderColor: colors.primary, // focus:ring-2 focus:ring-primary
  },
  errorText: {
    ...type.bodySm,
    color: colors.error,
  },

  resendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8, // gap-sm
  },
  timer: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
    fontVariant: ['tabular-nums'],
  },
  resendBtn: {
    minHeight: 44, // min-h-touch-min
    justifyContent: 'center',
  },
  resendText: {
    ...type.labelMd,
    color: colors.onSurfaceVariant,
  },
  resendTextActive: {
    color: colors.primary,
  },

  submit: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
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
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.96 }],
  },
});
