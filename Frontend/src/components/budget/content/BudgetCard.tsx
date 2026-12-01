import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { renderCategoryIcon } from "@/components/admin/content/CategoryTable";
import { Ellipsis } from "lucide-react";
import type { BudgetProgressResponse } from "@/types/budget";

const formatMoney = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
});
const formatPercent = new Intl.NumberFormat("vi-VN", {
  maximumFractionDigits: 1,
});

interface BudgetCardProps {
  budget: BudgetProgressResponse;
  month: number;
  onManage: (action: "edit" | "delete") => void;
}

export default function BudgetCard({ budget, month, onManage }: BudgetCardProps) {
  const remaining = budget.limit - budget.spent;
  const isNearLimit = budget.percent >= 80;
  // Giới hạn chiều rộng của thanh. Số phần trăm bên cạnh vẫn hiển thị tỷ lệ thực.
  const progress = Math.min(100, Math.max(0, budget.percent));
  const progressColor = budget.isExceeded
    ? "bg-destructive"
    : isNearLimit ? "bg-chart-4" : "bg-primary";

  return (
    <article className="min-w-0 space-y-3 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-xs">
      <header className="flex items-center gap-3">
        {/* Dùng cùng icon và màu danh mục như tab Danh mục. */}
        <div
          aria-hidden="true"
          className="flex size-9 shrink-0 items-center justify-center rounded-lg text-white shadow-xs"
          style={{ backgroundColor: budget.categoryColor || "#2563EB" }}
        >
          {renderCategoryIcon(budget.categoryIcon, "size-4")}
        </div>
        <div>
          <h2 className="text-sm font-bold">{budget.categoryName}</h2>
          <p className="text-xs text-muted-foreground">Ngân sách tháng {month}</p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger aria-label={`Thao tác cho ${budget.categoryName}`} className="ml-auto shrink-0 rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground">
            <Ellipsis className="size-5" aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40 rounded-lg p-1">
            <DropdownMenuItem onClick={() => onManage("edit")}>Sửa hạn mức</DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onClick={() => onManage("delete")}>Xóa ngân sách</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      <div className="flex flex-wrap items-baseline gap-1.5">
        <span className="text-lg font-extrabold tracking-tight tabular-nums">{formatMoney.format(budget.spent)}</span>
        <span className="text-xs text-muted-foreground">/ {formatMoney.format(budget.limit)}</span>
      </div>

      <div
        role="progressbar"
        aria-label={`Mức sử dụng ngân sách ${budget.categoryName}`}
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuetext={`${formatPercent.format(budget.percent)}%`}
        className="h-1.5 overflow-hidden rounded-full bg-muted"
      >
        <div className={`h-full rounded-full ${progressColor}`} style={{ width: `${progress}%` }} />
      </div>

      <div className="flex justify-between gap-2 text-xs text-muted-foreground">
        <span>{remaining < 0 ? `Vượt ${formatMoney.format(-remaining)}` : `Còn lại ${formatMoney.format(remaining)}`}</span>
        <span>{formatPercent.format(budget.percent)}%</span>
      </div>

      {/* Hai mốc cảnh báo theo quy tắc ngân sách của backend. */}
      {isNearLimit && (
        <p className={`rounded-lg px-2.5 py-1.5 text-xs ${budget.isExceeded ? "bg-destructive/10 text-destructive" : "bg-chart-4/15 text-foreground"}`}>
          {budget.isExceeded ? "Bạn đã chạm hoặc vượt hạn mức." : "Bạn đã dùng ít nhất 80% hạn mức."}
        </p>
      )}
    </article>
  );
}
