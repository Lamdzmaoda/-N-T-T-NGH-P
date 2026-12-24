import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { renderCategoryIcon } from "@/components/admin/content/CategoryTable";
import { cn } from "@/lib/utils";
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

export default function BudgetCard({ budget, onManage }: BudgetCardProps) {
  const remaining = budget.limit - budget.spent;
  const isNearLimit = !budget.isExceeded && budget.percent >= 80;
  const limitLabel = remaining < 0
    ? `Vượt ${formatMoney.format(-remaining)}`
    : remaining === 0 ? "Đã chạm hạn mức" : `Còn ${formatMoney.format(remaining)}`;

  const statusLabel = budget.isExceeded ? "Vượt mức" : isNearLimit ? "Sắp vượt" : "An toàn";
  const statusBadgeClass = budget.isExceeded
    ? "bg-destructive/15 text-destructive"
    : isNearLimit
      ? "bg-warning/15 text-warning"
      : "bg-success/15 text-success";
  const statusTextClass = budget.isExceeded
    ? "text-destructive"
    : isNearLimit
      ? "text-warning"
      : "text-success";

  // Giới hạn chiều rộng của thanh. Số phần trăm bên cạnh vẫn hiển thị tỷ lệ thực.
  const progress = Math.min(100, Math.max(0, budget.percent));
  const progressColor = budget.isExceeded
    ? "bg-destructive"
    : isNearLimit ? "bg-warning" : "bg-success";

  return (
    <article className="flex min-w-0 flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-4 text-card-foreground transition-colors hover:border-primary/40">
      <header className="flex items-start gap-3">
        {/* Dùng cùng icon và màu danh mục như tab Danh mục. */}
        <div
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground"
          style={{ backgroundColor: budget.categoryColor || undefined }}
        >
          {renderCategoryIcon(budget.categoryIcon, "size-4")}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-bold text-foreground">{budget.categoryName}</h2>
          <span className={cn("mt-1 inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold", statusBadgeClass)}>
            {statusLabel}
          </span>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger aria-label={`Thao tác cho ${budget.categoryName}`} className="ml-auto grid size-9 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
            <Ellipsis className="size-5" aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40 rounded-lg p-1">
            <DropdownMenuItem onClick={() => onManage("edit")}>Sửa hạn mức</DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onClick={() => onManage("delete")}>Xóa ngân sách</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      <div className="space-y-2">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-lg font-extrabold tracking-tight tabular-nums text-foreground">
            {formatMoney.format(budget.spent)}
          </span>
          <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
            / {formatMoney.format(budget.limit)}
          </span>
        </div>

        <div
          role="progressbar"
          aria-label={`Mức sử dụng ngân sách ${budget.categoryName}`}
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuetext={`${formatPercent.format(budget.percent)}%`}
          className="h-2 overflow-hidden rounded-full bg-muted"
        >
          <div className={cn("h-full rounded-full transition-all duration-300", progressColor)} style={{ width: `${progress}%` }} />
        </div>

        <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
          <span className={cn("font-semibold", statusTextClass)}>{limitLabel}</span>
          <span className="shrink-0 font-medium text-muted-foreground">{formatPercent.format(budget.percent)}%</span>
        </div>
      </div>
    </article>
  );
}
