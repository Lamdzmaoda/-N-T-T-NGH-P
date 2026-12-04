import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useDebtStore } from "@/stores/useDebtStore";
import { money, shortDate } from "../helpers";
import { LoadMessage } from "../shared";
import RepaymentDialog from "./RepaymentDialog";

export default function DebtDetailDialog({ ownerId, id, close }: { ownerId: string; id: string; close: () => void }) {
  const [repaying, setRepaying] = useState(false);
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

  return (
    <Dialog open onOpenChange={(open) => { if (!open) close(); }}>
      <DialogContent className="max-h-11/12 overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{detail?.debtLoan.name ?? "Chi tiết khoản nợ"}</DialogTitle>
          <DialogDescription>{detail?.debtLoan.lenderName ?? "Thông tin khoản vay và lịch sử trả nợ."}</DialogDescription>
        </DialogHeader>
        {detail ? <>
          <dl className="grid gap-3 rounded-xl bg-background p-4 sm:grid-cols-2">
            <div><dt className="text-muted-foreground">Còn phải trả</dt><dd className="text-base font-bold tabular-nums">{money(detail.debtLoan.remainingAmount)}</dd></div>
            <div><dt className="text-muted-foreground">Hạn trả</dt><dd className="text-base font-semibold">{shortDate(detail.debtLoan.dueDate)}</dd></div>
          </dl>
          {detail.debtLoan.note && <p className="break-words text-sm text-foreground">{detail.debtLoan.note}</p>}
          <div className="grid gap-2">
            <h3 className="text-sm font-bold text-foreground">Lịch sử trả nợ</h3>
            {(detail.repayments ?? []).length > 0 ? (
              <ul className="max-h-56 divide-y divide-border overflow-auto">
                {detail.repayments.map((record) => (
                  <li key={record.id} className="grid gap-1 py-2">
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
          {detail.debtLoan.remainingAmount > 0 && <DialogFooter>
            <Button type="button" onClick={() => setRepaying(true)}>Ghi nhận trả nợ</Button>
          </DialogFooter>}
        </> : <LoadMessage error={result?.error} retry={refresh} />}
      </DialogContent>
    </Dialog>
  );
}
