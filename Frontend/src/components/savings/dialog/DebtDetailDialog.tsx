import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useDebtStore } from "@/stores/useDebtStore";
import { money, shortDate } from "../helpers";
import { ActionDialog, LoadMessage } from "../shared";
import RepaymentDialog from "./RepaymentDialog";
import EditDebtDialog from "./EditDebtDialog";

export default function DebtDetailDialog({ ownerId, id, close }: { ownerId: string; id: string; close: () => void }) {
  const [repaying, setRepaying] = useState(false);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [pending, setPending] = useState(false);
  const deleteDebt = useDebtStore((state) => state.deleteDebt);
  const loadDetail = useDebtStore((state) => state.loadDetail);
  const result = useDebtStore((state) =>
    state.detail?.ownerId === ownerId && state.detail.id === id ? state.detail : undefined,
  );
  useEffect(() => { void loadDetail(ownerId, id); }, [ownerId, id, loadDetail]);
  const refresh = () => { void loadDetail(ownerId, id); };
  const detail = result?.data;
  if (repaying && detail) {
    return <RepaymentDialog ownerId={ownerId} debt={detail.debtLoan} close={() => setRepaying(false)} />;
  }
  if (editing && detail) return <EditDebtDialog ownerId={ownerId} debt={detail.debtLoan} close={() => setEditing(false)} />;
  if (deleting && detail) return (
    <ActionDialog title="Xóa khoản nợ?" description="Khoản nợ sẽ bị ẩn cùng ví liên kết. Thao tác này không hoàn tác các giao dịch đã ghi nhận."
      onClose={() => setDeleting(false)} pending={pending} action="Xóa khoản nợ" destructive onSubmit={async () => {
        setPending(true);
        try { await deleteDebt(ownerId, id); toast.success("Đã xóa khoản nợ."); close(); }
        finally { setPending(false); }
      }}>
      <p className="text-sm font-medium">{detail.debtLoan.name}</p>
    </ActionDialog>
  );

  return (
    <Dialog open onOpenChange={(open) => { if (!open) close(); }}>
      <DialogContent className="savings-theme max-h-11/12 overflow-y-auto rounded-xl bg-card sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{detail?.debtLoan.name ?? "Chi tiết khoản nợ"}</DialogTitle>
          <DialogDescription>{detail?.debtLoan.lenderName ?? "Thông tin khoản vay và lịch sử trả nợ."}</DialogDescription>
        </DialogHeader>
        {detail ? <>
          <dl className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-muted p-4">
            <div><dt className="text-muted-foreground">Còn phải trả</dt><dd className="text-base font-bold tabular-nums">{money(detail.debtLoan.remainingAmount)}</dd></div>
            <div><dt className="text-muted-foreground">Hạn tất toán</dt><dd className="text-base font-semibold">{shortDate(detail.debtLoan.dueDate)}</dd></div>
            <div><dt className="text-muted-foreground">Ngày trả kỳ tiếp theo</dt><dd className="text-base font-semibold">{shortDate(detail.debtLoan.nextPaymentDate)}</dd></div>
            {detail.debtLoan.currentInstallmentRemaining != null && <div>
              <dt className="text-muted-foreground">Còn phải trả kỳ này</dt>
              <dd className="text-base font-semibold">{money(detail.debtLoan.currentInstallmentRemaining)}</dd>
            </div>}
            <div><dt className="text-muted-foreground">Lãi suất / năm</dt><dd className="text-base font-semibold">{detail.debtLoan.interestRate}%</dd></div>
            <div><dt className="text-muted-foreground">Phải trả mỗi tháng</dt><dd className="font-semibold">{detail.debtLoan.monthlyPayment == null ? "Chưa nhập" : money(detail.debtLoan.monthlyPayment)}</dd></div>
            {detail.debtLoan.estimatedMonthlyInterest != null && <div><dt className="text-muted-foreground">Lãi dự kiến / tháng</dt><dd className="text-base font-semibold">{money(detail.debtLoan.estimatedMonthlyInterest)}</dd></div>}
            {detail.debtLoan.type === "CREDIT_LINE" && detail.debtLoan.availableLimit != null && <div><dt className="text-muted-foreground">Hạn mức khả dụng</dt><dd className="text-base font-semibold">{money(detail.debtLoan.availableLimit)}</dd></div>}
          </dl>
          {detail.debtLoan.note && <p className="break-words text-sm text-foreground">{detail.debtLoan.note}</p>}
          {detail.vietQrUrl && <div className="grid justify-items-center gap-2 rounded-lg border border-border p-4"><h3 className="text-sm font-bold">Mã thanh toán VietQR</h3><img src={detail.vietQrUrl} alt="Mã VietQR thanh toán khoản nợ" className="w-48 max-w-full" /></div>}
          <div className="grid gap-2">
            <h3 className="text-sm font-bold text-foreground">Lịch sử trả nợ</h3>
            {(detail.repayments ?? []).length > 0 ? (
              <ul className="max-h-56 divide-y divide-border overflow-auto rounded-lg border border-border">
                {detail.repayments.map((record) => (
                  <li key={record.id} className="grid gap-1 px-3 py-2">
                    <div className="flex flex-wrap justify-between gap-1 text-sm">
                      <span>{shortDate(record.repaymentDate)}</span>
                      <strong className="tabular-nums">{money(record.totalPaid)}</strong>
                    </div>
                    <span className="text-xs text-muted-foreground">Gốc {money(record.principalPaid)} · Lãi {money(record.interestPaid)}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-muted-foreground">Chưa có lần trả nợ nào.</p>}
          </div>
          <DialogFooter>
            <Button type="button" variant="destructive" onClick={() => setDeleting(true)}>Xóa</Button>
            <Button type="button" variant="outline" onClick={() => setEditing(true)}>Chỉnh sửa</Button>
            {detail.debtLoan.remainingAmount > 0 && <Button type="button" onClick={() => setRepaying(true)}>Ghi nhận trả nợ</Button>}
          </DialogFooter>
        </> : <LoadMessage error={result?.error} retry={refresh} />}
      </DialogContent>
    </Dialog>
  );
}
