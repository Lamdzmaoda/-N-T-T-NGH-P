// Màn hình Quản trị Vai trò & Quyền (Admin RBAC)
import { router } from 'expo-router';
import { ArrowLeft, Plus, Shield, Trash2, X } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';

import { Card } from '@/components/ui/card';
import { getErrorMessage } from '@/lib/errorHandler';
import { adminService } from '@/services/adminService';
import { colors } from '@/theme/tokens';
import type { AdminPermissionItem, AdminRoleItem } from '@/types/admin';

type Tab = 'ROLES' | 'PERMISSIONS';

export default function AdminRbacScreen() {
  const [tab, setTab] = useState<Tab>('ROLES');
  const [roles, setRoles] = useState<AdminRoleItem[]>([]);
  const [permissions, setPermissions] = useState<AdminPermissionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      const [r, p] = await Promise.all([
        adminService.getAdminRoles(),
        adminService.getAdminPermissions(),
      ]);
      setRoles(r ?? []);
      setPermissions(p ?? []);
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: getErrorMessage(error, 'Không tải được dữ liệu RBAC'),
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async () => {
    const trimmed = name.trim().toUpperCase();
    if (!trimmed) {
      Alert.alert('Thiếu tên', 'Vui lòng nhập tên vai trò / quyền.');
      return;
    }
    try {
      setSaving(true);
      if (tab === 'ROLES') {
        await adminService.createAdminRole({
          name: trimmed,
          description: description.trim() || undefined,
          permissions: [],
        });
        Toast.show({ type: 'success', text1: `Đã tạo vai trò ${trimmed}` });
      } else {
        await adminService.createAdminPermission({
          name: trimmed,
          description: description.trim() || undefined,
        });
        Toast.show({ type: 'success', text1: `Đã tạo quyền ${trimmed}` });
      }
      setModalOpen(false);
      setName('');
      setDescription('');
      await load(true);
    } catch (error) {
      Alert.alert('Lỗi', getErrorMessage(error, 'Không thể tạo mới'));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRole = (r: AdminRoleItem) => {
    Alert.alert('Xóa vai trò', `Bạn chắc muốn xóa vai trò "${r.name}"?`, [
      { text: 'Huỷ', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          try {
            await adminService.deleteAdminRole(r.name);
            Toast.show({ type: 'success', text1: `Đã xóa vai trò ${r.name}` });
            await load(true);
          } catch (error) {
            Alert.alert('Lỗi', getErrorMessage(error, 'Không thể xóa vai trò'));
          }
        },
      },
    ]);
  };

  const handleDeletePermission = (p: AdminPermissionItem) => {
    Alert.alert('Xóa quyền', `Bạn chắc muốn xóa quyền "${p.name}"?`, [
      { text: 'Huỷ', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          try {
            await adminService.deleteAdminPermission(p.name);
            Toast.show({ type: 'success', text1: `Đã xóa quyền ${p.name}` });
            await load(true);
          } catch (error) {
            Alert.alert('Lỗi', getErrorMessage(error, 'Không thể xóa quyền'));
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <ArrowLeft size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.title}>Vai trò & Quyền (RBAC)</Text>
        <Pressable
          onPress={() => {
            setName('');
            setDescription('');
            setModalOpen(true);
          }}
          style={styles.addBtn}>
          <Plus size={20} color={colors.onPrimary} />
        </Pressable>
      </View>

      <View style={styles.tabs}>
        <Pressable
          onPress={() => setTab('ROLES')}
          style={[styles.tabBtn, tab === 'ROLES' && styles.tabBtnActive]}>
          <Text style={[styles.tabText, tab === 'ROLES' && styles.tabTextActive]}>
            Vai trò ({roles.length})
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setTab('PERMISSIONS')}
          style={[styles.tabBtn, tab === 'PERMISSIONS' && styles.tabBtnActive]}>
          <Text style={[styles.tabText, tab === 'PERMISSIONS' && styles.tabTextActive]}>
            Quyền ({permissions.length})
          </Text>
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} />
          }>
          {tab === 'ROLES'
            ? roles.map((r) => (
                <Card key={r.name} style={styles.card}>
                  <View style={styles.row}>
                    <Shield size={18} color={colors.primary} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.name}>{r.name}</Text>
                      <Text style={styles.desc}>{r.description || 'Không có mô tả'}</Text>
                      <Text style={styles.meta}>
                        {r.userCount} người dùng · {r.permissions?.length ?? 0} quyền
                      </Text>
                    </View>
                    <Pressable onPress={() => handleDeleteRole(r)} style={styles.delBtn}>
                      <Trash2 size={18} color={colors.error} />
                    </Pressable>
                  </View>
                </Card>
              ))
            : permissions.map((p) => (
                <Card key={p.name} style={styles.card}>
                  <View style={styles.row}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.name}>{p.name}</Text>
                      <Text style={styles.desc}>{p.description || 'Không có mô tả'}</Text>
                      <Text style={styles.meta}>{p.roleCount} vai trò đang dùng</Text>
                    </View>
                    <Pressable onPress={() => handleDeletePermission(p)} style={styles.delBtn}>
                      <Trash2 size={18} color={colors.error} />
                    </Pressable>
                  </View>
                </Card>
              ))}
        </ScrollView>
      )}

      <Modal visible={modalOpen} transparent animationType="slide">
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>
                {tab === 'ROLES' ? 'Tạo vai trò mới' : 'Tạo quyền mới'}
              </Text>
              <Pressable onPress={() => setModalOpen(false)}>
                <X size={22} color={colors.onSurfaceVariant} />
              </Pressable>
            </View>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              autoCapitalize="characters"
              placeholder={tab === 'ROLES' ? 'VD: MODERATOR' : 'VD: APPROVE_POST'}
              placeholderTextColor={colors.outline}
            />
            <TextInput
              style={styles.input}
              value={description}
              onChangeText={setDescription}
              placeholder="Mô tả ngắn"
              placeholderTextColor={colors.outline}
            />
            <Pressable
              disabled={saving}
              onPress={handleCreate}
              style={[styles.saveBtn, saving && { opacity: 0.6 }]}>
              <Text style={styles.saveText}>{saving ? 'Đang lưu...' : 'Tạo mới'}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  iconBtn: { padding: 6 },
  title: { fontSize: 18, fontWeight: '700', color: colors.onSurface },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabs: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginBottom: 10 },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: colors.surfaceContainerHigh,
    alignItems: 'center',
  },
  tabBtnActive: { backgroundColor: colors.primary },
  tabText: { fontSize: 13, fontWeight: '600', color: colors.onSurfaceVariant },
  tabTextActive: { color: colors.onPrimary },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { padding: 16, gap: 10, paddingBottom: 32 },
  card: { padding: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  name: { fontSize: 15, fontWeight: '700', color: colors.onSurface },
  desc: { fontSize: 13, color: colors.onSurfaceVariant, marginTop: 2 },
  meta: { fontSize: 11, color: colors.outline, marginTop: 4 },
  delBtn: { padding: 8 },
  backdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.45)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.surfaceContainerLowest,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    gap: 12,
  },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sheetTitle: { fontSize: 18, fontWeight: '700', color: colors.onSurface },
  input: {
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: colors.onSurface,
  },
  saveBtn: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveText: { color: colors.onPrimary, fontWeight: '700', fontSize: 15 },
});
