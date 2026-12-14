import { z } from "zod";
import type { Debt } from "@/services/debtService";
import { isVndAmount, optionalDate } from "./savings";

const optionalAmount = z.string().refine(
  (value) => value === "" || isVndAmount(value),
  "Nhập số tiền nguyên không âm.",
);

const debtFields = z.object({
  type: z.enum(["TERM_LOAN", "CREDIT_LINE"]),
  name: z.string().trim().min(1, "Nhập tên khoản nợ.").max(120, "Tên khoản nợ tối đa 120 ký tự."),
  lenderName: z.string().trim().min(1, "Nhập tên bên cho vay.").max(100, "Tên bên cho vay tối đa 100 ký tự."),
  principal: z.string().refine((value) => isVndAmount(value) && Number(value) > 0, "Nhập số tiền nguyên lớn hơn 0 ₫."),
  initial: optionalAmount,
  interestRate: z.string().trim().refine(
    (value) => value !== "" && Number.isFinite(Number(value)) && Number(value) >= 0 && Number(value) <= 500,
    "Nhập lãi suất từ 0 đến 500%.",
  ),
  monthlyPayment: z.string().refine(
    value => value === "" || (isVndAmount(value) && Number(value) > 0 && value.length <= 15),
    "Nhập số tiền nguyên dương, tối đa 15 chữ số.",
  ),
  dueDate: optionalDate,
  nextPaymentDate: optionalDate,
  disburse: z.boolean(),
  disbursementWalletId: z.string(),
  note: z.string().trim(),
  bankName: z.string().trim(),
  bankAccount: z.string().trim(),
  bankAccountName: z.string().trim(),
});

function checkPaymentDate(nextPaymentDate: string, dueDate: string, context: z.RefinementCtx) {
  if (nextPaymentDate && dueDate && nextPaymentDate > dueDate) {
    context.addIssue({ code: "custom", path: ["nextPaymentDate"], message: "Ngày trả kỳ tiếp theo phải vào hoặc trước hạn tất toán." });
  }
}

export function editDebtSchema(debt: Debt) {
  return debtFields.omit({ type: true, initial: true, disburse: true, disbursementWalletId: true }).extend({
    principal: debtFields.shape.principal.refine(
      value => debt.type !== "CREDIT_LINE" || Number(value) >= debt.remainingAmount,
      "Hạn mức không được thấp hơn dư nợ.",
    ),
  }).superRefine((values, context) => {
    checkPaymentDate(values.nextPaymentDate, values.dueDate || debt.dueDate || "", context);
  });
}

export const newDebtSchema = debtFields.superRefine(({ initial, principal, type, disburse, disbursementWalletId, nextPaymentDate, dueDate }, context) => {
  checkPaymentDate(nextPaymentDate, dueDate, context);
  if (type === "TERM_LOAN" && disburse && Number(initial || principal) > 0 && !disbursementWalletId) {
    context.addIssue({ code: "custom", path: ["disbursementWalletId"], message: "Chọn ví nhận tiền vay." });
  }
  if (isVndAmount(principal) && isVndAmount(initial) && Number(initial) > Number(principal)) {
    context.addIssue({ code: "custom", path: ["initial"], message: "Dư nợ ban đầu phải từ 0 đến số tiền gốc hoặc hạn mức." });
  }
});

export function getRepaymentSchema(debt: Debt, linkedWalletIds?: ReadonlySet<string>) {
  return z.object({
    principal: optionalAmount,
    interest: optionalAmount,
    walletId: z.string().min(1, "Chọn ví thanh toán."),
    note: z.string().trim(),
    paymentMethod: z.string().trim(),
    repaymentDate: z.union([z.literal(""), z.iso.datetime({ local: true, error: "Chọn thời điểm trả hợp lệ." })]),
    applyToInstallment: z.boolean(),
  }).superRefine((values, context) => {
    const principal = Number(values.principal);
    const interest = Number(values.interest);
    if ([values.principal, values.interest].every((value) => value === "" || isVndAmount(value)) && principal + interest <= 0) {
      context.addIssue({ code: "custom", path: ["principal"], message: "Nhập ít nhất một số tiền trả gốc hoặc lãi hợp lệ." });
    }
    if (isVndAmount(values.principal) && principal > debt.remainingAmount) {
      context.addIssue({ code: "custom", path: ["principal"], message: "Tiền trả gốc vượt dư nợ." });
    }
    if (values.walletId && (values.walletId === debt.walletId || linkedWalletIds?.has(values.walletId))) {
      context.addIssue({ code: "custom", path: ["walletId"], message: "Chọn một ví thanh toán khác." });
    }
  });
}
