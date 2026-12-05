import { z } from "zod";
import type { SavingGoal } from "@/types/saving";

export type GoalAction = { type: "create" } | {
  type: "edit" | "deposit" | "withdraw" | "remove";
  goal: SavingGoal;
};

export const isVndAmount = (value: string) =>
  /^\d+$/.test(value) && Number.isSafeInteger(Number(value));

export const optionalDate = z.union([z.literal(""), z.iso.date({ error: "Chọn ngày hợp lệ." })]);
export const MIN_SAVING_AMOUNT = 1000;

export function getGoalSchema(action: GoalAction, linkedWalletIds?: ReadonlySet<string>) {
  const goal = "goal" in action ? action.goal : undefined;
  const isGoalForm = action.type === "create" || action.type === "edit";

  return z.object({
    name: isGoalForm ? z.string().trim().min(1, "Nhập tên mục tiêu.").max(100) : z.string(),
    amount: action.type === "remove"
      ? z.string()
      : z.string().refine((value) => isVndAmount(value) && Number(value) >= MIN_SAVING_AMOUNT, "Nhập số tiền nguyên từ 1.000 ₫."),
    initial: z.string().refine((value) => value === "" || isVndAmount(value), "Nhập số tiền nạp ban đầu hợp lệ."),
    walletId: z.string(),
    targetDate: optionalDate,
    note: z.string().trim(),
  }).superRefine((values, context) => {
    const walletRequired = action.type === "deposit" || action.type === "withdraw"
      || (action.type === "remove" && (goal?.currentAmount ?? 0) > 0)
      || (action.type === "create" && Number(values.initial) > 0);

    if (walletRequired && !values.walletId) {
      context.addIssue({ code: "custom", path: ["walletId"], message: "Chọn ví để tiếp tục." });
    }
    if (values.walletId && (linkedWalletIds?.has(values.walletId) || values.walletId === goal?.walletId)) {
      context.addIssue({ code: "custom", path: ["walletId"], message: "Chọn ví ngoài các mục tiêu tiết kiệm." });
    }
    if (action.type === "withdraw" && isVndAmount(values.amount) && Number(values.amount) > action.goal.currentAmount) {
      context.addIssue({ code: "custom", path: ["amount"], message: "Số tiền rút vượt số dư của mục tiêu." });
    }
  });
}
