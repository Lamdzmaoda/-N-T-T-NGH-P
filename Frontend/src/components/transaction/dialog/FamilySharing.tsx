import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useTransactionStore } from "@/stores/useTransactionStore";
import type { ExpenseGroup } from "@/types/group";
import { categories, labels, type FamilyShare } from "@/types/family";
import { getErrorMessage } from "@/lib/errorHandler";

export function useFamilies(enabled: boolean) {
  const loadFamilies = useTransactionStore(state => state.loadFamilies);
  const [groups, setGroups] = useState<ExpenseGroup[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    loadFamilies().then(list => {
      if (active) {
        setGroups(list);
        setError("");
      }
    }).catch(err => {
      if (active) {
        setGroups([]);
        setError(getErrorMessage(err, "Không tải được nhóm gia đình"));
      }
    });
    return () => { active = false; };
  }, [enabled, loadFamilies]);
  return { groups, error };
}

const selectStyle = "h-9 w-full rounded-md border border-input bg-background px-2 text-sm text-foreground";
export function CategoryOptions() {
  return <>
    <option value="">Chọn danh mục chung</option>
    {categories.map(key => <option key={key} value={key}>{labels[key]}</option>)}
  </>;
}
export const familySelectStyle = selectStyle;
export const privacy = "Nhóm chỉ thấy tên bạn, ngày chi, số tiền và danh mục chung. Ví, ghi chú và ảnh hóa đơn vẫn riêng tư. Khi bạn rời hoặc bị xóa khỏi nhóm, nhóm giữ bản ghi các khoản đang chia sẻ và ngừng đồng bộ.";

const schema = z.object({
  groupId: z.string().min(1, "Chọn nhóm gia đình"),
  familyCategory: z.enum(categories, { error: "Chọn danh mục chung" }),
});

export function FamilySharing({ transactionId }: { transactionId: string }) {
  const { groups, error } = useFamilies(true);
  const sharingStatus = useTransactionStore(state => state.sharingStatus);
  const shareExpense = useTransactionStore(state => state.shareExpense);
  const withdrawShare = useTransactionStore(state => state.withdrawShare);
  const [status, setStatus] = useState<{id: string; value: FamilyShare}>();
  const [failure, setFailure] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [removing, setRemoving] = useState(false);
  const { register, handleSubmit, watch, resetField, setValue, formState: { errors, isSubmitting } } =
    useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { groupId: "" } });
  const id = watch("groupId");
  const current = status?.id === id ? status.value : undefined;
  const busy = isSubmitting || removing;

  useEffect(() => {
    if (groups.length === 1) setValue("groupId", groups[0].id);
  }, [groups, setValue]);

  useEffect(() => {
    if (!id) return;
    let active = true;
    sharingStatus(id, transactionId).then(value => {
      if (!active) return;
      setStatus({id, value});
      if (value.familyCategory) setValue("familyCategory", value.familyCategory);
    }).catch(err => {
      if (active) setFailure(getErrorMessage(err, "Không kiểm tra được chia sẻ"));
    });
    return () => { active = false; };
  }, [id, transactionId, attempt, setValue, sharingStatus]);

  function reload() {
    setFailure("");
    setStatus(undefined);
    resetField("familyCategory");
    setAttempt(n => n + 1);
  }

  async function change(action: () => Promise<void>, success: string) {
    try {
      await action();
      toast.success(success);
    } catch (err) {
      toast.error(getErrorMessage(err, "Không thể cập nhật chia sẻ"));
    } finally { reload(); }
  }

  if (error) return <p className="text-xs text-destructive">{error}</p>;
  if (!groups.length) return null;
  return (
    <form className="grid gap-2 rounded-lg border border-border p-3"
      onSubmit={handleSubmit(values => change(() => shareExpense(transactionId, values), "Đã chia sẻ khoản chi"))}>
      <strong className="text-sm">Chia sẻ với gia đình</strong>
      <p className="text-xs text-muted-foreground">{privacy}</p>
      <select aria-label="Nhóm gia đình" className={selectStyle} disabled={busy}
        {...register("groupId", { onChange: reload })}>
        <option value="">Chọn nhóm để kiểm tra chia sẻ</option>
        {groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
      </select>
      {errors.groupId && <p className="text-xs text-destructive">{errors.groupId.message}</p>}
      {id && (failure ? <div>
        <p className="text-xs text-destructive">{failure}</p>
        <Button type="button" size="sm" variant="outline" onClick={reload}>Thử lại</Button>
      </div> : !current ? <p role="status">Đang kiểm tra…</p> : current.archived ? (
        <p className="text-xs text-muted-foreground">Nhóm đã lưu khoản chi này khi bạn rời nhóm. Khoản này không còn đồng bộ và không thể chia sẻ lại vào cùng nhóm.</p>
      ) : <>
        <p className="text-xs">{current.shared ? "Đang chia sẻ với nhóm này" : "Chưa chia sẻ với nhóm này"}</p>
        <select className={selectStyle} aria-label="Danh mục chung" disabled={busy} {...register("familyCategory")}>
          <CategoryOptions />
        </select>
        {errors.familyCategory && <p className="text-xs text-destructive">{errors.familyCategory.message}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          {current.shared && <Button type="button" size="sm" variant="outline" disabled={busy}
            onClick={async () => {
              setRemoving(true);
              try { await change(() => withdrawShare(id, transactionId), "Đã ngừng chia sẻ. Giao dịch cá nhân vẫn được giữ."); }
              finally { setRemoving(false); }
            }}>Ngừng chia sẻ</Button>}
          <Button type="submit" size="sm" disabled={busy}>{current.shared ? "Lưu danh mục" : "Chia sẻ"}</Button>
        </div>
      </>)}
    </form>
  );
}
