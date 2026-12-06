import { router, type Href } from 'expo-router';
import {
  Laptop,
  Plane,
  Shield,
  Wallet,
  type LucideIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppBar } from '@/components/ui/app-bar';
import { Card } from '@/components/ui/card';
import { IconChip } from '@/components/ui/icon-chip';
import { ProgressBar } from '@/components/ui/progress-bar';
import { formatVnd, groupDigits } from '@/lib/format';
import { useAuthStore } from '@/stores/useAuthStore';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { savingsStyles as styles } from '@/styles/savings.styles';
import { toneMap, type Tone } from '@/theme/tokens';

type Goal = {
  id: string;
  name: string;
  current: number;
  target: number;
  percent: number;
  icon: LucideIcon;
  tone: Tone;
  barTone: Tone;
};

const GOALS: Goal[] = [
  {
    id: 'g1',
    name: 'Quỹ dự phòng',
    current: 17000000,
    target: 20000000,
    percent: 85,
    icon: Shield,
    tone: 'purple',
    barTone: 'primary',
  },
  {
    id: 'g2',
    name: 'Du lịch Nhật Bản',
    current: 5430000,
    target: 15000000,
    percent: 36,
    icon: Plane,
    tone: 'success',
    barTone: 'success',
  },
  {
    id: 'g3',
    name: 'Mua MacBook Pro',
    current: 3200000,
    target: 35000000,
    percent: 9,
    icon: Laptop,
    tone: 'warning',
    barTone: 'warning',
  },
];

export default function SavingsScreen() {
  const user = useAuthStore((s) => s.user);
  const unreadCount = useNotificationStore((s) => s.unreadCount);
  const [tab, setTab] = useState<'saving' | 'debt'>('saving');

  const initial = ((user?.full_name ?? 'Nam').trim().split(' ').pop() ?? 'Nam')
    .charAt(0)
    .toUpperCase();

  const open = (href: Href) => router.push(href);

  const total = GOALS.reduce((sum, goal) => sum + goal.current, 0);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <AppBar
        title="Tiết kiệm"
        initial={initial}
        unread={unreadCount > 0}
        onAvatarPress={() => open('/profile')}
        onBellPress={() => open('/notifications')}
      />

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.segmented}>
          <Pressable
            onPress={() => setTab('saving')}
            style={[styles.segment, tab === 'saving' && styles.segmentActive]}>
            <Text
              style={[styles.segmentText, tab === 'saving' && styles.segmentTextActive]}>
              Tiết kiệm
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setTab('debt')}
            style={[styles.segment, tab === 'debt' && styles.segmentActive]}>
            <Text style={[styles.segmentText, tab === 'debt' && styles.segmentTextActive]}>
              Sổ nợ
            </Text>
          </Pressable>
        </View>

        {tab === 'saving' ? (
          <>
            <Card tinted style={styles.summary}>
              <View style={styles.summaryTop}>
                <Text style={styles.summaryLabel}>Tổng tiết kiệm</Text>
                <View style={styles.summaryBadge}>
                  <Text style={styles.summaryBadgeText}>+8.630.000 ₫ tháng này</Text>
                </View>
              </View>
              <Text style={styles.summaryValue} numberOfLines={1} adjustsFontSizeToFit>
                {groupDigits(total)} <Text style={styles.summaryCurrency}>₫</Text>
              </Text>
            </Card>

            <View style={styles.list}>
              {GOALS.map((goal) => {
                const percentTone = toneMap[goal.tone];
                const remaining = Math.max(goal.target - goal.current, 0);

                return (
                  <Card key={goal.id} style={styles.card}>
                    <View style={styles.cardTop}>
                      <View style={styles.identity}>
                        <IconChip icon={goal.icon} tone={goal.tone} />
                        <View style={styles.identityText}>
                          <Text style={styles.name} numberOfLines={1}>
                            {goal.name}
                          </Text>
                          <Text style={styles.meta} numberOfLines={1}>
                            {groupDigits(goal.current)} / {groupDigits(goal.target)} ₫
                          </Text>
                        </View>
                      </View>
                      <View
                        style={[
                          styles.percentBadge,
                          {
                            backgroundColor: percentTone.bg,
                            borderColor: percentTone.border,
                          },
                        ]}>
                        <Text style={[styles.percentBadgeText, { color: percentTone.fg }]}>
                          {goal.percent}%
                        </Text>
                      </View>
                    </View>

                    <ProgressBar percent={goal.percent} tone={goal.barTone} />

                    <View style={styles.footer}>
                      <Text style={styles.footerText}>
                        Còn thiếu: {formatVnd(remaining)}
                      </Text>
                      <Pressable
                        hitSlop={8}
                        onPress={() =>
                          Alert.alert(
                            'Nạp thêm',
                            `Chức năng nạp tiền vào "${goal.name}" sẽ được cập nhật sau.`,
                          )
                        }>
                        <Text style={styles.footerAction}>+ Nạp thêm</Text>
                      </Pressable>
                    </View>
                  </Card>
                );
              })}
            </View>

            <Pressable
              onPress={() =>
                Alert.alert('Thêm mục tiêu', 'Chức năng thêm mục tiêu sẽ được cập nhật sau.')
              }
              style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}>
              <Text style={styles.addButtonText}>+ Thêm mục tiêu tiết kiệm</Text>
            </Pressable>
          </>
        ) : (
          <Card style={styles.emptyCard}>
            <IconChip icon={Wallet} tone="primary" size={48} />
            <Text style={styles.emptyTitle}>Chưa có khoản nợ nào</Text>
            <Text style={styles.emptyText}>
              Các khoản nợ và nhắc thanh toán sẽ xuất hiện tại đây.
            </Text>
          </Card>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
