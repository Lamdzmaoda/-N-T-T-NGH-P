import { ChevronLeft, ChevronRight, Edit3, Trash2, X } from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { Card } from "@/components/ui/card";
import { MoneyInput } from "@/components/ui/money-input";
import { ProgressBar } from "@/components/ui/progress-bar";
import { getErrorMessage } from "@/lib/errorHandler";
import { formatVnd } from "@/lib/format";
import { toast } from "@/lib/toast";
import { familyService } from "@/services/familyService";
import { sheetStyles as sheet } from "@/styles/sheet.styles";
import { colors, radius, type } from "@/theme/tokens";
import {
  labels,
  type FamilyBudget,
  type FamilyExpense,
  type FamilySummary,
} from "@/types/family";

function currentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function shiftMonth(monthStr: string, delta: number): string {
  const [y, m] = monthStr.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function FamilyFinanceSection({ groupId }: { groupId: string }) {
  const [month, setMonth] = useState(currentMonth);
  const [summary, setSummary] = useState<FamilySummary | null>(null);
  const [expenses, setExpenses] = useState<FamilyExpense[]>([]);
  const [loading, setLoading] = useState(false);

  const [editingBudget, setEditingBudget] = useState<FamilyBudget | null>(null);
  const [budgetAmount, setBudgetAmount] = useState<number>(0);
  const [savingBudget, setSavingBudget] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [sum, exp] = await Promise.all([
        familyService.summary(groupId, month),
        familyService.expenses(groupId, month, 0, 20),
      ]);
      setSummary(sum);
      setExpenses(exp.items ?? []);
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể tải dữ liệu tài chính gia đình."));
    } finally {
      setLoading(false);
    }
  }, [groupId, month]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSaveBudget = async () => {
    if (!editingBudget || budgetAmount <= 0) {
      toast.error("Vui lòng nhập hạn mức lớn hơn 0.");
      return;
    }
    try {
      setSavingBudget(true);
      const identity =
        editingBudget.budgetId && editingBudget.version != null
          ? { budgetId: editingBudget.budgetId, version: editingBudget.version }
          : undefined;
      await familyService.saveBudget(groupId, editingBudget, budgetAmount, identity);
      toast.success("Đã cập nhật ngân sách gia đình.");
      setEditingBudget(null);
      await loadData();
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể lưu ngân sách gia đình."));
    } finally {
      setSavingBudget(false);
    }
  };

  const handleRemoveBudget = async (row: FamilyBudget) => {
    if (!row.budgetId || row.version == null) return;
    try {
      setSavingBudget(true);
      await familyService.removeBudget(groupId, row, {
        budgetId: row.budgetId,
        version: row.version,
      });
      toast.success("Đã xóa hạn mức danh mục.");
      await loadData();
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể xóa hạn mức."));
    } finally {
      setSavingBudget(false);
    }
  };

  return (
    <View style={{ gap: 12 }}>
      <Card style={local.monthCard}>
        <Pressable onPress={() => setMonth((m) => shiftMonth(m, -1))} hitSlop={8}>
          <ChevronLeft size={20} color={colors.primary} />
        </Pressable>
        <Text style={local.monthText}>Tháng {month}</Text>
        <Pressable onPress={() => setMonth((m) => shiftMonth(m, 1))} hitSlop={8}>
          <ChevronRight size={20} color={colors.primary} />
        </Pressable>
      </Card>

      {loading && !summary ? (
        <ActivityIndicator color={colors.primary} style={{ marginVertical: 20 }} />
      ) : summary ? (
        <>
          <Card style={local.card}>
            <Text style={local.sectionTitle}>Tổng quan chi tiêu gia đình</Text>
            <View style={local.statGrid}>
              <View style={local.statBox}>
                <Text style={local.statLabel}>Tổng chi</Text>
                <Text style={local.statVal}>{formatVnd(summary.totalSpent)}</Text>
              </View>
              <View style={local.statBox}>
                <Text style={local.statLabel}>Ngân sách</Text>
                <Text style={local.statVal}>{formatVnd(summary.totalBudget)}</Text>
              </View>
            </View>
          </Card>

          <Card style={local.card}>
            <Text style={local.sectionTitle}>Ngân sách theo danh mục</Text>
            {summary.categories.map((cat) => {
              const ratio = cat.amount && cat.amount > 0 ? cat.spent / cat.amount : 0;
              return (
                <View key={cat.familyCategory} style={local.catItem}>
                  <View style={local.catHeader}>
                    <Text style={local.catName}>{labels[cat.familyCategory]}</Text>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                      <Text style={local.catNums}>
                        {formatVnd(cat.spent)} / {cat.amount ? formatVnd(cat.amount) : "Chưa đặt"}
                      </Text>
                      {summary.canManageBudget && (
                        <>
                          <Pressable
                            onPress={() => {
                              setEditingBudget(cat);
                              setBudgetAmount(cat.amount ?? 0);
                            }}
                          >
                            <Edit3 size={15} color={colors.primary} />
                          </Pressable>
                          {cat.budgetId && (
                            <Pressable onPress={() => void handleRemoveBudget(cat)}>
                              <Trash2 size={15} color={colors.error} />
                            </Pressable>
                          )}
                        </>
                      )}
                    </View>
                  </View>
                  {cat.amount ? (
                    <ProgressBar
                      percent={ratio * 100}
                      tone={
                        cat.status === "EXCEEDED"
                          ? "danger"
                          : cat.status === "WARNING" || cat.status === "REACHED"
                            ? "warning"
                            : "primary"
                      }
                    />
                  ) : null}
                </View>
              );
            })}
          </Card>

          <Card style={local.card}>
            <Text style={local.sectionTitle}>Đóng góp theo thành viên</Text>
            {summary.members.length === 0 ? (
              <Text style={local.empty}>Chưa có khoản chi gia đình nào trong tháng.</Text>
            ) : (
              summary.members.map((m) => (
                <View key={m.memberId} style={local.memberRow}>
                  <Text style={local.catName}>{m.displayName}</Text>
                  <Text style={local.catNums}>{formatVnd(m.spent)}</Text>
                </View>
              ))
            )}
          </Card>

          <Card style={local.card}>
            <Text style={local.sectionTitle}>Chi tiêu đã chia sẻ ({expenses.length})</Text>
            {expenses.length === 0 ? (
              <Text style={local.empty}>Chưa có giao dịch chia sẻ trong tháng này.</Text>
            ) : (
              expenses.map((e) => (
                <View key={e.shareId} style={local.memberRow}>
                  <View>
                    <Text style={local.catName}>{labels[e.familyCategory]}</Text>
                    <Text style={local.sub}>
                      {e.displayName} · {e.spentOn}
                    </Text>
                  </View>
                  <Text style={local.catNums}>{formatVnd(e.amount)}</Text>
                </View>
              ))
            )}
          </Card>
        </>
      ) : null}

      <Modal
        visible={editingBudget !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setEditingBudget(null)}
      >
        <View style={sheet.modalRoot}>
          <Pressable style={sheet.modalBackdrop} onPress={() => setEditingBudget(null)} />
          <View style={sheet.sheet}>
            <View style={[sheet.sheetHeader, { flexDirection: "row", justifyContent: "space-between", alignItems: "center" }]}>
              <Text style={sheet.sheetTitle}>
                {editingBudget ? `Hạn mức ${labels[editingBudget.familyCategory]}` : ""}
              </Text>
              <Pressable hitSlop={8} onPress={() => setEditingBudget(null)}>
                <X size={20} color={colors.onSurfaceVariant} />
              </Pressable>
            </View>
            <MoneyInput
              value={budgetAmount ? String(budgetAmount) : ""}
              onChangeDigits={(digits) => setBudgetAmount(Number(digits) || 0)}
              placeholder="Nhập số tiền hạn mức"
            />
            <Pressable
              disabled={savingBudget}
              onPress={() => void handleSaveBudget()}
              style={[sheet.saveBtn, savingBudget && sheet.saveBtnDisabled]}
            >
              <Text style={sheet.saveText}>
                {savingBudget ? "Đang lưu..." : "Lưu hạn mức"}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const local = StyleSheet.create({
  monthCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
  },
  monthText: {
    ...type.titleMd,
    color: colors.onSurface,
  },
  card: {
    gap: 10,
  },
  sectionTitle: {
    ...type.titleMd,
    color: colors.onSurface,
  },
  statGrid: {
    flexDirection: "row",
    gap: 10,
  },
  statBox: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: radius.DEFAULT,
    padding: 12,
    gap: 4,
  },
  statLabel: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },
  statVal: {
    ...type.titleMd,
    color: colors.onSurface,
  },
  catItem: {
    gap: 6,
  },
  catHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  catName: {
    ...type.labelMd,
    color: colors.onSurface,
  },
  catNums: {
    ...type.labelMd,
    color: colors.primary,
  },
  memberRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: colors.background,
    padding: 10,
    borderRadius: radius.DEFAULT,
  },
  sub: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
  },
  empty: {
    ...type.bodySm,
    color: colors.onSurfaceVariant,
    textAlign: "center",
    paddingVertical: 8,
  },
});
