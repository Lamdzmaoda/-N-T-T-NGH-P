import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { renderCategoryIcon } from "@/components/admin/content/CategoryTable";
import type { Category } from "@/types/category";
import { cn } from "@/lib/utils";
import { Lock as LockIcon, Pencil, Trash2, User as UserIcon } from "lucide-react";

interface CategoryCardProps {
  category: Category;
  onEdit: (category: Category) => void;
  onDelete: (category: Category) => void;
}

export const CategoryCard = ({
  category,
  onEdit,
  onDelete,
}: CategoryCardProps) => {
  const isIncome = category.type === "INCOME";
  const isSystem = Boolean(category.isDefault);

  return (
    <Card className="flex flex-row items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3.5 shadow-xs transition-all hover:border-primary/40 hover:shadow-md">
      {/* Trái: Icon màu + Tên + Badges */}
      <div className="flex items-center gap-3 min-w-0">
        <div
          className="size-11 rounded-xl flex items-center justify-center text-white shadow-xs shrink-0"
          style={{ backgroundColor: category.color || "#2563EB" }}
        >
          {renderCategoryIcon(category.icon, "size-5")}
        </div>

        <div className="flex flex-col min-w-0">
          <span className="truncate text-sm font-bold text-foreground">
            {category.name}
          </span>

          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
            <span
              className={cn(
                "rounded-md border px-2 py-0.5 text-xs font-semibold",
                isIncome
                  ? "border-success/30 bg-success/10 text-success"
                  : "border-destructive/30 bg-destructive/10 text-destructive"
              )}
            >
              {isIncome ? "Thu nhập" : "Chi tiêu"}
            </span>

            {isSystem ? (
              <span
                title="Danh mục mặc định của hệ thống — không thể chỉnh sửa"
                className="inline-flex items-center gap-1 rounded-md border border-border bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground"
              >
                <LockIcon className="size-2.5" />
                Mặc định
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-md border border-primary/30 bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                <UserIcon className="size-2.5" />
                Cá nhân
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Phải: Nút Sửa / Xóa (chỉ hiện với danh mục Cá nhân) */}
      {!isSystem && (
        <div className="flex items-center gap-1 shrink-0">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onEdit(category)}
            title="Chỉnh sửa danh mục"
            className="size-8 rounded-lg p-0 text-muted-foreground hover:bg-primary/10 hover:text-primary"
          >
            <Pencil className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onDelete(category)}
            title="Xóa danh mục"
            className="size-8 rounded-lg p-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      )}
    </Card>
  );
};