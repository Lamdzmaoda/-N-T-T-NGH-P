import { router, type Href } from 'expo-router';
import { Plus, Search, SlidersHorizontal } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppBar } from '@/components/ui/app-bar';
import { Card } from '@/components/ui/card';
import { IconChip } from '@/components/ui/icon-chip';
import { categoryVisual } from '@/lib/category-visual';
import { formatVnd } from '@/lib/format';
import { useAuthStore } from '@/stores/useAuthStore';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { useTransactionStore } from '@/stores/useTransactionStore';
import { transactionsStyles as styles } from '@/styles/transactions.styles';
import { colors } from '@/theme/tokens';
import type { Transaction, TransactionType } from '@/types/transaction';

type Chip = 'ALL' | TransactionType;

const CHIPS: { key: Chip; label: string }[] = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'EXPENSE', label: 'Chi' },
  { key: 'INCOME', label: 'Thu' },
  { key: 'TRANSFER', label: 'Chuyển khoản' },
];

function isoDaysAgo(days: number, hour: number, minute: number) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function makeTx(
  id: string,
  note: string,
  categoryName: string,
  walletName: string,
  amount: number,
  type: TransactionType,
  date: string,
): Transaction {
  return {
    id,
    walletId: 'w1',
    walletName,
    categoryName,
    amount,
    type,
    transactionDate: date,
    note,
    balanceAfter: 0,
    createdAt: date,
  };
}

const FALLBACK_TRANSACTIONS: Transaction[] = [
  makeTx('tx1', 'Cà phê', 'Ăn uống', 'Tiền mặt', 35000, 'EXPENSE', isoDaysAgo(0, 8, 45)),
  makeTx('tx2', 'Ăn trưa', 'Ăn uống', 'Ví MoMo', 65000, 'EXPENSE', isoDaysAgo(0, 12, 15)),
  makeTx('tx3', 'Grab', 'Di chuyển', 'Techcombank', 42000, 'EXPENSE', isoDaysAgo(0, 18, 10)),
  makeTx('tx4', 'WinMart', 'Mua sắm', 'Vietcombank', 320000, 'EXPENSE', isoDaysAgo(1, 19, 30)),
  makeTx('tx5', 'Tiền điện', 'Hoá đơn', 'Vietcombank', 480000, 'EXPENSE', isoDaysAgo(1, 14, 5)),
  makeTx('tx6', 'Lương', 'Thu nhập', 'Vietcombank', 18500000, 'INCOME', isoDaysAgo(1, 9, 0)),
  makeTx('tx7', 'Bún chả', 'Ăn uống', 'Tiền mặt', 55000, 'EXPENSE', isoDaysAgo(3, 12, 40)),
];

function startOfDay(date: Date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function dayLabel(dateStr: string) {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'Khác';
  const today = startOfDay(new Date());
  const target = startOfDay(d);
  const diff = Math.round((today.getTime() - target.getTime()) / 86_400_000);
  if (diff === 0) return 'Hôm nay';
  if (diff === 1) return 'Hôm qua';
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function timeLabel(dateStr: string) {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export default function TransactionsScreen() {
  const user = useAuthStore((s) => s.user);
  const page = useTransactionStore((s) => s.transactionPage);
  const loading = useTransactionStore((s) => s.loading);
  const fetchTransactions = useTransactionStore((s) => s.fetchTransactions);
  const unreadCount = useNotificationStore((s) => s.unreadCount);
  const fetchNotifications = useNotificationStore((s) => s.fetchNotifications);

  const [chip, setChip] = useState<Chip>('ALL');
  const [keyword, setKeyword] = useState('');

  useEffect(() => {
    void fetchTransactions(0);
    void fetchNotifications();
  }, [fetchTransactions, fetchNotifications]);

  const initial = ((user?.full_name ?? 'Nam').trim().split(' ').pop() ?? 'Nam')
    .charAt(0)
    .toUpperCase();

  const source = page?.content?.length ? page.content : FALLBACK_TRANSACTIONS;

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return source.filter((tx) => {
      if (chip !== 'ALL' && tx.type !== chip) return false;
      if (!q) return true;
      const haystack = [tx.note, tx.categoryName, tx.walletName]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [source, chip, keyword]);

  const groups = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    for (const tx of filtered) {
      const key = dayLabel(tx.transactionDate);
      const list = map.get(key) ?? [];
      list.push(tx);
      map.set(key, list);
    }
    return Array.from(map.entries());
  }, [filtered]);

  const open = (href: Href) => router.push(href);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <AppBar
        title="Giao dịch"
        initial={initial}
        unread={unreadCount > 0}
        onAvatarPress={() => open('/profile')}
        onBellPress={() => open('/notifications')}
      />

      <View style={styles.searchWrap}>
        <View style={styles.searchBox}>
          <Search size={20} color={colors.muted} strokeWidth={1.75} />
          <TextInput
            value={keyword}
            onChangeText={setKeyword}
            placeholder="Tìm kiếm giao dịch, ví, danh mục..."
            placeholderTextColor={colors.muted}
            style={styles.searchInput}
            returnKeyType="search"
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Bộ lọc"
            onPress={() => Alert.alert('Bộ lọc', 'Bộ lọc nâng cao sẽ được cập nhật sau.')}
            style={styles.searchIconBtn}>
            <SlidersHorizontal size={20} color={colors.muted} strokeWidth={1.75} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            tintColor={colors.primary}
            refreshing={loading}
            onRefresh={() => void fetchTransactions(0)}
          />
        }>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}>
          {CHIPS.map((item) => {
            const active = chip === item.key;
            return (
              <Pressable
                key={item.key}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setChip(item.key)}
                style={[styles.chip, active && styles.chipActive]}>
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {groups.length === 0 ? (
          <Text style={styles.empty}>Không tìm thấy giao dịch phù hợp.</Text>
        ) : (
          groups.map(([label, items]) => (
            <View key={label} style={styles.group}>
              <Text style={styles.groupTitle}>{label}</Text>
              <Card padded={false} style={styles.groupCard}>
                {items.map((tx, index) => {
                  const visual = categoryVisual(tx.categoryName);
                  const isIncome = tx.type === 'INCOME';
                  const amountColor = isIncome
                    ? colors.successText
                    : tx.type === 'TRANSFER'
                      ? colors.muted
                      : colors.dangerText;
                  const title = tx.note?.trim() || tx.categoryName || 'Giao dịch';
                  const subtitle = [tx.categoryName, tx.walletName]
                    .filter(Boolean)
                    .join(' • ');

                  return (
                    <View
                      key={tx.id}
                      style={[styles.row, index === 0 && styles.rowFirst]}>
                      <View style={styles.left}>
                        <IconChip icon={visual.icon} tone={visual.tone} />
                        <View style={styles.info}>
                          <Text style={styles.title} numberOfLines={1}>
                            {title}
                          </Text>
                          <Text style={styles.subtitle} numberOfLines={1}>
                            {subtitle}
                          </Text>
                        </View>
                      </View>
                      <View style={styles.right}>
                        <Text
                          style={[styles.amount, { color: amountColor }]}
                          numberOfLines={1}>
                          {isIncome ? '+' : tx.type === 'EXPENSE' ? '−' : ''}
                          {formatVnd(tx.amount)}
                        </Text>
                        <Text style={styles.time}>{timeLabel(tx.transactionDate)}</Text>
                      </View>
                    </View>
                  );
                })}
              </Card>
            </View>
          ))
        )}
      </ScrollView>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Thêm giao dịch"
        onPress={() =>
          Alert.alert('Thêm giao dịch', 'Màn hình thêm giao dịch sẽ được cập nhật sau.')
        }
        style={({ pressed }) => [styles.fab, pressed && styles.fabPressed]}>
        <Plus size={24} color={colors.onPrimary} strokeWidth={1.75} />
      </Pressable>
    </SafeAreaView>
  );
}
