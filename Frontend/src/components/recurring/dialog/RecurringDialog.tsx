import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { ActionDialog, AmountField, Field, LoadMessage } from "@/components/savings/shared";
import { useRequest } from "@/components/savings/helpers";
import { useCategoryStore } from "@/stores/useCategoryStore";
import { useTransactionWallets } from "@/hooks/useTransactionWallets";
import { useRecurringStore } from "@/stores/useRecurringStore";
import type { RecurringTransaction } from "@/types/recurring";

const schema = z.object({
  type: z.enum(["EXPENSE", "INCOME", "TRANSFER"]), walletId: z.string().min(1, "Chọn ví nguồn."), categoryId: z.string(), destinationWalletId: z.string(),
  amount: z.string().refine((v) => /^\d+$/.test(v) && Number.isSafeInteger(Number(v)) && Number(v) > 0, "Nhập số tiền nguyên lớn hơn 0."),
  frequency: z.enum(["DAILY", "WEEKLY", "BIWEEKLY", "MONTHLY", "QUARTERLY", "YEARLY"]), startDate: z.string().min(1, "Chọn ngày bắt đầu."), endDate: z.string(),
  reminderDaysBefore: z.string().refine((v) => v === "" || (/^\d+$/.test(v) && Number(v) <= 30), "Nhập số ngày từ 0 đến 30."), note: z.string().trim(),
}).superRefine((v, ctx) => {
  if (v.type !== "TRANSFER" && !v.categoryId) ctx.addIssue({ code: "custom", path: ["categoryId"], message: "Chọn danh mục." });
  if (v.type === "TRANSFER" && (!v.destinationWalletId || v.destinationWalletId === v.walletId)) ctx.addIssue({ code: "custom", path: ["destinationWalletId"], message: "Chọn ví nhận khác ví nguồn." });
  if (v.endDate && v.startDate && v.endDate < v.startDate) ctx.addIssue({ code: "custom", path: ["endDate"], message: "Ngày kết thúc phải từ ngày bắt đầu trở đi." });
});
type Values = z.infer<typeof schema>;
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const frequencies = [["DAILY", "Hàng ngày"], ["WEEKLY", "Hàng tuần"], ["BIWEEKLY", "Mỗi 2 tuần"], ["MONTHLY", "Hàng tháng"], ["QUARTERLY", "Hàng quý"], ["YEARLY", "Hàng năm"]] as const;

export default function RecurringDialog({ ownerId, item, close }: { ownerId: string; item?: RecurringTransaction; close: () => void }) {
  const save = useRecurringStore((s) => s.save);
  const { result: walletResult, refresh: refreshWallets } = useTransactionWallets(true);
  const loadCategories = useCategoryStore(state => state.loadCategoryOptions);
  const { result: categoryResult, refresh: refreshCategories } = useRequest(loadCategories, "Không thể tải danh mục.");
  const { control, register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: {
    type: item?.type ?? "EXPENSE", walletId: item?.walletId ?? "", categoryId: item?.categoryId ?? "", destinationWalletId: item?.destinationWalletId ?? "", amount: item ? String(item.amount) : "", frequency: item?.frequency ?? "MONTHLY", startDate: item?.startDate ?? today(), endDate: item?.endDate ?? "", reminderDaysBefore: item?.reminderDaysBefore == null ? "" : String(item.reminderDaysBefore), note: item?.note ?? "",
  } });
  const type = useWatch({ control, name: "type" });
  const submit = handleSubmit(async (v) => {
    if (!walletResult?.data?.some((w) => w.id === v.walletId) || (v.type === "TRANSFER" && !walletResult.data.some((w) => w.id === v.destinationWalletId))) throw new Error("Ví đã chọn không còn khả dụng.");
    if (v.type !== "TRANSFER" && !categoryResult?.data?.some((c) => c.id === v.categoryId && c.type === v.type)) throw new Error("Danh mục không phù hợp với loại giao dịch.");
    await save(ownerId, { type: v.type, walletId: v.walletId, categoryId: v.type === "TRANSFER" ? undefined : v.categoryId, destinationWalletId: v.type === "TRANSFER" ? v.destinationWalletId : undefined, amount: Number(v.amount), frequency: v.frequency, startDate: v.startDate, endDate: v.endDate || undefined, reminderDaysBefore: v.reminderDaysBefore === "" ? undefined : Number(v.reminderDaysBefore), note: v.note || undefined }, item?.id);
    toast.success(item ? "Đã cập nhật lịch định kỳ." : "Đã tạo lịch định kỳ."); close();
  });
  return <ActionDialog
    title={item ? "Chỉnh sửa lịch định kỳ" : "Tạo giao dịch định kỳ"}
    description="Giao dịch có thể được tự động tạo khi đến kỳ. Hãy kiểm tra ví, số tiền và ngày bắt đầu."
    onSubmit={submit} onClose={close} pending={isSubmitting}
    blocked={!walletResult?.data || !categoryResult?.data}
    action={item ? "Lưu thay đổi" : "Tạo lịch"}
  >
    <div data-tour="rec-field-type"><Field label="Loại giao dịch">{(p) => <NativeSelect {...p} {...register("type")} className="w-full"><NativeSelectOption value="EXPENSE">Chi tiêu</NativeSelectOption><NativeSelectOption value="INCOME">Thu nhập</NativeSelectOption><NativeSelectOption value="TRANSFER">Chuyển tiền</NativeSelectOption></NativeSelect>}</Field></div>
    {walletResult?.data ? <Field label="Ví nguồn" error={errors.walletId?.message}>{(p) => <NativeSelect {...p} {...register("walletId")} className="w-full"><NativeSelectOption value="">Chọn ví</NativeSelectOption>{walletResult.data?.map((w) => <NativeSelectOption key={w.id} value={w.id}>{w.name}</NativeSelectOption>)}</NativeSelect>}</Field> : <LoadMessage error={walletResult?.error} retry={refreshWallets} />}
    {type === "TRANSFER" ? <Field label="Ví nhận" error={errors.destinationWalletId?.message}>{(p) => <NativeSelect {...p} {...register("destinationWalletId")} className="w-full"><NativeSelectOption value="">Chọn ví nhận</NativeSelectOption>{walletResult?.data?.map((w) => <NativeSelectOption key={w.id} value={w.id}>{w.name}</NativeSelectOption>)}</NativeSelect>}</Field> : categoryResult?.data ? <Field label="Danh mục" error={errors.categoryId?.message}>{(p) => <NativeSelect {...p} {...register("categoryId")} className="w-full"><NativeSelectOption value="">Chọn danh mục</NativeSelectOption>{categoryResult.data.filter((c) => c.type === type).map((c) => <NativeSelectOption key={c.id} value={c.id}>{c.name}</NativeSelectOption>)}</NativeSelect>}</Field> : <LoadMessage error={categoryResult?.error} retry={refreshCategories} />}
    <div data-tour="rec-field-amount"><AmountField label="Số tiền (₫)" name="amount" control={control} /></div>
    <div data-tour="rec-field-frequency"><Field label="Tần suất">{(p) => <NativeSelect {...p} {...register("frequency")} className="w-full">{frequencies.map(([id, label]) => <NativeSelectOption key={id} value={id}>{label}</NativeSelectOption>)}</NativeSelect>}</Field></div>
    <div data-tour="rec-field-start"><Field label="Ngày bắt đầu" error={errors.startDate?.message}>{(p) => <Input {...p} {...register("startDate")} type="date" />}</Field></div>
    {item && <p className="text-xs text-muted-foreground">Đổi ngày bắt đầu không đưa kỳ tiếp theo lùi về trước.</p>}
    <Field label="Ngày kết thúc (tùy chọn)" error={errors.endDate?.message}>{(p) => <Input {...p} {...register("endDate")} type="date" />}</Field>
    <Field label="Nhắc trước (ngày, tùy chọn)" error={errors.reminderDaysBefore?.message}>{(p) => <Input {...p} {...register("reminderDaysBefore")} type="number" min="0" max="30" />}</Field>
    <Field label="Ghi chú (tùy chọn)">{(p) => <Input {...p} {...register("note")} />}</Field>
  </ActionDialog>;
}
