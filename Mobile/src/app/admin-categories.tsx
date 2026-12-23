// Màn hình Quản lý Danh mục mặc định (Admin)
import { router } from 'expo-router';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Tag,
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

const PALETTE = ['#1D4ED8', '#0F766E', '#DC2626', '#D97706', '#7C3AED', '#059669'];

export default function AdminCategoriesScreen() {
  const [items, setItems] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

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
      const data = await categoryService.getAdminCategories();
      setItems(data ?? []);
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: getErrorMessage(error, 'Không tải được danh mục mặc định'),
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setType('EXPENSE');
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
    if (!name.trim()) {
      Alert.alert('Thiếu tên', 'Vui lòng nhập tên danh mục mặc định.');
      return;
    }
    try {
      setSaving(true);
      if (editing) {
        await categoryService.updateAdminCategory(editing.id, {
          name: name.trim(),
          type,
          color,
        });
        Toast.show({ type: 'success', text1: 'Đã cập nhật danh mục mặc định' });
      } else {
        await categoryService.createAdminCategory({
          name: name.trim(),
          type,
          color,
        });
        Toast.show({ type: 'success', text1: 'Đã tạo danh mục mặc định' });
      }
      setModalOpen(false);
      await load(true);
    } catch (error) {
      Alert.alert('Lỗi', getErrorMessage(error, 'Không thể lưu danh mục'));
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (cat: Category) => {
    try {
      await categoryService.toggleAdminCategoryStatus(cat.id);
      Toast.show({
        type: 'success',
        text1: cat.isActive ? 'Đã ẩn danh mục' : 'Đã hiện lại danh mục',
      });
      await load(true);
    } catch (error) {
      Alert.alert('Lỗi', getErrorMessage(error, 'Không thể đổi trạng thái'));
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <ArrowLeft size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.title}>Danh mục mặc định</Text>
        <Pressable onPress={openCreate} style={styles.addBtn}>
          <Plus size={20} color={colors.onPrimary} />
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
          {items.map((cat) => (
            <Card key={cat.id} style={styles.rowCard}>
              <View style={[styles.dot, { backgroundColor: cat.color || colors.primary }]}>
                <Tag size={18} color="#FFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{cat.name}</Text>
                <Text style={styles.meta}>
                  {cat.type === 'EXPENSE' ? 'Chi tiêu' : 'Thu nhập'} ·{' '}
                  {cat.isActive ? 'Đang hiển thị' : 'Đang ẩn'}
                </Text>
              </View>
              <Pressable onPress={() => openEdit(cat)} style={styles.actionBtn}>
                <Pencil size={18} color={colors.primary} />
              </Pressable>
              <Pressable onPress={() => void toggleStatus(cat)} style={styles.actionBtn}>
                {cat.isActive ? (
                  <EyeOff size={18} color="#D97706" />
                ) : (
                  <Eye size={18} color="#059669" />
                )}
              </Pressable>
            </Card>
          ))}
        </ScrollView>
      )}

      <Modal visible={modalOpen} transparent animationType="slide">
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>
                {editing ? 'Sửa danh mục mặc định' : 'Thêm danh mục mặc định'}
              </Text>
              <Pressable onPress={() => setModalOpen(false)}>
                <X size={22} color={colors.onSurfaceVariant} />
              </Pressable>
            </View>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Tên danh mục"
              placeholderTextColor={colors.outline}
            />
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
            <View style={styles.palette}>
              {PALETTE.map((c) => (
                <Pressable
                  key={c}
                  onPress={() => setColor(c)}
                  style={[styles.swatch, { backgroundColor: c }, color === c && styles.swatchActive]}
                />
              ))}
            </View>
            <Pressable
              disabled={saving}
              onPress={handleSave}
              style={[styles.saveBtn, saving && { opacity: 0.6 }]}>
              <Text style={styles.saveText}>
                {saving ? 'Đang lưu...' : 'Lưu danh mục'}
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
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { padding: 16, gap: 10, paddingBottom: 32 },
  rowCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  dot: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 15, fontWeight: '600', color: colors.onSurface },
  meta: { fontSize: 12, color: colors.onSurfaceVariant, marginTop: 2 },
  actionBtn: { padding: 8 },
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
  tabs: { flexDirection: 'row', gap: 8 },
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
  palette: { flexDirection: 'row', gap: 10 },
  swatch: { width: 32, height: 32, borderRadius: 16 },
  swatchActive: { borderWidth: 3, borderColor: colors.onSurface },
  saveBtn: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveText: { color: colors.onPrimary, fontWeight: '700', fontSize: 15 },
});
