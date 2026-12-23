// Modal cho phép đổi địa chỉ máy chủ (backend) ngay trong app.
// Cần thiết vì APK được cài trên nhiều máy, mỗi máy/mỗi mạng có IP máy chủ khác nhau.
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  DEFAULT_API_URL,
  getServerHost,
  inferScheme,
  isCustomServer,
  normalizeServerUrl,
  resetServerUrl,
  setServerUrl,
} from '@/config/api';
import { colors, radius, shadow, type } from '@/theme/tokens';

type Props = {
  visible: boolean;
  onClose: () => void;
};

export function ServerAddressModal({ visible, onClose }: Props) {
  const [value, setValue] = useState('');
  const [focused, setFocused] = useState(false);
  const [saving, setSaving] = useState(false);

  // Hiển thị đúng giao thức sẽ dùng: IP trong LAN -> http, tên miền (vd Render) -> https.
  const scheme = inferScheme(value);

  // Mỗi lần modal hiện ra thì nạp đúng địa chỉ đang dùng.
  const handleShow = () => {
    setValue(getServerHost());
    setSaving(false);
  };

  const onSave = async () => {
    const normalized = normalizeServerUrl(value);
    if (!normalized) {
      Alert.alert(
        'Địa chỉ không hợp lệ',
        'Nhập IP máy tính chạy backend (ví dụ 192.168.1.104:8083)\nhoặc tên miền server (ví dụ n-t-t-ngh-p-2.onrender.com).',
      );
      return;
    }

    setSaving(true);
    try {
      await setServerUrl(value);
      Alert.alert(
        'Đã lưu địa chỉ máy chủ',
        `App sẽ kết nối tới ${getServerHost()}.\nNếu đang đăng nhập, hãy đăng xuất rồi đăng nhập lại.`,
      );
      onClose();
    } catch {
      Alert.alert('Không lưu được', 'Vui lòng thử lại.');
    } finally {
      setSaving(false);
    }
  };

  const onReset = async () => {
    await resetServerUrl();
    Alert.alert(
      'Đã dùng địa chỉ mặc định',
      `App sẽ kết nối tới ${DEFAULT_API_URL.replace(/^https?:\/\//i, '')}.`,
    );
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onShow={handleShow}
      onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

        <View style={styles.sheet}>
          <Text style={styles.title}>Địa chỉ máy chủ</Text>
          <Text style={styles.desc}>
            Nhập IP máy tính đang chạy backend (dùng chung Wi-Fi) hoặc tên miền
            server đã deploy (ví dụ Render). App tự chọn http/https phù hợp.
          </Text>

          <View
            style={[styles.inputWrap, focused && styles.inputWrapFocused]}>
            <Text style={styles.prefix}>{scheme}://</Text>
            <TextInput
              style={styles.input}
              value={value}
              onChangeText={(text) =>
                setValue(text.replace(/^https?:\/\//i, ''))
              }
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              placeholder="n-t-t-ngh-p-2.onrender.com"
              placeholderTextColor={colors.outline}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              editable={!saving}
            />
          </View>

          <Text style={styles.hint}>
            IP trong LAN → http · Tên miền → https · Không cần gõ http:// hay
            /api
          </Text>

          <Pressable
            disabled={saving}
            onPress={() => void onSave()}
            style={({ pressed }) => [
              styles.primaryBtn,
              (pressed || saving) && styles.pressed,
            ]}>
            {saving ? (
              <ActivityIndicator color={colors.onPrimary} />
            ) : (
              <Text style={styles.primaryText}>Lưu và kết nối</Text>
            )}
          </Pressable>

          <View style={styles.row}>
            <Pressable
              onPress={onClose}
              style={({ pressed }) => [styles.ghostBtn, pressed && styles.pressed]}>
              <Text style={styles.ghostText}>Đóng</Text>
            </Pressable>

            {isCustomServer() ? (
              <Pressable
                onPress={() => void onReset()}
                style={({ pressed }) => [
                  styles.ghostBtn,
                  pressed && styles.pressed,
                ]}>
                <Text style={styles.ghostText}>Dùng mặc định</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(29, 26, 35, 0.45)',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: 20,
    gap: 12,
    ...shadow.card,
  },
  title: {
    ...type.titleMd,
    color: colors.onSurface,
  },
  desc: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    paddingHorizontal: 16,
    backgroundColor: colors.background,
    borderRadius: radius.DEFAULT,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  inputWrapFocused: {
    borderColor: colors.primary,
  },
  prefix: {
    ...type.bodyMd,
    color: colors.outline,
  },
  input: {
    flex: 1,
    minHeight: 40,
    paddingVertical: 0,
    textAlignVertical: 'center',
    ...type.bodyMd,
    color: colors.onSurface,
  },
  hint: {
    ...type.bodySm,
    color: colors.outline,
  },
  primaryBtn: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    ...shadow.primaryButton,
  },
  primaryText: {
    ...type.labelLg,
    color: colors.onPrimary,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  ghostBtn: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    backgroundColor: colors.background,
  },
  ghostText: {
    ...type.labelMd,
    color: colors.onSurface,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.97 }],
  },
});
