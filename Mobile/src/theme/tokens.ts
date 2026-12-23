import { Platform, type TextStyle, type ViewStyle } from 'react-native';

/**
 * Design tokens lấy trực tiếp từ bộ giao diện Timo trong D:\chitieu.
 * Bảng màu / bo góc / thang chữ / đổ bóng giữ đúng file HTML gốc.
 */

export const colors = {
  // ===== MoniQ Blue palette =====
  primary: '#1D4ED8',
  onPrimary: '#FFFFFF',
  primaryContainer: '#2563EB',
  onPrimaryContainer: '#EFF6FF',

  secondary: '#2563EB',
  onSecondary: '#FFFFFF',
  secondaryContainer: '#DBEAFE',
  onSecondaryContainer: '#1E3A8A',

  tertiary: '#934B16',
  onTertiary: '#FFFFFF',
  tertiaryContainer: '#FFEDE5',
  onTertiaryContainer: '#522300',

  error: '#BA1A1A',
  onError: '#FFFFFF',
  errorContainer: '#FFDAD6',
  onErrorContainer: '#93000A',

  success: '#047857',
  onSuccess: '#FFFFFF',
  successContainer: '#ECFDF5',
  onSuccessContainer: '#065F46',
  successTint: '#ECFDF5',
  successText: '#065F46',

  background: '#F4F7FB',
  onBackground: '#1D1A23',

  surface: '#FFFFFF',
  surfaceContainerLowest: '#FFFFFF',
  surfaceContainerLow: '#F0F6FF',
  surfaceContainer: '#E8F0FE',
  surfaceContainerHigh: '#DCE7FA',

  onSurface: '#1D1A23',
  onSurfaceVariant: '#4A4453',
  outline: '#7B7485',
  outlineVariant: '#DBE4F3',

  // ===== Bí danh tương thích code cũ =====
  primaryDark: '#1E40AF',
  primaryTint: '#DBEAFE',
  indigoDeep: '#1D4ED8',
  label: '#4A4453',
  muted: '#4A4453',
  faint: '#7B7485',
  border: '#DBE4F3',

  danger: '#BA1A1A',
  dangerTint: '#FFDAD6',
  dangerText: '#93000A',

  warning: '#934B16',
  warningTint: '#FFEDE5',
  warningText: '#522300',

  purple: '#2563EB',
  purpleTint: '#E8F0FE',
  purpleText: '#1E3A8A',

  // Màu phụ trợ cho biểu đồ
  chartIncome: '#1D4ED8',
  chartExpense: '#934B16',
  chartSaving: '#047857',
  overlay: 'rgba(29,26,35,0.25)',
  whiteSoft: 'rgba(255,255,255,0.15)',
  whiteSoftStrong: 'rgba(255,255,255,0.22)',
} as const;

export type ColorName = keyof typeof colors;

export const radius = {
  badge: 999,
  sm: 10,
  DEFAULT: 14,
  control: 14,
  card: 20,
  sheet: 24,
  full: 999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
  screen: 16,
  section: 20,
  touch: 44,
} as const;

export const fonts = {
  // Nội dung thường: Plus Jakarta Sans
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',

  // Tiêu đề / số lớn: Instrument Sans
  displayRegular: 'InstrumentSans_400Regular',
  displayMedium: 'InstrumentSans_500Medium',
  displaySemiBold: 'InstrumentSans_600SemiBold',
  display: 'InstrumentSans_700Bold',

  // Số liệu mono
  mono: 'SplineSansMono_500Medium',

  /** Fallback khi font chưa load xong (web / lỗi tải font). */
  fallback: Platform.select({ ios: 'System', android: 'sans-serif', default: 'sans-serif' }),
} as const;

/** Thang chữ giống hệt tailwind-config trong file HTML. */
export const type = {
  displayLg: {
    fontFamily: fonts.display,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.5,
  } satisfies TextStyle,
  displayMd: {
    fontFamily: fonts.display,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.5,
  } satisfies TextStyle,
  displaySm: {
    fontFamily: fonts.display,
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.4,
  } satisfies TextStyle,
  headlineMd: {
    fontFamily: fonts.display,
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.25,
  } satisfies TextStyle,
  titleLg: {
    fontFamily: fonts.display,
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.25,
  } satisfies TextStyle,
  titleMd: {
    fontFamily: fonts.displaySemiBold,
    fontSize: 16,
    lineHeight: 22,
  } satisfies TextStyle,
  titleSm: {
    fontFamily: fonts.displaySemiBold,
    fontSize: 14,
    lineHeight: 20,
  } satisfies TextStyle,
  bodyMd: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
  } satisfies TextStyle,
  bodySm: {
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 16,
  } satisfies TextStyle,
  labelLg: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    lineHeight: 18,
  } satisfies TextStyle,
  labelMd: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    lineHeight: 16,
  } satisfies TextStyle,
  labelSm: {
    fontFamily: fonts.medium,
    fontSize: 11,
    lineHeight: 14,
  } satisfies TextStyle,
  monoSm: {
    fontFamily: fonts.mono,
    fontSize: 12,
    lineHeight: 16,
  } satisfies TextStyle,
  /** Nhãn cũ (form) — giữ để tương thích. */
  fieldLabel: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    lineHeight: 16,
  } satisfies TextStyle,
  badge: {
    fontFamily: fonts.medium,
    fontSize: 11,
    lineHeight: 14,
  } satisfies TextStyle,
} satisfies Record<string, TextStyle>;

export const shadow = {
  card: {
    shadowColor: '#1D1A23',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 20,
    elevation: 2,
  } satisfies ViewStyle,
  hero: {
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.22,
    shadowRadius: 28,
    elevation: 8,
  } satisfies ViewStyle,
  header: {
    shadowColor: '#1D1A23',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  } satisfies ViewStyle,
  popover: {
    shadowColor: '#1D1A23',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.18,
    shadowRadius: 40,
    elevation: 14,
  } satisfies ViewStyle,
  primaryButton: {
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 18,
    elevation: 5,
  } satisfies ViewStyle,
} as const;

/** Màu theo loại ví / trạng thái (dạng tonal của Timo). */
export const toneMap = {
  primary: { bg: colors.secondaryContainer, fg: colors.primary, border: 'transparent' },
  success: { bg: colors.successContainer, fg: colors.onSuccessContainer, border: 'transparent' },
  danger: { bg: colors.errorContainer, fg: colors.onErrorContainer, border: 'transparent' },
  warning: { bg: colors.tertiaryContainer, fg: colors.onTertiaryContainer, border: 'transparent' },
  purple: { bg: colors.secondaryContainer, fg: colors.onSecondaryContainer, border: 'transparent' },
} as const;

export type Tone = keyof typeof toneMap;
