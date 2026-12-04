import { useEffect, useState } from "react";
import { ArrowDownLeftIcon, ArrowUpRightIcon, CaretRightIcon, PlusIcon } from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Separator } from "@/components/ui/separator";
import { useAuthStore } from "@/stores/useAuthStore";
import { useDebtStore } from "@/stores/useDebtStore";
import { money, shortDate } from "./helpers";
import { LoadMessage } from "./shared";
import DebtDetailDialog from "./dialog/DebtDetailDialog";
import NewDebtDialog from "./dialog/NewDebtDialog";

const statusLabel = { ACTIVE: "Đang trả", PAID: "Đã tất toán", OVERDUE: "Quá hạn" };
const statusVariant = { ACTIVE: "outline", PAID: "secondary", OVERDUE: "destructive" } as const;

export default function DebtLedger() {
  const [adding, setAdding] = useState(false);
  const [selectedId, setSelectedId] = useState<string>();
  const ownerId = useAuthStore((state) => state.user?.id);
  const loadDebts = useDebtStore((state) => state.loadDebts);
  const debts = useDebtStore((state) => state.ownerId === ownerId ? state.debts : undefined);
  const loadError = useDebtStore((state) => state.ownerId === ownerId ? state.error : undefined);
  useEffect(() => {
    if (ownerId) void loadDebts(ownerId);
  }, [ownerId, loadDebts]);
  const refresh = () => { if (ownerId) void loadDebts(ownerId); };
  const remaining = debts?.reduce((sum, debt) => sum + debt.remainingAmount, 0);

  return (
    <section className="grid gap-4" aria-labelledby="debt-heading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="debt-heading" className="text-lg font-bold text-foreground">Sổ nợ</h2>
        <Button type="button" size="lg" onClick={() => setAdding(true)}>
          <PlusIcon data-icon="inline-start" /> Thêm khoản nợ
        </Button>
      </div>
      <div className="grid items-start gap-4 md:grid-cols-2">
        <Card role="article" className="min-w-0">
          <CardHeader className="flex items-center gap-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-md bg-muted"><ArrowDownLeftIcon aria-hidden="true" className="size-5" /></div>
            <div>
              <CardTitle><h3>Bạn cần trả</h3></CardTitle>
              {remaining !== undefined && <p className="text-xl font-bold tracking-tight text-foreground tabular-nums">{money(remaining)}</p>}
            </div>
          </CardHeader>
          <Separator />
          <CardContent>
            {!debts ? <LoadMessage error={loadError} retry={refresh} /> : debts.length ? (
              <ul className="divide-y divide-border">
                {debts.map((debt) => (
                  <li key={debt.id}>
                    <button type="button" className="flex w-full items-center gap-2 rounded-lg px-1.5 py-3 text-left hover:bg-background focus-visible:outline-2 focus-visible:outline-ring" onClick={() => setSelectedId(debt.id)}>
                      <span className="min-w-0 flex-1">
                        <strong className="block break-words text-sm text-foreground">{debt.name}</strong>
                        <span className="block text-xs text-muted-foreground">{debt.dueDate ? "Hạn " + shortDate(debt.dueDate) : "Không thời hạn"}</span>
                      </span>
                      <span className="grid justify-items-end gap-1 text-right">
                        <strong className="text-sm text-foreground tabular-nums">{money(debt.remainingAmount)}</strong>
                        <Badge variant={statusVariant[debt.status]}>{statusLabel[debt.status]}</Badge>
                      </span>
                      <CaretRightIcon aria-hidden="true" className="size-4 text-muted-foreground" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : <Empty><EmptyHeader><EmptyTitle>Chưa có khoản cần trả.</EmptyTitle></EmptyHeader></Empty>}
          </CardContent>
        </Card>
        <Card role="article" className="min-w-0">
          <CardHeader className="flex items-center gap-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-md bg-secondary text-secondary-foreground"><ArrowUpRightIcon aria-hidden="true" className="size-5" /></div>
            <CardTitle><h3>Người khác cần trả</h3></CardTitle>
          </CardHeader>
          <Separator />
          <CardContent>
            <p className="text-muted-foreground">MoniQ chưa hỗ trợ theo dõi khoản cho vay.</p>
          </CardContent>
        </Card>
      </div>
      {adding && ownerId && <NewDebtDialog ownerId={ownerId} close={() => setAdding(false)} />}
      {selectedId && ownerId && <DebtDetailDialog key={selectedId} ownerId={ownerId} id={selectedId} close={() => setSelectedId(undefined)} />}
    </section>
  );
}
