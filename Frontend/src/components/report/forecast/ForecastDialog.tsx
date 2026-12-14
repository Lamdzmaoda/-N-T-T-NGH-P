import { useForm, Controller, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { Label } from "@/components/ui/label";
import { forecastSchema, type Forecast, type ForecastOptions } from "@/types/forecast";
import { dateLabel, money } from "./format";

export function ForecastDialog({ data, options, simulate, close, apply }: {
  data: Forecast; options: ForecastOptions | null; simulate: boolean;
  close: () => void; apply: (options: ForecastOptions) => void;
}) {
  const blank = { name: "", date: data.start, amount: 0 };
  const { control, register, handleSubmit, setValue, formState: { errors } } = useForm<ForecastOptions>({
    resolver: zodResolver(forecastSchema(data.start, data.end)),
    defaultValues: {
      livingCosts: true, smoothSpikes: true, savings: false, receivables: false, reserve: 0, loanIds: [],
      ...options, expense: options?.expense ?? (simulate ? blank : undefined),
    },
  });
  const expense = useWatch({ control, name: "expense" });
  const [livingCosts, smoothSpikes] = useWatch({ control, name: ["livingCosts", "smoothSpikes"] });
  const history = data.livingHistory;
  const rate = smoothSpikes ? history.adjustedDaily : history.rawDaily;
  return <Dialog open onOpenChange={open => { if (!open) close(); }}>
    <DialogContent className="flex max-h-5/6 flex-col sm:max-w-lg">
      <DialogHeader className="shrink-0">
        <DialogTitle>Điều chỉnh dự báo</DialogTitle>
        <DialogDescription>{dateLabel(data.start)} – {dateLabel(data.end)} · Chỉ tính thử, không ghi giao dịch vào ví.</DialogDescription>
      </DialogHeader>
      <form className="flex min-h-0 flex-col gap-4" onSubmit={handleSubmit(apply)}>
        <div className="min-h-0 space-y-5 overflow-y-auto px-1 py-1 text-sm">
          <fieldset className="grid gap-3 rounded-lg border border-border bg-muted/30 p-3">
            <label className="flex items-center gap-2 font-semibold">
              <input type="checkbox" className="accent-primary" checked={!!expense}
                onChange={e => setValue("expense", e.target.checked ? blank : undefined)} />
              Mô phỏng một khoản chi
            </label>
            {expense && <>
              <div className="grid gap-1.5">
                <Label htmlFor="simulation-name">Tên khoản chi</Label>
                <Input id="simulation-name" placeholder="Ví dụ mua laptop" {...register("expense.name")} />
                {errors.expense?.name && <p className="text-xs text-destructive">{errors.expense.name.message}</p>}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="grid content-start gap-1.5">
                  <Label htmlFor="simulation-amount">Số tiền (₫)</Label>
                  <Controller name="expense.amount" control={control} render={({ field }) =>
                    <MoneyInput id="simulation-amount" asNumber value={field.value} onValueChange={field.onChange}
                      name={field.name} onBlur={field.onBlur} ref={field.ref} />} />
                  {errors.expense?.amount && <p className="text-xs text-destructive">{errors.expense.amount.message}</p>}
                </div>
                <div className="grid content-start gap-1.5">
                  <Label htmlFor="simulation-date">Ngày dự kiến</Label>
                  <Input type="date" id="simulation-date" min={data.start} max={data.end} {...register("expense.date")} />
                  {errors.expense?.date && <p className="text-xs text-destructive">{errors.expense.date.message}</p>}
                </div>
              </div>
            </>}
          </fieldset>
          <div className="grid gap-1.5">
            <Label htmlFor="forecast-reserve">Số dư muốn giữ lại (₫)</Label>
            <Controller name="reserve" control={control} render={({ field }) =>
              <MoneyInput id="forecast-reserve" asNumber name={field.name} value={field.value}
                onValueChange={field.onChange} onBlur={field.onBlur} ref={field.ref} />} />
            {errors.reserve && <p className="text-xs text-destructive">{errors.reserve.message}</p>}
            <p className="text-xs text-muted-foreground">Tiền này vẫn nằm trong ví. Hạn mức mỗi ngày sẽ giảm để giữ lại số tiền này.</p>
          </div>
          <fieldset className="grid gap-3">
            <legend className="mb-2 font-semibold">Khoản đưa vào dự báo</legend>
            <div className="grid gap-1.5">
              <label className="flex items-center gap-2">
                <input type="checkbox" className="accent-primary" {...register("livingCosts")} />
                Chi sinh hoạt ước tính · {data.historyDays < 7 ? "Chưa đủ dữ liệu" : money(rate) + "/ngày"}
              </label>
              <p className="pl-5 text-xs text-muted-foreground">
                {data.historyDays < 7 ? `Có ${data.historyDays}/7 ngày lịch sử. Dự báo tạm bỏ qua chi sinh hoạt.`
                  : `Dựa trên ${data.historyDays} ngày từ ${dateLabel(history.from)} đến ${dateLabel(history.through)}, gồm cả ngày không chi.`}
              </p>
              {livingCosts && history.spikes.length > 0 && <>
                <label className="ml-5 flex items-center gap-2">
                  <input type="checkbox" className="accent-primary" {...register("smoothSpikes")} />
                  Giảm ảnh hưởng của {history.spikes.length} ngày chi cao bất thường
                </label>
                <p className="pl-10 text-xs text-muted-foreground">Mức gốc {money(history.rawDaily)}/ngày · Sau điều chỉnh {money(history.adjustedDaily)}/ngày. Lịch sử giao dịch được giữ nguyên.</p>
              </>}
            </div>
            <label className="flex items-center gap-2"><input type="checkbox" className="accent-primary" {...register("receivables")} />Khoản cho vay dự kiến thu đúng hạn</label>
            <label className="flex items-center gap-2"><input type="checkbox" className="accent-primary" {...register("savings")} />Dành tiền hằng ngày cho mục tiêu tiết kiệm</label>
          </fieldset>
          {data.loans.length > 0 && <fieldset className="grid gap-3">
            <legend className="mb-2 font-semibold">Mô phỏng thanh toán toàn bộ dư nợ</legend>
            <p className="text-xs text-muted-foreground">Các kỳ trả đã nhập ngày và số tiền trong Sổ nợ sẽ tự vào dự báo. Nếu chọn tất toán, dự báo chỉ tính dư nợ hiện tại của khoản đó vào ngày đến hạn. Dư nợ chưa gồm lãi phát sinh.</p>
            <Controller name="loanIds" control={control} render={({ field }) => <>
              {data.loans.map(loan => <label key={loan.id} className="flex items-start gap-2">
                <input type="checkbox" className="mt-1 accent-primary" checked={field.value.includes(loan.id)}
                  disabled={!loan.dueDate || loan.dueDate < data.start}
                  onChange={e => field.onChange(e.target.checked ? [...field.value, loan.id] : field.value.filter(id => id !== loan.id))} />
                <span className="min-w-0 flex-1 break-words">{loan.name}
                  <small className="block text-muted-foreground">{loan.credit ? "Tín dụng" : "Khoản vay"} · {loan.dueDate ? dateLabel(loan.dueDate) : "Chưa có hạn"}</small>
                </span>
                <span className="font-medium">{money(loan.remaining)}</span>
              </label>)}
            </>} />
            {errors.loanIds && <p className="text-xs text-destructive">{errors.loanIds.message}</p>}
          </fieldset>}
        </div>
        <DialogFooter className="shrink-0">
          <Button type="button" variant="outline" onClick={close}>Hủy</Button>
          <Button type="submit">Xem dự báo</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}
