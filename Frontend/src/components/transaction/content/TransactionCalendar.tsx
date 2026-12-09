import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { transactionService } from "@/services/transactionService";
import { getErrorMessage } from "@/lib/errorHandler";
import { cn } from "@/lib/utils";
import type { Transaction } from "@/types/transaction";

const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const money = (amount: number) => `${new Intl.NumberFormat("vi-VN").format(amount)} ₫`;
const days = ["T.Hai", "T.Ba", "T.Tư", "T.Năm", "T.Sáu", "T.Bảy", "CN"];

export function TransactionCalendar({ onViewDetail, revision }: { onViewDetail: (tx: Transaction) => void; revision: unknown }) {
  const [month, setMonth] = useState(() => { const now = new Date(); return new Date(now.getFullYear(), now.getMonth(), 1); });
  const [selected, setSelected] = useState(() => dateKey(new Date()));
  const [result, setResult] = useState<{ key: string; transactions?: Transaction[]; error?: string }>();
  const start = dateKey(month);
  const end = dateKey(new Date(month.getFullYear(), month.getMonth() + 1, 0));
  const [retry, setRetry] = useState(0);
  const key = `${start}-${end}-${retry}`;

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const first = await transactionService.getTransactions({ startDate: start, endDate: end, page: 0, size: 100 });
        const transactions = [...first.content];
        for (let page = 1; page < first.totalPages; page++) {
          if (!active) return;
          const next = await transactionService.getTransactions({ startDate: start, endDate: end, page, size: 100 });
          transactions.push(...next.content);
        }
        if (active) setResult({ key, transactions });
      } catch (error) {
        if (active) setResult({ key, error: getErrorMessage(error, "Không thể tải lịch giao dịch.") });
      }
    }
    void load();
    return () => { active = false; };
  }, [start, end, key, revision]);

  const grouped = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    for (const tx of result?.key === key ? result.transactions ?? [] : []) {
      const day = tx.transactionDate.slice(0, 10);
      map.set(day, [...(map.get(day) ?? []), tx]);
    }
    return map;
  }, [result, key]);
  const firstDayOffset = (month.getDay() + 6) % 7;
  const dayCount = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = Math.ceil((firstDayOffset + dayCount) / 7) * 7;
  const selectedTransactions = grouped.get(selected) ?? [];
  const income = selectedTransactions.filter((tx) => tx.type === "INCOME").reduce((sum, tx) => sum + tx.amount, 0);
  const expense = selectedTransactions.filter((tx) => tx.type === "EXPENSE").reduce((sum, tx) => sum + tx.amount, 0);
  const loading = result?.key !== key;

  function moveMonth(delta: number) {
    const next = new Date(month.getFullYear(), month.getMonth() + delta, 1);
    setMonth(next);
    setSelected(dateKey(next));
  }

  return <section className="min-h-0 flex-1 overflow-y-auto rounded-xl border border-border bg-card p-4 shadow-xs">
    <div className="flex items-center justify-between gap-3">
      <Button variant="outline" size="icon" aria-label="Tháng trước" onClick={() => moveMonth(-1)}><ChevronLeft /></Button>
      <h2 className="font-semibold">Tháng {month.getMonth() + 1} năm {month.getFullYear()}</h2>
      <Button variant="outline" size="icon" aria-label="Tháng sau" onClick={() => moveMonth(1)}><ChevronRight /></Button>
    </div>
    <p className="mt-2 text-center text-xs text-muted-foreground">Lịch hiển thị toàn bộ giao dịch theo tháng.</p>
    {loading ? <p role="status" className="py-12 text-center text-sm text-muted-foreground">Đang tải giao dịch…</p> : result?.error ? <div role="alert" className="grid justify-items-center gap-3 py-10 text-sm text-destructive"><p>{result.error}</p><Button variant="outline" onClick={() => setRetry((value) => value + 1)}>Thử lại</Button></div> : <>
      <div className="mt-4 overflow-x-auto"><div className="min-w-lg">
        <div className="grid grid-cols-7 rounded-t-lg bg-muted text-center text-xs font-medium text-muted-foreground">{days.map((day) => <div key={day} className="py-2">{day}</div>)}</div>
        <div className="grid grid-cols-7 border-l border-t border-border">{Array.from({ length: cells }, (_, index) => {
          const date = new Date(month.getFullYear(), month.getMonth(), index - firstDayOffset + 1);
          const keyDate = dateKey(date);
          const dayTransactions = grouped.get(keyDate) ?? [];
          const incoming = dayTransactions.filter((tx) => tx.type === "INCOME").reduce((sum, tx) => sum + tx.amount, 0);
          const outgoing = dayTransactions.filter((tx) => tx.type === "EXPENSE").reduce((sum, tx) => sum + tx.amount, 0);
          const inMonth = date.getMonth() === month.getMonth();
          return <button key={keyDate} type="button" disabled={!inMonth} onClick={() => setSelected(keyDate)} aria-pressed={selected === keyDate} aria-label={`Ngày ${date.toLocaleDateString("vi-VN")}, ${dayTransactions.length} giao dịch`} className={cn("flex min-h-20 flex-col items-center gap-1 border-r border-b border-border p-2 text-xs transition-colors hover:bg-muted/60 focus-visible:outline-2 focus-visible:outline-ring", !inMonth && "text-muted-foreground/50", selected === keyDate && "bg-primary/10 text-primary")}>
            <span className="font-medium">{date.getDate()}</span>
            {incoming > 0 && <span className="text-success">+{money(incoming)}</span>}
            {outgoing > 0 && <span className="text-destructive">−{money(outgoing)}</span>}
            {dayTransactions.some((tx) => tx.type === "TRANSFER") && <span className="text-primary">Chuyển tiền</span>}
          </button>;
        })}</div>
      </div></div>
      <div className="mt-4 rounded-lg border border-border">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border p-4"><h3 className="font-semibold">Ngày {selected.split("-").reverse().join("/")}</h3><p className="text-xs"><span className="text-success">Thu: {money(income)}</span><span className="mx-2 text-muted-foreground">·</span><span className="text-destructive">Chi: {money(expense)}</span></p></div>
        {selectedTransactions.length ? <ul className="divide-y divide-border">{selectedTransactions.map((tx) => <li key={tx.id}><button type="button" onClick={() => onViewDetail(tx)} className="flex w-full items-center justify-between gap-3 p-4 text-left text-sm transition-colors hover:bg-muted/40 focus-visible:outline-2 focus-visible:outline-ring"><span className="min-w-0"><span className="block break-words font-medium">{tx.note || tx.categoryName || (tx.type === "TRANSFER" ? "Chuyển tiền" : "Giao dịch")}</span><span className="text-xs text-muted-foreground">{tx.walletName}{tx.destinationWalletName ? ` → ${tx.destinationWalletName}` : ""}</span></span><span className={cn("shrink-0 font-semibold tabular-nums", tx.type === "INCOME" ? "text-success" : tx.type === "EXPENSE" ? "text-destructive" : "text-primary")}>{tx.type === "INCOME" ? "+" : tx.type === "EXPENSE" ? "−" : ""}{money(tx.amount)}</span></button></li>)}</ul> : <p className="p-5 text-center text-sm text-muted-foreground">Không có giao dịch trong ngày này.</p>}
      </div>
    </>}
  </section>;
}
