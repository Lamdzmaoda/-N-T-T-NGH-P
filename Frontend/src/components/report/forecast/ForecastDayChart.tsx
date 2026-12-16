import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { CartesianGrid, Line, LineChart, ReferenceDot, ReferenceLine, ResponsiveContainer, usePlotArea, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { cn } from "@/lib/utils";
import type { Forecast } from "@/types/forecast";
import { dateLabel, entryLabel, money, shortDate } from "./format";

const compact = new Intl.NumberFormat("vi-VN", { notation: "compact", maximumFractionDigits: 1 });

function DayPicker({ dates, select }: { dates: string[]; select: (date: string) => void }) {
  const plot = usePlotArea();
  if (!plot || !dates.length) return null;
  return (
    <rect aria-hidden="true" x={plot.x} y={plot.y} width={plot.width} height={plot.height}
      fill="transparent" className="cursor-pointer touch-pan-y"
      onPointerUp={event => {
        const bounds = event.currentTarget.getBoundingClientRect();
        const position = Math.min(1, Math.max(0, (event.clientX - bounds.left) / bounds.width));
        select(dates[Math.round(position * (dates.length - 1))]);
      }} />
  );
}

export function ForecastDayChart({ data, simulated }: { data: Forecast; simulated: boolean }) {
  const [selected, setSelected] = useState(data.projected.firstShortfall ?? data.start);
  const index = Math.max(0, data.days.findIndex(day => day.date === selected));
  const day = data.days[index];
  if (!day) return null;

  return (
    <section className="min-w-0 space-y-3 rounded-xl border border-border bg-card p-4 sm:p-5">
      <div>
        <h2 className="font-semibold">Số dư theo ngày</h2>
        <p className="text-sm text-muted-foreground">Chạm vào biểu đồ hoặc chọn ngày để xem chi tiết.</p>
      </div>
      <div className="h-44 min-w-0 text-xs sm:h-64" aria-label="Biểu đồ số dư cuối ngày">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data.days} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="date" tickFormatter={shortDate} minTickGap={24} stroke="var(--muted-foreground)" tickLine={false} axisLine={false} />
            <YAxis width={46} tickFormatter={value => compact.format(value)} domain={["auto", "auto"]}
              stroke="var(--muted-foreground)" tickLine={false} axisLine={false} />
            {data.projected.firstShortfall && <ReferenceLine y={0} ifOverflow="extendDomain" stroke="var(--destructive)" strokeDasharray="4 4" />}
            {simulated && <Line dataKey="baseline" name="Trước mô phỏng" dot={false}
              stroke="var(--muted-foreground)" strokeDasharray="5 4" isAnimationActive={false} />}
            <Line dataKey="balance" name="Số dư dự kiến" dot={false} stroke="var(--primary)" strokeWidth={2.5} isAnimationActive={false} />
            <ReferenceDot x={day.date} y={day.balance} r={5} fill="var(--primary)" stroke="var(--card)" />
            <DayPicker dates={data.days.map(item => item.date)} select={setSelected} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      {simulated && <p className="text-xs text-muted-foreground">Đường liền là sau mô phỏng. Đường đứt là trước mô phỏng.</p>}
      <div className="flex items-center gap-2">
        <Button size="icon" variant="outline" className="size-11 shrink-0" aria-label="Ngày trước"
          disabled={index === 0} onClick={() => setSelected(data.days[index - 1].date)}><ChevronLeft /></Button>
        <NativeSelect value={day.date} aria-label="Ngày dự báo" className="h-11 min-w-0 flex-1"
          onChange={event => setSelected(event.target.value)}>
          {data.days.map(item => <NativeSelectOption key={item.date} value={item.date}>{dateLabel(item.date)}</NativeSelectOption>)}
        </NativeSelect>
        <Button size="icon" variant="outline" className="size-11 shrink-0" aria-label="Ngày sau"
          disabled={index === data.days.length - 1} onClick={() => setSelected(data.days[index + 1].date)}><ChevronRight /></Button>
      </div>
      <div className="rounded-lg bg-muted/50 p-3" aria-live="polite">
        <p className="text-sm text-muted-foreground">Số dư cuối ngày {dateLabel(day.date)}</p>
        <p className={cn("break-words text-xl font-semibold tabular-nums", day.balance < 0 && "text-destructive")}>{money(day.balance)}</p>
        {simulated && <p className="text-sm text-muted-foreground">Trước mô phỏng · {money(day.baseline)}</p>}
        {day.entries.length > 0 && <ul className="mt-2 divide-y divide-border border-t border-border">
          {day.entries.map((entry, i) => <li key={i} className="flex flex-wrap justify-between gap-x-3 py-2 text-sm">
            <span className="min-w-0 break-words">{entry.name} <span className="text-xs text-muted-foreground">· {entryLabel[entry.kind]}</span></span>
            <strong className="tabular-nums">{entry.amount > 0 ? "+" : ""}{money(entry.amount)}</strong>
          </li>)}
        </ul>}
        {!day.entries.length && <p className="mt-2 text-sm text-muted-foreground">Không có khoản thu chi theo lịch ngày này.</p>}
        {(day.living > 0 || day.savings > 0) && <p className="mt-2 text-xs text-muted-foreground">
          Sinh hoạt {money(day.living)} · Dành cho tiết kiệm {money(day.savings)}
        </p>}
      </div>
    </section>
  );
}
