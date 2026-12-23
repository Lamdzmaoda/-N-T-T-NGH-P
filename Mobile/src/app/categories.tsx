// Màn hình Quản lý danh mục cá nhân
import { router } from 'expo-router';
import {
  ArrowLeft,
  Pencil,
  Plus,
  Tag,
  Trash2,
  X,
} from 'lucide-react-native';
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
import { categoryService } from '@/services/categoryService';
import { colors } from '@/theme/tokens';
import type { Category, CategoryType } from '@/types/category';

const PALETTE = [
  '#1D4ED8',
  '#0F766E',
  '#DC2626',
  '#D97706',
  '#7C3AED',
  '#DB2777',
  '#059669',
  '#475569',
];

export default function CategoriesScreen() {
  const [items, setItems] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<CategoryType>('EXPENSE');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [type, setType] = useState<CategoryType>('EXPENSE');
  const [color, setColor] = useState(PALETTE[0]);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      const data = await categoryService.getAllCategories();
      setItems(data ?? []);
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: getErrorMessage(error, 'Không tải được danh mục'),
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = items.filter((c) => c.type === tab);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setType(tab);
    setColor(PALETTE[0]);
    setModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setName(cat.name);
    setType(cat.type);
    setColor(cat.color || PALETTE[0]);
    setModalOpen(true);
  };

  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      Alert.alert('Thiếu tên danh mục', 'Vui lòng nhập tên danh mục.');
      return;
    }
    try {
      setSaving(true);
      if (editing) {
        await categoryService.updateCategory(editing.id, {
          name: trimmed,
          type,
          color,
        });
        Toast.show({ type: 'success', text1: 'Đã cập nhật danh mục' });
      } else {
        await categoryService.createCategory({
          name: trimmed,
          type,
          color,
        });
        Toast.show({ type: 'success', text1: 'Đã thêm danh mục mới' });
      }
      setModalOpen(false);
      await load(true);
    } catch (error) {
      Alert.alert('Lỗi', getErrorMessage(error, 'Không thể lưu danh mục'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (cat: Category) => {
    Alert.alert('Xóa danh mục', `Bạn có chắc muốn xóa "${cat.name}"?`, [
      { text: 'Huỷ', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          try {
            await categoryService.deleteCategory(cat.id);
            Toast.show({ type: 'success', text1: 'Đã xóa danh mục' });
            await load(true);
          } catch (error) {
            Alert.alert('Lỗi', getErrorMessage(error, 'Không thể xóa danh mục'));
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
        <Text style={styles.title}>Quản lý danh mục</Text>
        <Pressable onPress={openCreate} style={styles.addBtn}>
          <Plus size={20} color={colors.onPrimary} />
        </Pressable>
      </View>

      <View style={styles.tabs}>
        {(['EXPENSE', 'INCOME'] as CategoryType[]).map((t) => (
          <Pressable
            key={t}
            onPress={() => setTab(t)}
            style={[styles.tabBtn, tab === t && styles.tabBtnActive]}>
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
              {t === 'EXPENSE' ? 'Chi tiêu' : 'Thu nhập'}
            </Text>
          </Pressable>
        ))}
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
          {filtered.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Text style={styles.emptyText}>Chưa có danh mục nào.</Text>
            </Card>
          ) : (
            filtered.map((cat) => (
              <Card key={cat.id} style={styles.rowCard}>
                <View
                  style={[
                    styles.dot,
                    { backgroundColor: cat.color || colors.primary },
                  ]}>
                  <Tag size={18} color="#FFFFFF" />
                </View>
                <View style={styles.rowInfo}>
                  <Text style={styles.rowName}>{cat.name}</Text>
                  <Text style={styles.rowMeta}>
                    {cat.isDefault ? 'Danh mục mặc định' : 'Danh mục cá nhân'}
                  </Text>
                </View>
                {!cat.isDefault ? (
                  <View style={styles.actions}>
                    <Pressable onPress={() => openEdit(cat)} style={styles.actionBtn}>
                      <Pencil size={18} color={colors.primary} />
                    </Pressable>
                    <Pressable onPress={() => handleDelete(cat)} style={styles.actionBtn}>
                      <Trash2 size={18} color={colors.error} />
                    </Pressable>
                  </View>
                ) : (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>Mặc định</Text>
                  </View>
                )}
              </Card>
            ))
          )}
        </ScrollView>
      )}

      <Modal visible={modalOpen} transparent animationType="slide">
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>
                {editing ? 'Sửa danh mục' : 'Thêm danh mục'}
              </Text>
              <Pressable onPress={() => setModalOpen(false)}>
                <X size={22} color={colors.onSurfaceVariant} />
              </Pressable>
            </View>

            <Text style={styles.label}>Tên danh mục</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Ví dụ: Cà phê, Ăn sáng..."
              placeholderTextColor={colors.outline}
            />

            <Text style={styles.label}>Loại</Text>
            <View style={styles.tabs}>
              {(['EXPENSE', 'INCOME'] as CategoryType[]).map((t) => (
                <Pressable
                  key={t}
                  onPress={() => setType(t)}
                  style={[styles.tabBtn, type === t && styles.tabBtnActive]}>
                  <Text style={[styles.tabText, type === t && styles.tabTextActive]}>
                    {t === 'EXPENSE' ? 'Chi tiêu' : 'Thu nhập'}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.label}>Màu sắc</Text>
            <View style={styles.palette}>
              {PALETTE.map((c) => (
                <Pressable
                  key={c}
                  onPress={() => setColor(c)}
                  style={[
                    styles.swatch,
                    { backgroundColor: c },
                    color === c && styles.swatchActive,
                  ]}
                />
              ))}
            </View>

            <Pressable
              disabled={saving}
              onPress={handleSave}
              style={[styles.saveBtn, saving && { opacity: 0.6 }]}>
              <Text style={styles.saveText}>
                {saving ? 'Đang lưu...' : editing ? 'Lưu thay đổi' : 'Tạo danh mục'}
              </Text>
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
  tabs: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: colors.surfaceContainerHigh,
    alignItems: 'center',
  },
  tabBtnActive: { backgroundColor: colors.primary },
  tabText: { fontSize: 14, fontWeight: '600', color: colors.onSurfaceVariant },
  tabTextActive: { color: colors.onPrimary },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { padding: 16, gap: 10, paddingBottom: 32 },
  emptyCard: { padding: 24, alignItems: 'center' },
  emptyText: { color: colors.onSurfaceVariant, fontSize: 14 },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
  },
  dot: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowInfo: { flex: 1 },
  rowName: { fontSize: 15, fontWeight: '600', color: colors.onSurface },
  rowMeta: { fontSize: 12, color: colors.onSurfaceVariant, marginTop: 2 },
  actions: { flexDirection: 'row', gap: 6 },
  actionBtn: { padding: 8 },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: colors.secondaryContainer,
  },
  badgeText: { fontSize: 11, fontWeight: '600', color: colors.onSecondaryContainer },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surfaceContainerLowest,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    gap: 10,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  sheetTitle: { fontSize: 18, fontWeight: '700', color: colors.onSurface },
  label: { fontSize: 13, fontWeight: '600', color: colors.onSurfaceVariant, marginTop: 6 },
  input: {
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: colors.onSurface,
  },
  palette: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginVertical: 4 },
  swatch: { width: 32, height: 32, borderRadius: 16 },
  swatchActive: { borderWidth: 3, borderColor: colors.onSurface },
  saveBtn: {
    marginTop: 12,
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveText: { color: colors.onPrimary, fontWeight: '700', fontSize: 15 },
});
