import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { money, shortDate } from "@/components/savings/helpers";
import type { RecurringTransaction } from "@/types/recurring";

export default function RecurringDetailDialog({ item, name, typeLabel, frequencyLabel, statusLabel, close, edit, toggle, skip, remove, pending }: {
  item: RecurringTransaction;
  name: string;
  typeLabel: string;
  frequencyLabel: string;
  statusLabel: string;
  close: () => void;
  edit: () => void;
  toggle: () => void;
  skip: () => void;
  remove: () => void;
  pending: boolean;
}) {
  const details = [
    ["Loại giao dịch", typeLabel],
    ["Tần suất", frequencyLabel],
    ["Ví nguồn", item.walletName],
    ...(item.destinationWalletName ? [["Ví nhận", item.destinationWalletName]] : []),
    ...(item.categoryName ? [["Danh mục", item.categoryName]] : []),
    ["Ngày bắt đầu", item.startDate ? shortDate(item.startDate) : "Không có thông tin"],
    ["Ngày kết thúc", item.endDate ? shortDate(item.endDate) : "Không thời hạn"],
    ...(statusLabel !== "Đã kết thúc" ? [["Kỳ tiếp theo", shortDate(item.nextRunDate)]] : []),
    ["Kỳ gần nhất", item.lastRunDate ? shortDate(item.lastRunDate) : "Chưa thực hiện"],
    ["Nhắc trước", item.reminderDaysBefore != null && item.reminderDaysBefore > 0 ? `${item.reminderDaysBefore} ngày` : "Không nhắc trước"],
  ];

  return <Dialog open onOpenChange={(open) => { if (!open) close(); }}>
    <DialogContent className="savings-theme max-h-11/12 overflow-y-auto rounded-xl bg-card sm:max-w-lg">
      <DialogHeader><DialogTitle>Chi tiết lịch định kỳ</DialogTitle><DialogDescription>{name}</DialogDescription></DialogHeader>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-muted p-4">
        <div><p className="text-sm text-muted-foreground">Số tiền mỗi kỳ</p><p className="text-xl font-semibold tabular-nums">{money(item.amount)}</p></div>
        <Badge variant={item.isActive ? "secondary" : "outline"}>{statusLabel}</Badge>
      </div>
      <dl className="grid grid-cols-1 gap-4 rounded-lg border border-border p-4 sm:grid-cols-2">
        {details.map(([label, value]) => <div key={label} className="min-w-0"><dt className="text-muted-foreground">{label}</dt><dd className="break-words text-sm font-medium">{value}</dd></div>)}
      </dl>
      {item.note && <div><h3 className="font-semibold">Ghi chú</h3><p className="mt-1 break-words text-sm text-muted-foreground">{item.note}</p></div>}
      <DialogFooter className="flex-wrap">
        <Button variant="destructive" disabled={pending} onClick={remove}>Xóa</Button>
        <Button variant="outline" disabled={pending} onClick={edit}>Chỉnh sửa</Button>
        {item.isActive && <Button variant="outline" disabled={pending} onClick={skip}>Bỏ kỳ tiếp theo</Button>}
        {statusLabel !== "Đã kết thúc" && <Button disabled={pending} onClick={toggle}>{item.isActive ? "Tạm dừng" : "Tiếp tục"}</Button>}
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
