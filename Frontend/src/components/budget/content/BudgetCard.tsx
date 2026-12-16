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
  const limitLabel = remaining < 0
    ? `Vượt ${formatMoney.format(-remaining)}`
    : remaining === 0 ? "Đã chạm hạn mức" : `Còn lại ${formatMoney.format(remaining)}`;
  // Giới hạn chiều rộng của thanh. Số phần trăm bên cạnh vẫn hiển thị tỷ lệ thực.
  const progress = Math.min(100, Math.max(0, budget.percent));
  const progressColor = budget.isExceeded
    ? "bg-destructive"
    : isNearLimit ? "bg-chart-4" : "bg-primary";

  return (
    <article className="min-w-0 space-y-2 rounded-xl border border-border bg-card p-3 text-card-foreground md:space-y-3 md:p-4">
      <header className="flex items-center gap-3">
        {/* Dùng cùng icon và màu danh mục như tab Danh mục. */}
        <div
          aria-hidden="true"
          className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground"
          style={{ backgroundColor: budget.categoryColor || undefined }}
        >
          {renderCategoryIcon(budget.categoryIcon, "size-4")}
        </div>
        <div className="min-w-0">
          <h2 className="text-sm font-bold break-words">{budget.categoryName}</h2>
          <p className="text-xs text-muted-foreground">Ngân sách tháng {month}</p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger aria-label={`Thao tác cho ${budget.categoryName}`} className="ml-auto grid size-10 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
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

      <div className="flex items-baseline justify-between gap-2 text-xs text-muted-foreground">
        <span className={budget.isExceeded ? "font-semibold text-destructive" : undefined}>{limitLabel}</span>
        <span className="shrink-0 tabular-nums">{formatPercent.format(budget.percent)}%</span>
      </div>

      {isNearLimit && !budget.isExceeded && remaining > 0 && (
        <p className="rounded-lg bg-chart-4/15 px-2.5 py-1.5 text-xs text-foreground">
          Sắp chạm hạn mức
        </p>
      )}
    </article>
  );
}
