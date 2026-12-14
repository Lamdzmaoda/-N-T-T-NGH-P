import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { HealthReport as Report } from "@/services/analyticsService";

const LEVELS = [
  { range: "90 – 100", label: "Rất tốt", desc: "Tài chính vững vàng, dự phòng và tiết kiệm cao." },
  { range: "75 – 89", label: "Tốt", desc: "Cân đối thu chi và kiểm soát nợ tốt." },
  { range: "60 – 74", label: "Khá", desc: "Ổn định nhưng vẫn còn 1–2 mục có thể tối ưu." },
  { range: "40 – 59", label: "Cần cải thiện", desc: "Áp lực chi tiêu, ngân sách hoặc nợ đang cao." },
  { range: "0 – 39", label: "Cần chú ý", desc: "Cần rà soát lại dòng tiền và hạn mức chi ngay." },
];

const CRITERIA_GUIDE = [
  {
    title: "1. Tỷ lệ tiết kiệm (Tối đa 25 điểm)",
    formula: "Tỷ lệ = (Tổng thu − Tổng chi) ÷ Tổng thu × 100%",
    tiers: [
      ["≥ 30%", "25đ"],
      ["20% – < 30%", "20đ"],
      ["15% – < 20%", "16đ"],
      ["10% – < 15%", "12đ"],
      ["5% – < 10%", "8đ"],
      ["Trên 0% – < 5%", "4đ"],
      ["≤ 0%", "0đ"],
    ],
  },
  {
    title: "2. Kiểm soát chi tiêu (Tối đa 20 điểm)",
    formula: "So sánh chi tiêu tháng này với trung bình cùng kỳ 1–3 tháng trước",
    tiers: [
      ["Giảm hoặc không tăng (≤ 0%)", "20đ"],
      ["Tăng ≤ 10%", "18đ"],
      ["Tăng ≤ 20%", "15đ"],
      ["Tăng ≤ 30%", "12đ"],
      ["Tăng ≤ 50%", "8đ"],
      ["Tăng ≤ 100%", "4đ"],
      ["Tăng > 100%", "0đ"],
    ],
  },
  {
    title: "3. Quản lý nợ (Tối đa 20 điểm = 12đ áp lực + 8đ đúng hạn)",
    formula: "Áp lực = Tiền trả nợ/tháng ÷ Thu nhập tháng × 100% | Quá hạn = Số ngày trễ hạn cuối",
    tiers: [
      ["Áp lực ≤ 10% / 20% / 30% / 40% / 50%", "12 / 10 / 8 / 6 / 3đ"],
      ["Áp lực > 50%", "0đ"],
      ["Quá hạn 0 / 1–7 / 8–30 / > 30 ngày", "8 / 5 / 2 / 0đ"],
    ],
  },
  {
    title: "4. Khả năng dự phòng (Tối đa 20 điểm)",
    formula: "Số tháng dự phòng = Tiền khả dụng ÷ (Chi sinh hoạt tháng + Trả nợ tháng)",
    tiers: [
      ["≥ 6 tháng", "20đ"],
      ["4 – < 6 tháng", "17đ"],
      ["3 – < 4 tháng", "15đ"],
      ["2 – < 3 tháng", "12đ"],
      ["1 – < 2 tháng", "8đ"],
      ["Dưới 1 tháng (> 0)", "4đ"],
      ["0 tháng", "0đ"],
    ],
  },
  {
    title: "5. Tuân thủ ngân sách (Tối đa 15 điểm)",
    formula: "Tỷ lệ vượt = Tổng phần vượt từng danh mục ÷ Tổng hạn mức × 100%",
    tiers: [
      ["Không vượt (0%)", "15đ"],
      ["Vượt ≤ 5% / 10% / 20% / 30% / 50%", "14 / 12 / 9 / 6 / 3đ"],
      ["Vượt > 50%", "0đ"],
    ],
  },
];

export function HealthFormulaDialog({
  open,
  onOpenChange,
  report,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  report?: Report;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-w-2xl flex-col gap-4">
        <DialogHeader>
          <DialogTitle>Cách tính điểm sức khỏe tài chính</DialogTitle>
          <DialogDescription>
            Điểm được quy đổi về thang 100 từ các tiêu chí có đủ dữ liệu. Phần thiếu dữ liệu được loại khỏi mẫu số.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="summary" className="flex flex-col gap-3">
          <TabsList className="w-fit">
            <TabsTrigger value="summary">Chi tiết điểm của bạn</TabsTrigger>
            <TabsTrigger value="rules">Công thức &amp; Thang điểm</TabsTrigger>
          </TabsList>

          <TabsContent value="summary" className="flex max-h-96 flex-col gap-4 overflow-y-auto pr-1">
            {report && (
              <>
                <div className="rounded-lg border border-border bg-muted/40 p-3 text-sm">
                  {report.score == null ? (
                    <p className="text-muted-foreground">
                      Cần có cả thu và chi tháng này, tối thiểu 3/5 tiêu chí và từ 60 điểm trọng số trở lên để công bố điểm tổng.
                    </p>
                  ) : (
                    <p className="tabular-nums text-foreground">
                      Đạt <strong>{report.earned}</strong> trên{" "}
                      <strong>{report.available}</strong> điểm có thể tính:{" "}
                      <strong className="text-primary">
                        {report.earned} ÷ {report.available} × 100 ≈ {report.score} điểm
                      </strong>
                    </p>
                  )}
                </div>

                <div className="overflow-hidden rounded-lg border border-border">
                  <table className="w-full text-sm">
                    <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2 text-left font-medium">Tiêu chí</th>
                        <th className="px-3 py-2 text-right font-medium">Đạt</th>
                        <th className="px-3 py-2 text-right font-medium">Có thể tính</th>
                        <th className="px-3 py-2 text-right font-medium">Tối đa</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {report.criteria.map((item) => (
                        <tr key={item.name}>
                          <td className="px-3 py-2 font-medium text-foreground">{item.name}</td>
                          <td className="px-3 py-2 text-right tabular-nums">
                            {item.available > 0 ? item.earned : "—"}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">
                            {item.available}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">
                            {item.weight}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="border-t border-border bg-muted/20 font-semibold">
                      <tr>
                        <td className="px-3 py-2">Tổng</td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {report.available > 0 ? report.earned : "—"}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">{report.available}</td>
                        <td className="px-3 py-2 text-right tabular-nums">100</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </>
            )}

            <div className="flex flex-col gap-2">
              <p className="text-xs font-semibold text-muted-foreground">Bảng xếp loại</p>
              <div className="flex flex-col gap-1.5">
                {LEVELS.map((lv) => (
                  <div
                    key={lv.label}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border px-3 py-1.5 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="tabular-nums">
                        {lv.range}
                      </Badge>
                      <span className="font-semibold text-foreground">{lv.label}</span>
                    </div>
                    <span className="text-muted-foreground">{lv.desc}</span>
                  </div>
                ))}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="rules" className="flex max-h-96 flex-col gap-3 overflow-y-auto pr-1">
            {CRITERIA_GUIDE.map((g) => (
              <div key={g.title} className="flex flex-col gap-2 rounded-lg border border-border p-3">
                <p className="text-sm font-semibold text-foreground">{g.title}</p>
                <p className="rounded-md bg-muted/50 px-2.5 py-1.5 text-xs text-muted-foreground">
                  {g.formula}
                </p>
                <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                  {g.tiers.map(([cond, pts]) => (
                    <div
                      key={cond}
                      className="flex items-center justify-between rounded border border-border/60 px-2.5 py-1 text-xs"
                    >
                      <span className="text-muted-foreground">{cond}</span>
                      <span className="font-semibold tabular-nums text-foreground">{pts}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}

            <p className="text-xs text-muted-foreground">
              Lưu ý: Thu chi tự động loại trừ chuyển ví nội bộ, giải ngân khoản vay và trả gốc. Tiền khả dụng tính các ví thuộc tổng tài sản (trừ ví tín dụng).
            </p>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}