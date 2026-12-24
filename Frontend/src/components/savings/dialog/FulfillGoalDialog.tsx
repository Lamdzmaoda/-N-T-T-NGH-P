import { useState } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useCategoryStore } from "@/stores/useCategoryStore";
import { useSavingStore } from "@/stores/useSavingsStore";
import type { SavingGoal } from "@/types/saving";
import { money, useRequest } from "../helpers";
import { ActionDialog, Field, LoadMessage } from "../shared";

export default function FulfillGoalDialog({ goal, close }: { goal: SavingGoal; close: () => void }) {
  const [categoryId, setCategoryId] = useState("");
  const [note, setNote] = useState("");
  const submitting = useSavingStore((state) => state.submitting);
  const fulfillGoal = useSavingStore((state) => state.fulfillGoal);
  const loadCategoryOptions = useCategoryStore(state => state.loadCategoryOptions);
  const { result, refresh } = useRequest(loadCategoryOptions, "Không thể tải danh mục chi tiêu.");
  const categories = result?.data?.filter((category) => category.type === "EXPENSE" && category.isActive !== false);

  async function submit() {
    if (!categories?.some((category) => category.id === categoryId)) return;
    const saved = await fulfillGoal(goal.id, { categoryId, note: note.trim() || undefined });
    if (saved) {
      toast.success("Đã ghi nhận chi tiêu cho mục tiêu.");
      close();
    }
  }

  return (
    <ActionDialog title="Dùng tiền cho mục tiêu" description={goal.name}
      onSubmit={submit} pending={submitting} onClose={close} action="Xác nhận chi tiêu"
      blocked={!categories?.some((category) => category.id === categoryId)}>
      <p className="text-sm text-foreground">
        Toàn bộ số dư <strong>{money(goal.currentAmount)}</strong> sẽ được ghi nhận thành khoản chi.
        Mục tiêu sẽ chuyển sang trạng thái đã sử dụng.
      </p>
      {categories ? (
        <Field label="Danh mục chi tiêu">
          {(props) => (
            <NativeSelect {...props} className="w-full" value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
              <NativeSelectOption value="">{categories.length ? "Chọn danh mục" : "Chưa có danh mục chi tiêu"}</NativeSelectOption>
              {categories.map((category) => <NativeSelectOption key={category.id} value={category.id}>{category.name}</NativeSelectOption>)}
            </NativeSelect>
          )}
        </Field>
      ) : <LoadMessage error={result?.error} retry={refresh} loadingText="Đang tải danh mục chi tiêu…" />}
      <Field label="Ghi chú (tùy chọn)">
        {(props) => <Input {...props} value={note} onChange={(event) => setNote(event.target.value)} />}
      </Field>
    </ActionDialog>
  );
}
