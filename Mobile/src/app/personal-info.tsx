import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Camera, Eye, EyeOff, Lock } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { TextField } from '@/components/ui/text-field';
import { getErrorMessage } from '@/lib/errorHandler';
import { toast } from '@/lib/toast';
import { authService } from '@/services/authService';
import { useAuthStore } from '@/stores/useAuthStore';
import { personalInfoStyles as styles } from '@/styles/personal-info.styles';
import { colors } from '@/theme/tokens';

export default function PersonalInfoScreen() {
  const user = useAuthStore((s) => s.user);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const fetchMe = useAuthStore((s) => s.fetchMe);
  const signOut = useAuthStore((s) => s.signOut);

  const { focus } = useLocalSearchParams<{ focus?: string }>();

  const [fullName, setFullName] = useState(user?.full_name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [twoFactor, setTwoFactor] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const [passwordOpen, setPasswordOpen] = useState(focus === 'password');
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  const fetchedRef = useRef(false);

  // Lấy dữ liệu mới nhất từ backend khi mở màn hình (chỉ 1 lần).
  useEffect(() => {
    if (fetchedRef.current) return;
    fetchedRef.current = true;
    void fetchMe().catch(() => {
      // fetchMe đã hiển thị toast lỗi; vẫn giữ dữ liệu từ store.
    });
  }, [fetchMe]);

  // Đồng bộ form khi store nhận dữ liệu mới (fetchMe / updateProfile).
  // Dùng mẫu "adjust state during render" thay vì setState trong effect.
  const [syncedUser, setSyncedUser] = useState({
    fullName: user?.full_name ?? '',
    phone: user?.phone ?? '',
  });
  const storeFullName = user?.full_name ?? '';
  const storePhone = user?.phone ?? '';
  if (syncedUser.fullName !== storeFullName || syncedUser.phone !== storePhone) {
    setSyncedUser({ fullName: storeFullName, phone: storePhone });
    setFullName(storeFullName);
    setPhone(storePhone);
  }

  // Tự ẩn banner "Đã lưu".
  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(false), 2500);
    return () => clearTimeout(timer);
  }, [saved]);

  const displayName = user?.full_name?.trim() || user?.username || 'Người dùng';
  const initial = displayName.charAt(0).toUpperCase();
  const avatarUrl = user?.avatarUrl ?? null;

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  // TODO: backend đã có authService.uploadAvatar nhưng dự án chưa cài expo-image-picker.
  // Khi bổ sung thư viện: launchImageLibraryAsync → uploadAvatar({ uri, name, type }).
  const onPickAvatar = () => {
    Alert.alert(
      'Đổi ảnh đại diện',
      'Dự án chưa cài thư viện chọn ảnh (expo-image-picker) nên tạm thời chưa thể đổi ảnh. Ảnh đại diện hiện được đồng bộ từ tài khoản.',
    );
  };

  const onSave = async () => {
    if (!fullName.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập họ và tên.');
      return;
    }

    setSaving(true);
    try {
      await updateProfile({ full_name: fullName.trim(), phone: phone.trim() });
      setSaved(true);
    } catch {
      // Store đã hiển thị toast lỗi.
    } finally {
      setSaving(false);
    }
  };

  const closePasswordModal = () => {
    setPasswordOpen(false);
    setOldPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setShowOld(false);
    setShowNew(false);
    setShowConfirm(false);
  };

  const onChangePassword = async () => {
    if (!oldPassword || !newPassword || !confirmPassword) {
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

    setChangingPassword(true);
    try {
      await authService.changePassword({
        oldPassword,
        newPassword,
        confirmPassword,
      });
      toast.success('Đổi mật khẩu thành công!');
      closePasswordModal();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Đổi mật khẩu thất bại'));
    } finally {
      setChangingPassword(false);
    }
  };

  const onLogout = () => {
    Alert.alert('Đăng xuất', 'Bạn có chắc muốn đăng xuất khỏi PFT?', [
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
          accessibilityLabel="Quay lại Tôi và Tiện ích"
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
              {user?.email ?? 'user@pft.vn'}
            </Text>
          </View>

          <View style={styles.proBadge}>
            <Text style={styles.proBadgeText}>PRO</Text>
          </View>
        </Card>

        {/* Form chỉnh sửa */}
        <Card style={styles.formCard}>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Tên người dùng</Text>
            <TextField
              value={fullName}
              onChangeText={setFullName}
              placeholder="Nguyễn Văn Nam"
              autoCapitalize="words"
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Tên đăng nhập</Text>
            <TextField
              value={user?.username ?? ''}
              editable={false}
              placeholder="nam.nguyen"
              style={styles.readOnlyText}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Gmail</Text>
            <TextField
              value={user?.email ?? ''}
              editable={false}
              keyboardType="email-address"
              autoCapitalize="none"
              style={styles.readOnlyText}
            />
            <Text style={styles.helper}>Email dùng để đăng nhập nên không thể thay đổi.</Text>
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Mật khẩu</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Đổi mật khẩu"
              onPress={() => setPasswordOpen(true)}
              style={({ pressed }) => [styles.passwordField, pressed && styles.pressed]}>
              <Text style={styles.passwordDots}>••••••••</Text>
              <View style={styles.passwordAction}>
                <Lock size={16} color={colors.primary} strokeWidth={1.75} />
                <Text style={styles.passwordActionText}>Đổi mật khẩu</Text>
              </View>
            </Pressable>
          </View>

          <View style={styles.row}>
            <View style={styles.rowItem}>
              <Text style={styles.fieldLabel}>Điện thoại</Text>
              <TextField
                value={phone}
                onChangeText={setPhone}
                placeholder="0912 345 678"
                keyboardType="phone-pad"
              />
            </View>

            <View style={styles.rowItem}>
              <Text style={styles.fieldLabel}>Tiền tệ</Text>
              <View style={styles.staticBox}>
                <Text style={styles.staticText}>VND (₫)</Text>
              </View>
            </View>
          </View>

          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Xác thực 2 bước (2FA)</Text>
            <Switch
              value={twoFactor}
              onValueChange={setTwoFactor}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={colors.surface}
            />
          </View>

          {saved ? (
            <View style={styles.successBanner}>
              <Text style={styles.successBannerText}>Đã lưu thay đổi thông tin tài khoản</Text>
            </View>
          ) : null}

          <View style={styles.actions}>
            <Button
              label={saving ? 'Đang lưu...' : 'Lưu thay đổi'}
              loading={saving}
              disabled={saving}
              onPress={() => void onSave()}
              style={styles.saveButton}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Đăng xuất"
              onPress={onLogout}
              style={({ pressed }) => [styles.logoutButton, pressed && styles.pressed]}>
              <Text style={styles.logoutText}>Đăng xuất</Text>
            </Pressable>
          </View>
        </Card>
      </ScrollView>

      {/* Modal đổi mật khẩu */}
      <Modal
        visible={passwordOpen}
        transparent
        animationType="fade"
        onRequestClose={closePasswordModal}>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={styles.modalScroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>Đổi mật khẩu</Text>
              <Text style={styles.modalSubtitle}>
                Mật khẩu mới cần tối thiểu 8 ký tự và khác mật khẩu hiện tại.
              </Text>

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Mật khẩu hiện tại</Text>
                <TextField
                  value={oldPassword}
                  onChangeText={setOldPassword}
                  placeholder="Nhập mật khẩu hiện tại"
                  secureTextEntry={!showOld}
                  autoCapitalize="none"
                  autoCorrect={false}
                  right={
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={showOld ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      onPress={() => setShowOld((v) => !v)}
                      hitSlop={8}>
                      {showOld ? (
                        <EyeOff size={20} color={colors.onSurfaceVariant} strokeWidth={1.75} />
                      ) : (
                        <Eye size={20} color={colors.onSurfaceVariant} strokeWidth={1.75} />
                      )}
                    </Pressable>
                  }
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Mật khẩu mới</Text>
                <TextField
                  value={newPassword}
                  onChangeText={setNewPassword}
                  placeholder="Tối thiểu 8 ký tự"
                  secureTextEntry={!showNew}
                  autoCapitalize="none"
                  autoCorrect={false}
                  right={
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={showNew ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      onPress={() => setShowNew((v) => !v)}
                      hitSlop={8}>
                      {showNew ? (
                        <EyeOff size={20} color={colors.onSurfaceVariant} strokeWidth={1.75} />
                      ) : (
                        <Eye size={20} color={colors.onSurfaceVariant} strokeWidth={1.75} />
                      )}
                    </Pressable>
                  }
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Xác nhận mật khẩu mới</Text>
                <TextField
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="Nhập lại mật khẩu mới"
                  secureTextEntry={!showConfirm}
                  autoCapitalize="none"
                  autoCorrect={false}
                  right={
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={showConfirm ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      onPress={() => setShowConfirm((v) => !v)}
                      hitSlop={8}>
                      {showConfirm ? (
                        <EyeOff size={20} color={colors.onSurfaceVariant} strokeWidth={1.75} />
                      ) : (
                        <Eye size={20} color={colors.onSurfaceVariant} strokeWidth={1.75} />
                      )}
                    </Pressable>
                  }
                />
              </View>

              <View style={styles.modalActions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Huỷ đổi mật khẩu"
                  disabled={changingPassword}
                  onPress={closePasswordModal}
                  style={({ pressed }) => [
                    styles.modalButton,
                    styles.modalCancel,
                    pressed && styles.pressed,
                  ]}>
                  <Text style={styles.modalCancelText}>Huỷ</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Xác nhận đổi mật khẩu"
                  disabled={changingPassword}
                  onPress={() => void onChangePassword()}
                  style={({ pressed }) => [
                    styles.modalButton,
                    styles.modalSubmit,
                    (pressed || changingPassword) && styles.pressed,
                    changingPassword && { opacity: 0.7 },
                  ]}>
                  {changingPassword ? (
                    <ActivityIndicator size="small" color={colors.onPrimary} />
                  ) : (
                    <Text style={styles.modalSubmitText}>Xác nhận</Text>
                  )}
                </Pressable>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}
