import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, shadow, type } from '@/theme/tokens';

type DateFormat = 'iso' | 'dmy';

type DatePickerFieldProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  format?: DateFormat;
  allowClear?: boolean;
};

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

function parseDate(value: string, format: DateFormat): Date | null {
  if (!value) return null;
  if (format === 'iso' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  if (format === 'dmy' && /^\d{2}\/\d{2}\/\d{4}$/.test(value)) {
    const [d, m, y] = value.split('/').map(Number);
    return new Date(y, m - 1, d);
  }
  return null;
}

function formatDate(date: Date, format: DateFormat): string {
  const d = pad2(date.getDate());
  const m = pad2(date.getMonth() + 1);
  const y = date.getFullYear();
  return format === 'iso' ? `${y}-${m}-${d}` : `${d}/${m}/${y}`;
}

function formatDisplay(date: Date): string {
  return `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}/${date.getFullYear()}`;
}

/** Ô chọn ngày gọn gàng: bấm vào sẽ mở bảng lịch mini để chọn ngày tháng năm. */
export function DatePickerField({
  value,
  onChange,
  placeholder = 'Chọn ngày',
  format = 'iso',
  allowClear = true,
}: DatePickerFieldProps) {
  const selected = useMemo(() => parseDate(value, format), [value, format]);
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState<Date>(() => selected ?? new Date());

  const openPicker = () => {
    setCursor(selected ?? new Date());
    setOpen(true);
  };

  const year = cursor.getFullYear();
  const month = cursor.getMonth();

  const cells = useMemo(() => {
    const firstDay = new Date(year, month, 1);
    const totalDays = new Date(year, month + 1, 0).getDate();
    // Chuyển Chủ nhật (0) thành 6, Thứ 2 (1) thành 0
    const offset = (firstDay.getDay() + 6) % 7;
    const list: (number | null)[] = Array.from({ length: offset }, () => null);
    for (let d = 1; d <= totalDays; d++) list.push(d);
    while (list.length % 7 !== 0) list.push(null);
    return list;
  }, [year, month]);

  const today = new Date();
  const isSameDay = (a: Date | null, day: number) =>
    !!a && a.getFullYear() === year && a.getMonth() === month && a.getDate() === day;

  const pickDay = (day: number) => {
    const chosen = new Date(year, month, day);
    onChange(formatDate(chosen, format));
    setOpen(false);
  };

  const pickToday = () => {
    const now = new Date();
    onChange(formatDate(now, format));
    setOpen(false);
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        onPress={openPicker}
        style={({ pressed }) => [styles.field, pressed && styles.pressed]}>
        <Calendar size={18} color={colors.primary} strokeWidth={1.75} />
        <Text style={[styles.fieldText, !selected && styles.placeholder]} numberOfLines={1}>
          {selected ? formatDisplay(selected) : placeholder}
        </Text>
        {allowClear && selected ? (
          <Pressable
            hitSlop={8}
            accessibilityLabel="Xóa ngày"
            onPress={(e) => {
              e.stopPropagation();
              onChange('');
            }}
            style={styles.clearBtn}>
            <X size={16} color={colors.outline} strokeWidth={2} />
          </Pressable>
        ) : null}
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setOpen(false)}>
        <View style={styles.modalRoot}>
          <Pressable onPress={() => setOpen(false)} style={styles.backdrop} />
          <View style={styles.card}>
            <View style={styles.calHeader}>
              <Pressable
                hitSlop={8}
                onPress={() => setCursor(new Date(year, month - 1, 1))}
                style={({ pressed }) => [styles.navBtn, pressed && styles.pressed]}>
                <ChevronLeft size={18} color={colors.onSurface} strokeWidth={2} />
              </Pressable>
              <Text style={styles.calTitle}>
                Tháng {month + 1}/{year}
              </Text>
              <Pressable
                hitSlop={8}
                onPress={() => setCursor(new Date(year, month + 1, 1))}
                style={({ pressed }) => [styles.navBtn, pressed && styles.pressed]}>
                <ChevronRight size={18} color={colors.onSurface} strokeWidth={2} />
              </Pressable>
            </View>

            <View style={styles.weekRow}>
              {WEEKDAYS.map((day) => (
                <Text key={day} style={styles.weekLabel}>
                  {day}
                </Text>
              ))}
            </View>

            <View style={styles.grid}>
              {cells.map((day, idx) => {
                if (day === null) {
                  return <View key={`empty-${idx}`} style={styles.dayCell} />;
                }
                const isSelected = isSameDay(selected, day);
                const isToday = isSameDay(today, day);
                return (
                  <Pressable
                    key={`d-${day}`}
                    onPress={() => pickDay(day)}
                    style={[
                      styles.dayCell,
                      isToday && !isSelected && styles.dayToday,
                      isSelected && styles.daySelected,
                    ]}>
                    <Text
                      style={[
                        styles.dayText,
                        isToday && !isSelected && styles.dayTodayText,
                        isSelected && styles.daySelectedText,
                      ]}>
                      {day}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.footer}>
              <Pressable
                onPress={pickToday}
                style={({ pressed }) => [styles.todayBtn, pressed && styles.pressed]}>
                <Text style={styles.todayText}>Hôm nay</Text>
              </Pressable>
              <Pressable
                onPress={() => setOpen(false)}
                style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}>
                <Text style={styles.closeText}>Đóng</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  field: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    borderRadius: radius.control,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  fieldText: {
    flex: 1,
    ...type.bodyMd,
    color: colors.onSurface,
    fontVariant: ['tabular-nums'],
  },
  placeholder: {
    color: colors.faint,
  },
  clearBtn: {
    padding: 4,
  },
  pressed: {
    opacity: 0.85,
  },

  modalRoot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.overlay,
  },
  card: {
    width: '100%',
    maxWidth: 330,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: 16,
    gap: 12,
    ...shadow.popover,
  },
  calHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calTitle: {
    ...type.titleMd,
    color: colors.onSurface,
  },
  weekRow: {
    flexDirection: 'row',
  },
  weekLabel: {
    width: '14.285%',
    textAlign: 'center',
    ...type.labelSm,
    color: colors.onSurfaceVariant,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.285%',
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
  },
  dayToday: {
    borderWidth: 1,
    borderColor: colors.primary,
  },
  daySelected: {
    backgroundColor: colors.primary,
  },
  dayText: {
    ...type.bodySm,
    color: colors.onSurface,
    fontVariant: ['tabular-nums'],
  },
  dayTodayText: {
    color: colors.primary,
    fontWeight: '700',
  },
  daySelectedText: {
    color: colors.onPrimary,
    fontWeight: '700',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    paddingTop: 4,
  },
  todayBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: colors.secondaryContainer,
  },
  todayText: {
    ...type.labelMd,
    color: colors.onSecondaryContainer,
  },
  closeBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceContainer,
  },
  closeText: {
    ...type.labelMd,
    color: colors.onSurfaceVariant,
  },
});
