import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { ForecastDay } from "@/types/forecast";
import { entryLabel, money, shortDate } from "./format";

export function ForecastPayments({ days }: { days: ForecastDay[] }) {
  const [expanded, setExpanded] = useState(false);
  const payments = days.flatMap(day => day.entries.filter(entry => entry.amount < 0
    && (entry.kind === "RECURRING" || entry.kind === "LOAN"))
    .map(entry => ({ ...entry, date: day.date })));
  const visible = expanded ? payments : payments.slice(0, 5);

  return (
    <section className="min-w-0 self-start rounded-xl border border-border bg-card p-4 sm:p-5">
      <h2 className="font-semibold">Khoản sắp phải trả</h2>
      <p className="mt-1 text-sm text-muted-foreground">Khoản chi định kỳ và kỳ trả nợ trong kỳ dự báo.</p>
      {payments.length ? <>
        <ul className="mt-2 divide-y divide-border">
          {visible.map((payment, i) => <li key={i} className="flex items-start gap-3 py-3 text-sm">
            <time dateTime={payment.date} className="shrink-0 rounded-md bg-muted px-2 py-1 text-xs font-medium tabular-nums">
              {shortDate(payment.date)}
            </time>
            <div className="min-w-0 flex-1">
              <p className="break-words font-medium">{payment.name}</p>
              <p className="text-xs text-muted-foreground">{entryLabel[payment.kind]}</p>
            </div>
            <span className="shrink-0 font-semibold tabular-nums">{money(Math.abs(payment.amount))}</span>
          </li>)}
        </ul>
        {payments.length > 5 && <Button variant="outline" className="mt-2 h-11 w-full"
          aria-expanded={expanded} onClick={() => setExpanded(value => !value)}>
          {expanded ? "Thu gọn" : `Xem cả ${payments.length} khoản`}
        </Button>}
      </> : <p className="mt-3 text-sm text-muted-foreground">Chưa có khoản phải trả nào được đưa vào dự báo.</p>}
    </section>
  );
}
