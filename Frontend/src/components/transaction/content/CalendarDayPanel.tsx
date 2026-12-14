import { useEffect, useState } from "react";
import { Link } from "react-router";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getErrorMessage } from "@/lib/errorHandler";
import { transactionService } from "@/services/transactionService";
import type { CalendarDay, CalendarEvent } from "@/types/financialCalendar";
import type { Transaction } from "@/types/transaction";
import type { PageResponse } from "@/types/User";
import { frequencies, kinds, labelDate, money, statusLabel } from "./calendarModel";

type Actions = { onViewDetail: (tx: Transaction) => void; onAdd: (date: string) => void };

function EventRow({ event }: { event: CalendarEvent }) {
  const recurring = event.kind === "RECURRING";
  const installment = event.kind === "LOAN" && event.frequency === "MONTHLY";
  const complete = event.status === "COMPLETED";
  const amountLabel = recurring ? (event.type === "INCOME" ? "Thu" : event.type === "TRANSFER" ? "Chuyển" : "Chi")
    : event.kind === "SAVING" ? "Còn thiếu" : event.kind === "LOAN" ? (installment ? "Còn phải trả kỳ này" : "Dư nợ") : "Còn phải thu";
  const url = recurring ? "/recurring-transactions?schedule=" + encodeURIComponent(event.id)
    : event.kind === "SAVING" ? "/savings" : "/debts";
  return <details className="group py-3">
    <summary className="cursor-pointer text-sm">
      <span className="break-words font-medium">{event.name}</span>
      <span className="mt-1 flex flex-wrap items-center justify-between gap-1 text-xs">
        <span className={cn("font-medium text-primary", complete && "text-success", event.status === "OVERDUE" && "text-destructive")}>
          {kinds[event.kind]} · {statusLabel(event)}
        </span>
        {!complete && <span className="tabular-nums">{amountLabel} {money(event.amount)}</span>}
      </span>
    </summary>
    <div className="mt-2 space-y-1 rounded-md bg-muted/50 p-3 text-xs leading-relaxed">
      {event.detail && <p className="break-words">{event.detail}</p>}
      {event.frequency && <p>{frequencies[event.frequency]}</p>}
      {event.kind === "LOAN" && !installment && !complete && <p>Dư nợ còn lại có thể khác số tiền cần trả kỳ này.</p>}
      {event.kind === "SAVING" && !complete && <p>Đây là ngày mục tiêu. Ví chưa bị trừ khoản còn thiếu.</p>}
      <Link to={url} className="inline-block font-medium text-primary underline underline-offset-4">
        {recurring ? "Chi tiết lịch định kỳ" : event.kind === "SAVING" ? "Mở mục tiêu tiết kiệm" : "Mở sổ vay và cho vay"}
      </Link>
    </div>
  </details>;
}

function Bookings({ day, onViewDetail }: { day: CalendarDay; onViewDetail: Actions["onViewDetail"] }) {
  const [page, setPage] = useState(0);
  const [retry, setRetry] = useState(0);
  const [result, setResult] = useState<{ page: number; day: CalendarDay; retry: number; data?: PageResponse<Transaction>; error?: string }>();
  const size = 10;
  const last = Math.max(0, Math.ceil(day.bookings / size) - 1);
  const index = Math.min(page, last);
  useEffect(() => {
    let active = true;
    transactionService.getTransactions({ startDate: day.date, endDate: day.date, page: index, size })
      .then(data => { if (active) setResult({ day, page: index, retry, data }); })
      .catch(error => { if (active) setResult({ day, page: index, retry, error: getErrorMessage(error, "Không tải được giao dịch.") }); });
    return () => { active = false; };
  }, [day, index, retry]);
  if (result?.day !== day || result.page !== index || result.retry !== retry) return <p role="status" className="py-3 text-sm">Đang tải giao dịch…</p>;
  if (!result.data) return <div role="alert" className="py-3 text-sm text-destructive">{result.error}
    <Button size="sm" variant="ghost" onClick={() => setRetry(n => n + 1)}>Thử lại</Button></div>;
  return <>
    <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border bg-card py-2 text-xs">
      <h4 className="font-semibold">Đã ghi · {result.data.totalElements}</h4>
      {last > 0 && <div className="flex items-center gap-1">
        <Button size="icon" variant="ghost" aria-label="Trang trước" disabled={!index} onClick={() => setPage(index-1)}><ChevronLeft /></Button>
        {index+1}/{last+1}
        <Button size="icon" variant="ghost" aria-label="Trang sau" disabled={index >= last} onClick={() => setPage(index+1)}><ChevronRight /></Button>
      </div>}
    </div>
    <ul className="divide-y divide-border">{result.data.content.map(tx =>
      <li key={tx.id}><button type="button" className="flex w-full items-center justify-between gap-2 py-3 text-left text-sm hover:bg-muted/50" onClick={() => onViewDetail(tx)}>
        <span className="min-w-0">
          <span className="block break-words font-medium">{tx.note || tx.categoryName || (tx.type === "TRANSFER" ? "Chuyển tiền" : "Giao dịch")}</span>
          <span className="block text-xs text-muted-foreground">{tx.recurringId && "Định kỳ · "}{tx.walletName}{tx.destinationWalletName && " → " + tx.destinationWalletName}</span>
        </span>
        <span className={cn("shrink-0 tabular-nums", tx.type === "INCOME" ? "text-success" : tx.type === "EXPENSE" ? "text-destructive" : "text-primary")}>
          {tx.type === "INCOME" ? "+" : tx.type === "EXPENSE" ? "−" : ""}{money(tx.amount)}
        </span>
      </button></li>)}</ul>
  </>;
}

export function CalendarDayPanel({ day, onAdd, onViewDetail }: Actions & { day: CalendarDay }) {
  return <aside className="flex min-h-0 min-w-0 flex-col rounded-xl border border-border bg-card px-4">
    <div className="shrink-0 space-y-2 py-3">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <h3 className="font-semibold">{labelDate(day.date)}</h3>
        <Button size="sm" onClick={() => onAdd(day.date)}><Plus />Thêm giao dịch</Button>
      </div>
      {day.bookings > 0 && <p className="flex flex-wrap gap-x-3 text-xs tabular-nums">
        <span className="text-success">Thu {money(day.income)}</span><span className="text-destructive">Chi {money(day.expense)}</span>
      </p>}
    </div>
    <div className="pb-3 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
      {day.events.length > 0 && <>
        <h4 className="border-t border-border pt-3 text-xs font-semibold">Lịch và hạn thanh toán · {day.events.length}</h4>
        <div className="divide-y divide-border">{day.events.map(event => <EventRow key={event.kind + event.id} event={event} />)}</div>
      </>}
      {day.bookings > 0 && <Bookings key={day.date} day={day} onViewDetail={onViewDetail} />}
      {!day.events.length && !day.bookings && <p className="border-t border-border py-6 text-sm text-muted-foreground">Không có mục nào phù hợp trong ngày này.</p>}
    </div>
  </aside>;
}
