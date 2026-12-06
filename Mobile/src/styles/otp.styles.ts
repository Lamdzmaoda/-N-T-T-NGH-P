import { StyleSheet } from 'react-native';

import { colors, radius, shadow, type } from '@/theme/tokens';

/** Style cho màn xác thực OTP (pft_x_c_th_c_otp.html). */
export const otpStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  wrap: {
    width: '100%',
    maxWidth: 304,
  },

  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.card,
    padding: 16,
    gap: 12,
    ...shadow.card,
  },

  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  topLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconTile: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    backgroundColor: colors.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...type.titleMd,
    color: colors.onSurface,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },

  desc: {
    ...type.bodySm,
    color: colors.muted,
  },
  descEmail: {
    ...type.labelMd,
    color: colors.onSurface,
  },

  otpRow: {
    flexDirection: 'row',
    gap: 4,
  },
  otpInput: {
    flex: 1,
    minWidth: 0,
    height: 44,
    paddingHorizontal: 0,
    paddingVertical: 0,
    textAlign: 'center',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    ...type.titleSm,
    color: colors.onSurface,
  },
  otpInputFocused: {
    borderColor: colors.primary,
    borderWidth: 2,
  },
  otpInputError: {
    borderColor: colors.danger,
  },
  errorText: {
    ...type.bodySm,
    color: colors.dangerText,
  },

  resendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  timer: {
    ...type.bodySm,
    color: colors.muted,
    fontVariant: ['tabular-nums'],
  },
  resendBtn: {
    minHeight: 44,
    justifyContent: 'center',
  },
  resendText: {
    ...type.labelMd,
    color: colors.muted,
  },
  resendTextActive: {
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
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
});
