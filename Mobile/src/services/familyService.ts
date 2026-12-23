import api from "@/lib/axios";
import type { ApiResponse } from "@/types/api";
import type {
  BudgetIdentity,
  FamilyBudget,
  FamilyCategory,
  FamilyExpense,
  FamilyShare,
  FamilySummary,
  FamilyTarget,
} from "@/types/family";
import type { ExpenseGroupPageResponse } from "@/types/group";

const base = (id: string) => `/groups/${id}/family`;
const shareUrl = (id: string, tx: string) => `${base(id)}/shares/${tx}`;
const budgetUrl = (id: string, month: string, category: FamilyCategory) =>
  `${base(id)}/budgets/${month}/${category}`;

async function read<T>(url: string, params?: Record<string, string | number>) {
  const { data } = await api.get<ApiResponse<T>>(url, { params });
  if (data.result == null) throw new Error("Thiếu dữ liệu gia đình");
  return data.result;
}

export const familyService = {
  summary: (id: string, month: string) =>
    read<FamilySummary>(base(id) + "/summary", { month }),
  expenses: (id: string, month: string, page: number, size: number) =>
    read<ExpenseGroupPageResponse<FamilyExpense>>(base(id) + "/expenses", { month, page, size }),
  status: (id: string, tx: string) => read<FamilyShare>(shareUrl(id, tx)),
  async share(tx: string, { groupId, familyCategory }: FamilyTarget) {
    await api.put(shareUrl(groupId, tx), { familyCategory });
  },
  async withdraw(id: string, tx: string) {
    await api.delete(shareUrl(id, tx));
  },
  async saveBudget(id: string, row: FamilyBudget, amount: number, identity?: BudgetIdentity) {
    await api.put(budgetUrl(id, row.month, row.familyCategory), { amount, ...identity });
  },
  async removeBudget(id: string, row: FamilyBudget, params: BudgetIdentity) {
    await api.delete(budgetUrl(id, row.month, row.familyCategory), { params });
  },
};
