import type { Forecast, ForecastOptions } from "@/types/forecast";
import { dateLabel, money } from "./format";

type Props = { data: Forecast; options: ForecastOptions | null };

export function AllowanceExplanation({ data, options }: Props) {
  const { dailyAllowance, limitingDay, spendingPool } = data.projected;
  const reserve = options?.reserve ?? 0;
  const date = data.days[limitingDay - 1].date;
  return <div className="space-y-1 rounded-lg bg-primary/5 px-4 py-3">
    <h2 className="text-sm font-medium">Hạn mức chi tối đa trong kỳ</h2>
    <p className="text-xl font-bold tabular-nums text-primary">{money(dailyAllowance)}<span className="text-sm font-medium">/ngày</span></p>
    <div className="space-y-1 text-xs leading-relaxed text-muted-foreground">
      {spendingPool < 0 ? <p className="text-destructive">Đến {dateLabel(date)}, kể cả khi chưa chi sinh hoạt,
        bạn vẫn thiếu {money(-spendingPool)} để giữ đủ {money(reserve)} dự phòng.</p> : <>
        <p>Đến {dateLabel(date)}, sau các khoản theo kế hoạch và {money(reserve)} dự phòng, số tiền còn dành cho sinh hoạt là <strong className="text-foreground">{money(spendingPool)}</strong> chia đều cho {limitingDay} ngày.</p>
        <p>{reserve === 0
          ? "Bạn chưa đặt dự phòng. Chi đến mức này có thể khiến số dư gần về 0."
          : "Đây là mức trần nếu chi đều mỗi ngày và muốn giữ đủ tiền dự phòng."}</p>
      </>}
    </div>
  </div>;
}

export function ForecastExplanation({ data, options }: Props) {
  const { projected, outflows, livingHistory: history, historyDays, dailyLiving } = data;
  const count = data.days.length;
  const enabled = options?.livingCosts !== false;
  const adjusted = options?.smoothSpikes !== false && history.spikes.length > 0;
  const hasHistory = historyDays >= 7;
  const rows = [
    ["Chi sinh hoạt ước tính", outflows.living, !enabled ? "Đã tắt" : !hasHistory
      ? "Chưa đủ dữ liệu" : money(dailyLiving) + " × " + count + " ngày"],
    ["Giao dịch định kỳ", outflows.recurring, "Chỉ tính tiền ra khỏi các ví khả dụng"],
    ["Thanh toán khoản vay", outflows.loans, outflows.loans ? "Kỳ trả đã lên lịch hoặc tất toán đã chọn" : "Chưa có kỳ trả được tính"],
    ["Mục tiêu tiết kiệm", outflows.savings, options?.savings ? "Phần cần thêm sau các lịch chuyển tiền" : "Đã tắt"],
    ["Khoản chi mô phỏng", outflows.simulation, options?.expense?.name ?? "Chưa mô phỏng"],
  ] as const;

  return <section className="space-y-4 border-t border-border pt-5 text-sm">
    <h2 className="font-semibold">Tiền dự kiến sẽ đi đâu trong {count} ngày?</h2>
    <div className="space-y-1 rounded-lg bg-muted/50 p-4 leading-relaxed">
      <p>{!enabled ? "Bạn đã tắt ước tính chi sinh hoạt."
        : !hasHistory ? `Mới có ${historyDays}/7 ngày lịch sử cần thiết. Dự báo chưa tính chi sinh hoạt.`
        : <>Dựa trên lịch sử chi tiêu, FinFlow ước tính bạn chi
          <strong> {money(dailyLiving)}/ngày</strong> cho sinh hoạt.</>}
        {" "}Đến {dateLabel(data.end)}, {projected.closing < 0 ? "bạn có thể thiếu" : "bạn dự kiến còn"} <strong>{money(Math.abs(projected.closing))}</strong>.</p>
      <p className="text-xs text-muted-foreground">Số dư ban đầu {money(data.opening)} + tiền vào {money(projected.income)} − tổng chi {money(projected.expense)} = {money(projected.closing)}.</p>
    </div>
    <dl className="divide-y divide-border">
      {rows.map(([name, amount, hint]) => <div key={name} className="flex items-center justify-between gap-3 py-2.5">
        <dt className="min-w-0">{name}
          <span className="block break-words text-xs text-muted-foreground">{hint}</span>
        </dt>
        <dd className="shrink-0 font-medium tabular-nums">{money(amount)}</dd>
      </div>)}
      <div className="flex justify-between gap-2 pt-3 font-semibold">
        <dt>Tổng chi dự kiến</dt>
        <dd className="tabular-nums">{money(projected.expense)}</dd>
      </div>
    </dl>
    {enabled && hasHistory && <div className="space-y-2 text-xs leading-relaxed text-muted-foreground">
      {history.spikes.length > 0 && <p className="font-medium text-foreground">
        {adjusted ? `Sau khi giảm ảnh hưởng của ${history.spikes.length} ngày chi cao, ước tính giảm từ ${money(history.rawDaily)} xuống ${money(history.adjustedDaily)}/ngày.`
          : "Đang dùng mức chi gốc, gồm cả những ngày chi cao."} Bạn có thể thay đổi trong Tùy chỉnh.
      </p>}
      {history.spendingDays < 5 && <p>Chỉ có {history.spendingDays} ngày phát sinh chi. Chưa đủ mẫu để nhận diện ngày chi bất thường, nên một khoản lớn có thể làm tăng ước tính.</p>}
      <details>
        <summary className="cursor-pointer text-sm font-medium text-foreground">Vì sao ước tính {money(dailyLiving)}/ngày?</summary>
        <div className="mt-2 space-y-2">
          <p>Trong {historyDays} ngày từ {dateLabel(history.from)} đến {dateLabel(history.through)}, có {history.spendingDays} ngày phát sinh chi đủ điều kiện.
            {" "}Chỉ tính chi từ ví khả dụng, bỏ giao dịch đã xóa, khoản sinh từ lịch định kỳ và lãi vay do hệ thống ghi.</p>
          <p>{history.weighted
            ? "Tính trung bình mỗi ngày của ba tháng đã kết thúc, kể cả ngày không chi. Tháng gần nhất chiếm 50%, hai tháng trước đó lần lượt chiếm 30% và 20%."
            : "Lấy tổng chi trong khoảng lịch sử chia cho số ngày, gồm cả ngày không chi."} Đổi kỳ dự báo chỉ thay đổi số ngày phía trước.</p>
          {history.cap != null && <p>Từ các ngày có chi, FinFlow tính được ngưỡng {money(history.cap)}/ngày.
            {" "}Khi bật điều chỉnh, phần vượt ngưỡng được bỏ qua để một lần mua sắm lớn ít ảnh hưởng đến ước tính hằng ngày.</p>}
          {history.spikes.map(spike => <p key={spike.date}>{dateLabel(spike.date)} · Thực chi {money(spike.amount)}
            {adjusted && history.cap != null && <> · Chỉ dùng {money(history.cap)} để dự báo</>}</p>)}
          <p>Điều chỉnh này chỉ áp dụng cho dự báo. Giao dịch gốc và số dư ví được giữ nguyên.</p>
        </div>
      </details>
    </div>}
  </section>;
}
