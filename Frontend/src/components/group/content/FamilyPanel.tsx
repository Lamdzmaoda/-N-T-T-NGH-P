import { useEffect, useState } from "react";
import { useStore } from "zustand";
import { createFamilyLedgerStore, views } from "@/stores/familyLedgerStore";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { labels, type FamilyBudget } from "@/types/family";
import type { ExpenseGroup } from "@/types/group";
import { FamilyBudgetDialog } from "../dialog/FamilyBudgetDialog";
import { HistoryFooter } from "./HistoryFooter";

const money = (value?: number | null) => value == null ? "Chưa đặt" : value.toLocaleString("vi-VN") + " ₫";
const states = { UNSET: "Chưa đặt", NORMAL: "Trong hạn mức", WARNING: "Sắp chạm hạn mức", REACHED: "Đã chạm hạn mức", EXCEEDED: "Vượt hạn mức" };

export function FamilyPanel({ group, submitting, onRemove }: {
  group: ExpenseGroup; submitting: boolean; onRemove: (memberId: string) => void;
}) {
  const [ledger] = useState(() => createFamilyLedgerStore(group.id));
  const { month, view, setView, setPaging, refresh, summary, history, error,
    move, subscribeUpdates, changeBudget } = useStore(ledger);
  const [edit, setEdit] = useState<FamilyBudget>();

  useEffect(subscribeUpdates, [subscribeUpdates]);

  return (
    <section aria-label="Sổ gia đình" className="flex min-h-0 min-w-0 flex-col gap-2 pb-1 text-sm lg:absolute lg:inset-0">
      <div className="flex shrink-0 items-center gap-2">
        <Button type="button" size="icon" variant="outline" className="size-10 rounded-lg" aria-label="Tháng trước" onClick={() => move(-1)}><ChevronLeft aria-hidden="true" /></Button>
        <strong aria-live="polite" className="tabular-nums">{month.split("-").reverse().join("/")}</strong>
        <Button type="button" size="icon" variant="outline" className="size-10 rounded-lg" aria-label="Tháng sau" onClick={() => move(1)}><ChevronRight aria-hidden="true" /></Button>
        <Button type="button" size="icon" variant="ghost" className="ml-auto size-10 rounded-lg" aria-label="Tải lại sổ gia đình" onClick={() => refresh()}><RefreshCw aria-hidden="true" /></Button>
      </div>
      {summary ? <>
        <dl aria-label="Tổng quan ngân sách gia đình" className="grid shrink-0 grid-cols-2 gap-x-3 gap-y-1.5 rounded-lg bg-muted px-2.5 py-2 text-xs sm:grid-cols-4">
          {([["Đã chi", summary.totalSpent], ["Hạn mức", summary.totalBudget || null],
            ["Còn lại theo hạn mức", summary.remaining], ["Chi chưa đặt hạn mức", summary.unbudgetedSpent]] as const)
            .map(([name, value]) => <div key={name} className="min-w-0">
              <dt className="text-muted-foreground">{name}</dt>
              <dd className={`font-semibold wrap-anywhere tabular-nums ${value != null && value < 0 ? "text-destructive" : "text-foreground"}`}>{money(value)}</dd>
            </div>)}
        </dl>
        <div role="group" className="grid shrink-0 grid-cols-3 gap-0.5 rounded-lg border border-border p-0.5" aria-label="Chế độ xem sổ gia đình">
          {views.map(v => <Button key={v} type="button" size="sm" className="h-10 min-w-0 rounded-md px-1 text-xs" aria-pressed={view === v}
            variant={view === v ? "secondary" : "ghost"} onClick={() => setView(v)}>{v}</Button>)}
        </div>
        <div className="min-h-0 flex-1 divide-y divide-border lg:overflow-y-auto">
          {view === "Ngân sách" && summary.categories.map(row => (
            <div key={row.familyCategory} className="space-y-1.5 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <strong className="wrap-anywhere">{labels[row.familyCategory]}</strong>
                  <p className="text-xs wrap-anywhere text-muted-foreground tabular-nums">{money(row.spent)} / {money(row.amount)}</p>
                </div>
                {summary.canManageBudget && <Button variant="outline" size="sm" className="h-10 shrink-0 rounded-lg" onClick={() => setEdit(row)}>
                  {row.budgetId ? "Sửa" : "Đặt hạn mức"}
                </Button>}
              </div>
              {row.amount != null && row.amount > 0 && <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                <div className={row.status === "EXCEEDED" ? "h-full bg-destructive" : "h-full bg-primary"}
                  style={{ width: Math.min(100, row.spent / row.amount * 100) + "%" }} />
              </div>}
              {row.status !== "UNSET" && <p className={["WARNING","REACHED","EXCEEDED"].includes(row.status) ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
                {states[row.status]}{row.remaining != null && (row.remaining < 0 ? " · Vượt " + money(-row.remaining) : " · Còn " + money(row.remaining))}
              </p>}
            </div>
          ))}
          {view === "Thành viên" && summary.members.map(m => (
            <div className="flex items-center gap-2 py-3" key={m.memberId}>
              <span className="min-w-0 flex-1 truncate">{m.displayName}{m.archived && " · Đã rời nhóm"}</span>
              <strong>{money(m.spent)}</strong>
              {group.owner && !m.archived && <Button size="sm" variant="outline" disabled={submitting} onClick={() => {
                if (window.confirm("Xóa " + m.displayName + " khỏi nhóm? Nhóm sẽ giữ các khoản đã chia sẻ và ngừng đồng bộ với giao dịch cá nhân của thành viên này.")) onRemove(m.memberId);
              }}>Xóa</Button>}
            </div>
          ))}
          {history && !history.items.length && <p className="py-4 text-muted-foreground">Chưa có khoản chi được chia sẻ trong tháng.</p>}
          {history?.items.map(item => <div className="flex items-center justify-between gap-2 py-3" key={item.shareId}>
            <div className="min-w-0">
              <strong>{labels[item.familyCategory]}</strong>
              <p className="truncate text-xs text-muted-foreground">{item.spentOn.split("-").reverse().join("/")} · {item.displayName}{item.archived && " · Đã lưu khi rời nhóm"}</p>
            </div>
            <span className="shrink-0 tabular-nums">{money(item.amount)}</span>
          </div>)}
          {view !== "Thành viên" && <p className="py-3 text-xs text-muted-foreground">Mở Giao dịch → chọn khoản chi → Chia sẻ với gia đình để thêm vào sổ này.</p>}
        </div>
        {history && <HistoryFooter data={history} disabled={submitting} onChange={setPaging} />}
      </> : error ? <p className="text-destructive" role="alert">{error}</p> : <p role="status">Đang tải…</p>}
      {edit && <FamilyBudgetDialog changeBudget={changeBudget} row={edit} close={() => setEdit(undefined)} refresh={refresh} />}
    </section>
  );
}
