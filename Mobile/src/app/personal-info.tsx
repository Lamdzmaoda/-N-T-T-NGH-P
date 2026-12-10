// Màn hình Thông tin cá nhân (xem & chỉnh sửa tài khoản)
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import {
  ArrowLeft,
  AtSign,
  Camera,
  ChevronRight,
  Coins,
  Eye,
  EyeOff,
  Lock,
  Mail,
  UserPen,
} from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Card } from '@/components/ui/card';
import { IconChip } from '@/components/ui/icon-chip';
import { TextField } from '@/components/ui/text-field';
import { getErrorMessage } from '@/lib/errorHandler';
import { toast } from '@/lib/toast';
import { authService } from '@/services/authService';
import { useAuthStore } from '@/stores/useAuthStore';
import { personalInfoStyles as styles } from '@/styles/personal-info.styles';
import { sheetStyles as sheet } from '@/styles/sheet.styles';
import { colors, radius, type } from '@/theme/tokens';

const CURRENCIES = [
  { code: 'VND', label: 'VND (₫) — Việt Nam Đồng' },
  { code: 'USD', label: 'USD ($) — Đô la Mỹ' },
  { code: 'EUR', label: 'EUR (€) — Euro' },
  { code: 'JPY', label: 'JPY (¥) — Yên Nhật' },
];

function formatCurrencyLabel(code?: string) {
  const c = (code || 'VND').toUpperCase();
  if (c === 'USD') return 'USD ($)';
  if (c === 'EUR') return 'EUR (€)';
  if (c === 'JPY') return 'JPY (¥)';
  return 'VND (₫)';
}

type EditModalKind = 'password' | 'username' | 'currency' | 'email' | 'profile' | null;

export default function PersonalInfoScreen() {
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const fetchMe = useAuthStore((s) => s.fetchMe);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const changeUsername = useAuthStore((s) => s.changeUsername);
  const changeCurrency = useAuthStore((s) => s.changeCurrency);
  const sendChangeEmailOtp = useAuthStore((s) => s.sendChangeEmailOtp);
  const verifyChangeEmail = useAuthStore((s) => s.verifyChangeEmail);
  const signOut = useAuthStore((s) => s.signOut);

  const { focus } = useLocalSearchParams<{ focus?: string }>();
  const fetchedRef = useRef(false);

  const [activeModal, setActiveModal] = useState<EditModalKind>(
    focus === 'password' ? 'password' : null,
  );
  const [submitting, setSubmitting] = useState(false);

  // Form đổi mật khẩu
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // Form đổi tên đăng nhập
  const [usernameInput, setUsernameInput] = useState('');

  // Form đổi tiền tệ
  const [selectedCurrency, setSelectedCurrency] = useState(user?.currency ?? 'VND');

  // Form đổi Gmail + OTP
  const [emailInput, setEmailInput] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);

  // Form sửa họ tên & số điện thoại
  const [fullNameInput, setFullNameInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');

  useEffect(() => {
    if (fetchedRef.current) return;
    fetchedRef.current = true;
    void fetchMe().catch(() => {});
  }, [fetchMe]);

  const displayName = user?.full_name?.trim() || user?.username || 'Người dùng';
  const initial = displayName.charAt(0).toUpperCase();
  const avatarUrl = user?.avatarUrl ?? null;

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const onPickAvatar = () => {
    Alert.alert(
      'Đổi ảnh đại diện',
      'Dự án chưa cài thư viện chọn ảnh (expo-image-picker) nên tạm thời chưa thể đổi ảnh.',
    );
  };

  const openModal = (kind: Exclude<EditModalKind, null>) => {
    if (kind === 'password') {
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowOld(false);
      setShowNew(false);
      setShowConfirm(false);
    } else if (kind === 'username') {
      setUsernameInput(user?.username ?? '');
    } else if (kind === 'currency') {
      setSelectedCurrency(user?.currency ?? 'VND');
    } else if (kind === 'email') {
      setEmailInput('');
      setOtpInput('');
      setOtpSent(false);
    } else if (kind === 'profile') {
      setFullNameInput(user?.full_name ?? '');
      setPhoneInput(user?.phone ?? '');
    }
    setActiveModal(kind);
  };

  const closeModal = () => setActiveModal(null);

  const handleChangePassword = async () => {
    if (!oldPassword || !newPassword) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới.');
      return;
    }
    if (newPassword.length < 8) {
      Alert.alert('Mật khẩu quá ngắn', 'Mật khẩu mới phải có ít nhất 8 ký tự.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Mật khẩu không khớp', 'Mật khẩu xác nhận không khớp với mật khẩu mới.');
      return;
    }
    setSubmitting(true);
    try {
      await authService.changePassword({ oldPassword, newPassword, confirmPassword });
      toast.success('Đổi mật khẩu thành công!');
      closeModal();
    } catch (error) {
      Alert.alert('Đổi mật khẩu thất bại', getErrorMessage(error, 'Không thể đổi mật khẩu'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleChangeUsername = async () => {
    const trimmed = usernameInput.trim();
    if (trimmed.length < 4) {
      Alert.alert('Tên đăng nhập quá ngắn', 'Tên đăng nhập phải có ít nhất 4 ký tự.');
      return;
    }
    if (trimmed === user?.username) {
      closeModal();
      return;
    }
    setSubmitting(true);
    const ok = await changeUsername(trimmed);
    setSubmitting(false);
    if (ok) closeModal();
  };

  const handleChangeCurrency = async () => {
    setSubmitting(true);
    const ok = await changeCurrency(selectedCurrency);
    setSubmitting(false);
    if (ok) closeModal();
  };

  const handleSendEmailOtp = async () => {
    const trimmed = emailInput.trim().toLowerCase();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      Alert.alert('Gmail chưa hợp lệ', 'Vui lòng nhập đúng địa chỉ Gmail mới.');
      return;
    }
    if (trimmed === user?.email?.toLowerCase()) {
      Alert.alert('Trùng Gmail hiện tại', 'Vui lòng nhập một địa chỉ Gmail khác.');
      return;
    }
    setSendingOtp(true);
    const ok = await sendChangeEmailOtp(trimmed);
    setSendingOtp(false);
    if (ok) setOtpSent(true);
  };

  const handleVerifyChangeEmail = async () => {
    const trimmedEmail = emailInput.trim().toLowerCase();
    const trimmedOtp = otpInput.trim();
    if (!otpSent) {
      Alert.alert('Chưa gửi mã OTP', 'Vui lòng bấm "Gửi mã OTP" tới Gmail mới trước.');
      return;
    }
    if (trimmedOtp.length < 6) {
      Alert.alert('Mã OTP chưa đủ', 'Vui lòng nhập đủ 6 chữ số OTP đã gửi về Gmail mới.');
      return;
    }
    setSubmitting(true);
    const ok = await verifyChangeEmail(trimmedEmail, trimmedOtp);
    setSubmitting(false);
    if (ok) closeModal();
  };

  const handleSaveProfile = async () => {
    if (!fullNameInput.trim()) {
      Alert.alert('Thiếu họ tên', 'Vui lòng nhập tên người dùng.');
      return;
    }
    if (phoneInput.trim().length < 10) {
      Alert.alert('Số điện thoại chưa hợp lệ', 'Số điện thoại phải có ít nhất 10 chữ số.');
      return;
    }
    setSubmitting(true);
    try {
      await updateProfile({
        full_name: fullNameInput.trim(),
        phone: phoneInput.trim(),
      });
      closeModal();
    } catch {
      // Store đã hiện toast lỗi
    } finally {
      setSubmitting(false);
    }
  };

  const onLogout = () => {
    Alert.alert('Đăng xuất', 'Bạn có chắc muốn đăng xuất khỏi MoniQ?', [
      { text: 'Huỷ', style: 'cancel' },
      {
        text: 'Đăng xuất',
        style: 'destructive',
        onPress: async () => {
          await signOut();
          router.replace('/login');
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Quay lại"
          onPress={goBack}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
          <ArrowLeft size={20} color={colors.onSurface} strokeWidth={1.75} />
        </Pressable>
        <Text style={styles.headerTitle}>Thông tin cá nhân</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
        {/* Thẻ danh tính */}
        <Card style={styles.identityCard}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Đổi ảnh đại diện"
            onPress={onPickAvatar}
            style={({ pressed }) => [styles.avatarWrap, pressed && styles.pressed]}>
            <View style={styles.avatar}>
              {avatarUrl ? (
                <Image source={avatarUrl} style={styles.avatarImage} contentFit="cover" />
              ) : (
                <Text style={styles.avatarText}>{initial}</Text>
              )}
            </View>
            <View style={styles.cameraBadge}>
              <Camera size={12} color={colors.primary} strokeWidth={2} />
            </View>
          </Pressable>

          <View style={styles.identityInfo}>
            <Text style={styles.name} numberOfLines={1}>
              {displayName}
            </Text>
            <Text style={styles.email} numberOfLines={1}>
              {user?.email ?? 'user@moniq.vn'}
            </Text>
          </View>

          <View style={styles.proBadge}>
            <Text style={styles.proBadgeText}>PRO</Text>
          </View>
        </Card>

        {/* PHẦN TRÊN: CHỈ HIỂN THỊ THÔNG TIN ĐÃ ĐĂNG NHẬP (KHÔNG SỬA TRỰC TIẾP) */}
        <Card style={styles.formCard}>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Tên người dùng</Text>
            <View style={styles.staticBox}>
              <Text style={styles.staticText}>{user?.full_name?.trim() || 'Chưa cập nhật'}</Text>
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Tên đăng nhập</Text>
            <View style={styles.staticBox}>
              <Text style={styles.staticText}>{user?.username ?? ''}</Text>
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Gmail</Text>
            <View style={styles.staticBox}>
              <Text style={styles.staticText}>{user?.email ?? ''}</Text>
            </View>
          </View>

          <View style={styles.row}>
            <View style={styles.rowItem}>
              <Text style={styles.fieldLabel}>Số điện thoại</Text>
              <View style={styles.staticBox}>
                <Text style={styles.staticText}>{user?.phone?.trim() || 'Chưa cập nhật'}</Text>
              </View>
            </View>

            <View style={styles.rowItem}>
              <Text style={styles.fieldLabel}>Tiền tệ</Text>
              <View style={styles.staticBox}>
                <Text style={styles.staticText}>{formatCurrencyLabel(user?.currency)}</Text>
              </View>
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Mật khẩu</Text>
            <View style={styles.staticBox}>
              <Text style={styles.passwordDots}>••••••••</Text>
            </View>
          </View>

          <Text style={styles.helper}>
            Thông tin phía trên chỉ hiển thị theo tài khoản đang đăng nhập. Nếu muốn thay đổi, vui lòng chọn ở mục bên dưới.
          </Text>
        </Card>

        {/* PHẦN DƯỚI: BẠN MUỐN SỬA ĐỔI */}
        <View style={local.section}>
          <Text style={local.sectionLabel}>Bạn muốn sửa đổi</Text>
          <Card padded={false} style={local.menuCard}>
            <Pressable
              onPress={() => openModal('password')}
              style={({ pressed }) => [local.menuRow, pressed && styles.pressed]}>
              <IconChip icon={Lock} tone="primary" size={40} />
              <View style={local.menuInfo}>
                <Text style={local.menuTitle}>Đổi mật khẩu</Text>
                <Text style={local.menuHint}>Thay đổi mật khẩu đăng nhập tài khoản</Text>
              </View>
              <ChevronRight size={20} color={colors.onSurfaceVariant} strokeWidth={1.75} />
            </Pressable>

            <Pressable
              onPress={() => openModal('username')}
              style={({ pressed }) => [local.menuRow, local.rowDivider, pressed && styles.pressed]}>
              <IconChip icon={AtSign} tone="purple" size={40} />
              <View style={local.menuInfo}>
                <Text style={local.menuTitle}>Đổi tên đăng nhập</Text>
                <Text style={local.menuHint}>Hiện tại: {user?.username}</Text>
              </View>
              <ChevronRight size={20} color={colors.onSurfaceVariant} strokeWidth={1.75} />
            </Pressable>

            <Pressable
              onPress={() => openModal('currency')}
              style={({ pressed }) => [local.menuRow, local.rowDivider, pressed && styles.pressed]}>
              <IconChip icon={Coins} tone="warning" size={40} />
              <View style={local.menuInfo}>
                <Text style={local.menuTitle}>Đổi tiền tệ</Text>
                <Text style={local.menuHint}>Đang dùng: {formatCurrencyLabel(user?.currency)}</Text>
              </View>
              <ChevronRight size={20} color={colors.onSurfaceVariant} strokeWidth={1.75} />
            </Pressable>

            <Pressable
              onPress={() => openModal('email')}
              style={({ pressed }) => [local.menuRow, local.rowDivider, pressed && styles.pressed]}>
              <IconChip icon={Mail} tone="success" size={40} />
              <View style={local.menuInfo}>
                <Text style={local.menuTitle}>Đổi Gmail</Text>
                <Text style={local.menuHint}>Gửi mã OTP xác nhận về Gmail mới</Text>
              </View>
              <ChevronRight size={20} color={colors.onSurfaceVariant} strokeWidth={1.75} />
            </Pressable>

            <Pressable
              onPress={() => openModal('profile')}
              style={({ pressed }) => [local.menuRow, local.rowDivider, pressed && styles.pressed]}>
              <IconChip icon={UserPen} tone="primary" size={40} />
              <View style={local.menuInfo}>
                <Text style={local.menuTitle}>Sửa họ tên &amp; số điện thoại</Text>
                <Text style={local.menuHint}>Cập nhật tên hiển thị và SĐT liên hệ</Text>
              </View>
              <ChevronRight size={20} color={colors.onSurfaceVariant} strokeWidth={1.75} />
            </Pressable>
          </Card>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Đăng xuất"
          onPress={onLogout}
          style={({ pressed }) => [styles.logoutButton, pressed && styles.pressed]}>
          <Text style={styles.logoutText}>Đăng xuất</Text>
        </Pressable>
      </ScrollView>

      {/* MODAL ĐỔI MẬT KHẨU */}
      <Modal
        visible={activeModal === 'password'}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={closeModal}>
        <View style={sheet.modalRoot}>
          <Pressable onPress={closeModal} style={sheet.modalBackdrop} />
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView
              bounces={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={[
                sheet.sheet,
                { paddingBottom: Math.max(insets.bottom, 20) },
              ]}>
              <View style={sheet.sheetHeader}>
                <Text style={sheet.sheetTitle}>Đổi mật khẩu</Text>
                <Text style={sheet.sheetHint}>Nhập mật khẩu hiện tại và mật khẩu mới (tối thiểu 8 ký tự).</Text>
              </View>

              <Text style={sheet.sheetLabel}>Mật khẩu hiện tại</Text>
              <TextField
                value={oldPassword}
                onChangeText={setOldPassword}
                placeholder="Nhập mật khẩu hiện tại"
                secureTextEntry={!showOld}
                right={
                  <Pressable onPress={() => setShowOld((v) => !v)} hitSlop={8}>
                    {showOld ? <EyeOff size={18} color={colors.muted} /> : <Eye size={18} color={colors.muted} />}
                  </Pressable>
                }
              />

              <Text style={sheet.sheetLabel}>Mật khẩu mới</Text>
              <TextField
                value={newPassword}
                onChangeText={setNewPassword}
                placeholder="Ít nhất 8 ký tự"
                secureTextEntry={!showNew}
                right={
                  <Pressable onPress={() => setShowNew((v) => !v)} hitSlop={8}>
                    {showNew ? <EyeOff size={18} color={colors.muted} /> : <Eye size={18} color={colors.muted} />}
                  </Pressable>
                }
              />

              <Text style={sheet.sheetLabel}>Xác nhận mật khẩu mới</Text>
              <TextField
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="Nhập lại mật khẩu mới"
                secureTextEntry={!showConfirm}
                right={
                  <Pressable onPress={() => setShowConfirm((v) => !v)} hitSlop={8}>
                    {showConfirm ? <EyeOff size={18} color={colors.muted} /> : <Eye size={18} color={colors.muted} />}
                  </Pressable>
                }
              />

              <View style={sheet.actions}>
                <Pressable onPress={closeModal} style={[sheet.cancelBtn]}>
                  <Text style={sheet.cancelText}>Hủy</Text>
                </Pressable>
                <Pressable
                  disabled={submitting}
                  onPress={() => void handleChangePassword()}
                  style={[sheet.saveBtn, submitting && sheet.saveBtnDisabled]}>
                  <Text style={sheet.saveText}>{submitting ? 'Đang đổi...' : 'Đổi mật khẩu'}</Text>
                </Pressable>
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* MODAL ĐỔI TÊN ĐĂNG NHẬP */}
      <Modal
        visible={activeModal === 'username'}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={closeModal}>
        <View style={sheet.modalRoot}>
          <Pressable onPress={closeModal} style={sheet.modalBackdrop} />
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <View style={[sheet.sheet, { paddingBottom: Math.max(insets.bottom, 20) }]}>
              <View style={sheet.sheetHeader}>
                <Text style={sheet.sheetTitle}>Đổi tên đăng nhập</Text>
                <Text style={sheet.sheetHint}>Tên đăng nhập mới phải có ít nhất 4 ký tự và chưa được sử dụng.</Text>
              </View>
              <Text style={sheet.sheetLabel}>Tên đăng nhập mới</Text>
              <TextInput
                value={usernameInput}
                onChangeText={setUsernameInput}
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="VD: nam.nguyen"
                placeholderTextColor={colors.faint}
                style={sheet.input}
              />
              <View style={sheet.actions}>
                <Pressable onPress={closeModal} style={sheet.cancelBtn}>
                  <Text style={sheet.cancelText}>Hủy</Text>
                </Pressable>
                <Pressable
                  disabled={submitting}
                  onPress={() => void handleChangeUsername()}
                  style={[sheet.saveBtn, submitting && sheet.saveBtnDisabled]}>
                  <Text style={sheet.saveText}>{submitting ? 'Đang lưu...' : 'Lưu tên đăng nhập'}</Text>
                </Pressable>
              </View>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* MODAL ĐỔI TIỀN TỆ */}
      <Modal
        visible={activeModal === 'currency'}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={closeModal}>
        <View style={sheet.modalRoot}>
          <Pressable onPress={closeModal} style={sheet.modalBackdrop} />
          <View style={[sheet.sheet, { paddingBottom: Math.max(insets.bottom, 20) }]}>
            <View style={sheet.sheetHeader}>
              <Text style={sheet.sheetTitle}>Đổi đơn vị tiền tệ</Text>
              <Text style={sheet.sheetHint}>Chọn loại tiền tệ hiển thị mặc định cho tài khoản.</Text>
            </View>
            <View style={{ gap: 8 }}>
              {CURRENCIES.map((c) => {
                const active = selectedCurrency === c.code;
                return (
                  <Pressable
                    key={c.code}
                    onPress={() => setSelectedCurrency(c.code)}
                    style={[sheet.chip, active && sheet.chipActive, { justifyContent: 'flex-start', paddingHorizontal: 16 }]}>
                    <Text style={[sheet.chipText, active && sheet.chipTextActive]}>{c.label}</Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={sheet.actions}>
              <Pressable onPress={closeModal} style={sheet.cancelBtn}>
                <Text style={sheet.cancelText}>Hủy</Text>
              </Pressable>
              <Pressable
                disabled={submitting}
                onPress={() => void handleChangeCurrency()}
                style={[sheet.saveBtn, submitting && sheet.saveBtnDisabled]}>
                <Text style={sheet.saveText}>{submitting ? 'Đang lưu...' : 'Lưu tiền tệ'}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL ĐỔI GMAIL KÈM XÁC THỰC OTP */}
      <Modal
        visible={activeModal === 'email'}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={closeModal}>
        <View style={sheet.modalRoot}>
          <Pressable onPress={closeModal} style={sheet.modalBackdrop} />
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView
              bounces={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={[
                sheet.sheet,
                { paddingBottom: Math.max(insets.bottom, 20) },
              ]}>
              <View style={sheet.sheetHeader}>
                <Text style={sheet.sheetTitle}>Đổi Gmail</Text>
                <Text style={sheet.sheetHint}>
                  Nhập Gmail mới rồi bấm Gửi mã OTP, sau đó nhập mã 6 số để xác nhận thay đổi.
                </Text>
              </View>

              <Text style={sheet.sheetLabel}>Gmail mới</Text>
              <View style={local.otpRow}>
                <TextInput
                  value={emailInput}
                  onChangeText={setEmailInput}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  placeholder="tenmoi@gmail.com"
                  placeholderTextColor={colors.faint}
                  style={[sheet.input, { flex: 1 }]}
                />
                <Pressable
                  disabled={sendingOtp}
                  onPress={() => void handleSendEmailOtp()}
                  style={[local.sendOtpBtn, sendingOtp && sheet.saveBtnDisabled]}>
                  <Text style={local.sendOtpText}>
                    {sendingOtp ? 'Đang gửi...' : otpSent ? 'Gửi lại' : 'Gửi mã OTP'}
                  </Text>
                </Pressable>
              </View>

              {otpSent ? (
                <>
                  <Text style={sheet.sheetLabel}>Mã OTP xác nhận (6 chữ số)</Text>
                  <TextInput
                    value={otpInput}
                    onChangeText={(text) => setOtpInput(text.replace(/[^0-9]/g, '').slice(0, 6))}
                    keyboardType="number-pad"
                    maxLength={6}
                    placeholder="••••••"
                    placeholderTextColor={colors.faint}
                    style={sheet.amountInput}
                  />
                </>
              ) : null}

              <View style={sheet.actions}>
                <Pressable onPress={closeModal} style={sheet.cancelBtn}>
                  <Text style={sheet.cancelText}>Hủy</Text>
                </Pressable>
                <Pressable
                  disabled={submitting || !otpSent}
                  onPress={() => void handleVerifyChangeEmail()}
                  style={[sheet.saveBtn, (submitting || !otpSent) && sheet.saveBtnDisabled]}>
                  <Text style={sheet.saveText}>
                    {submitting ? 'Đang xác nhận...' : 'Xác nhận đổi Gmail'}
                  </Text>
                </Pressable>
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* MODAL SỬA HỌ TÊN & SỐ ĐIỆN THOẠI */}
      <Modal
        visible={activeModal === 'profile'}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={closeModal}>
        <View style={sheet.modalRoot}>
          <Pressable onPress={closeModal} style={sheet.modalBackdrop} />
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <View style={[sheet.sheet, { paddingBottom: Math.max(insets.bottom, 20) }]}>
              <View style={sheet.sheetHeader}>
                <Text style={sheet.sheetTitle}>Sửa họ tên &amp; số điện thoại</Text>
              </View>
              <Text style={sheet.sheetLabel}>Tên người dùng</Text>
              <TextInput
                value={fullNameInput}
                onChangeText={setFullNameInput}
                placeholder="Nguyễn Văn Nam"
                placeholderTextColor={colors.faint}
                style={sheet.input}
              />
              <Text style={sheet.sheetLabel}>Số điện thoại</Text>
              <TextInput
                value={phoneInput}
                onChangeText={setPhoneInput}
                keyboardType="phone-pad"
                placeholder="0912345678"
                placeholderTextColor={colors.faint}
                style={sheet.input}
              />
              <View style={sheet.actions}>
                <Pressable onPress={closeModal} style={sheet.cancelBtn}>
                  <Text style={sheet.cancelText}>Hủy</Text>
                </Pressable>
                <Pressable
                  disabled={submitting}
                  onPress={() => void handleSaveProfile()}
                  style={[sheet.saveBtn, submitting && sheet.saveBtnDisabled]}>
                  <Text style={sheet.saveText}>{submitting ? 'Đang lưu...' : 'Lưu thay đổi'}</Text>
                </Pressable>
              </View>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const local = StyleSheet.create({
  section: {
    gap: 8,
  },
  sectionLabel: {
    ...type.labelMd,
    color: colors.onSurfaceVariant,
    textTransform: 'uppercase',
    paddingHorizontal: 4,
  },
  menuCard: {
    paddingHorizontal: 16,
    paddingVertical: 4,
    borderWidth: 0,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
  },
  rowDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
  },
  menuInfo: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  menuTitle: {
    ...type.titleSm,
    color: colors.onSurface,
  },
  menuHint: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },
  otpRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sendOtpBtn: {
    minHeight: 46,
    paddingHorizontal: 14,
    borderRadius: radius.control,
    backgroundColor: colors.secondaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendOtpText: {
    ...type.labelMd,
    color: colors.onSecondaryContainer,
  },
});
