import { useEffect, useState } from "react";
import {
  Pencil,
  Eye,
  EyeOff,
  Trash2,
  Loader2,
  Utensils,
  ShoppingBag,
  Car,
  FileText,
  Gamepad2,
  HeartPulse,
  GraduationCap,
  Wallet,
  Gift,
  TrendingUp,
  Coins,
  Tag,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type { Category } from "@/types/category";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table";

export const renderCategoryIcon = (iconName?: string, className = "size-4") => {
  switch (iconName?.toLowerCase()) {
    case "utensils":
      return <Utensils className={className} />;
    case "shopping-bag":
      return <ShoppingBag className={className} />;
    case "car":
      return <Car className={className} />;
    case "file-invoice":
    case "file-text":
      return <FileText className={className} />;
    case "gamepad":
      return <Gamepad2 className={className} />;
    case "heart-pulse":
      return <HeartPulse className={className} />;
    case "graduation-cap":
      return <GraduationCap className={className} />;
    case "wallet":
      return <Wallet className={className} />;
    case "gift":
      return <Gift className={className} />;
    case "chart-line":
    case "trending-up":
      return <TrendingUp className={className} />;
    case "coins":
      return <Coins className={className} />;
    default:
      return <Tag className={className} />;
  }
};

interface CategoryTableProps {
  categories: Category[];
  loading: boolean;
  onEdit: (cat: Category) => void;
  onToggleStatus: (cat: Category) => void;
  onPermanentDelete: (cat: Category) => void;
}

export const CategoryTable = ({
  categories,
  loading,
  onEdit,
  onToggleStatus,
  onPermanentDelete,
}: CategoryTableProps) => {
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    setCurrentPage(0);
  }, [categories]);

  const totalPages = Math.max(Math.ceil(categories.length / pageSize), 1);
  const safePage = Math.min(currentPage, totalPages - 1);
  const paginatedCategories = categories.slice(
    safePage * pageSize,
    (safePage + 1) * pageSize,
  );

  return (
    <Card className="flex min-h-0 flex-1 flex-col gap-0 overflow-hidden py-0">
      <div className="min-h-0 flex-1 overflow-auto">
        <table className="w-full caption-bottom text-xs">
          <TableHeader className="sticky top-0 z-10 border-b border-border bg-card">
            <TableRow className="hover:bg-card">
              <TableHead className="w-12 text-center">STT</TableHead>
              <TableHead className="w-16 text-center">Icon</TableHead>
              <TableHead>Tên danh mục</TableHead>
              <TableHead className="text-center">Loại danh mục</TableHead>
              <TableHead className="text-center">Màu sắc</TableHead>
              <TableHead className="text-center">Trạng thái</TableHead>
              <TableHead className="w-32 text-center">Hành động</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} className="py-12 text-center text-muted-foreground">
                  <Loader2 className="mx-auto mb-2 size-5 animate-spin text-primary" />
                  <span>Đang tải danh mục...</span>
                </TableCell>
              </TableRow>
            ) : categories.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-12 text-center text-muted-foreground">
                  Không tìm thấy danh mục nào phù hợp
                </TableCell>
              </TableRow>
            ) : (
              paginatedCategories.map((cat, idx) => {
                const isExpense = cat.type === "EXPENSE";
                const isActive = cat.isActive !== false;
                return (
                  <TableRow key={cat.id}>
                    <TableCell className="text-center font-medium text-muted-foreground">
                      {safePage * pageSize + idx + 1}
                    </TableCell>
                    <TableCell className="text-center">
                      <div
                        className="mx-auto flex size-8 items-center justify-center rounded-lg text-primary-foreground shadow-xs"
                        style={{ backgroundColor: cat.color || "#3b82f6" }}
                      >
                        {renderCategoryIcon(cat.icon, "size-4")}
                      </div>
                    </TableCell>
                    <TableCell className="font-bold text-foreground">
                      {cat.name}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge
                        variant={isExpense ? "destructive" : "default"}
                        className="text-[10px]"
                      >
                        {isExpense ? "Khoản chi" : "Khoản thu"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center font-mono text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="size-3 rounded-full border border-border"
                          style={{ backgroundColor: cat.color || "#3b82f6" }}
                        />
                        {cat.color || "#3b82f6"}
                      </span>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge
                        variant={isActive ? "secondary" : "destructive"}
                        className="text-[10px]"
                      >
                        {isActive ? "Đang hoạt động" : "Đã ẩn"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          type="button"
                          onClick={() => onEdit(cat)}
                          title="Chỉnh sửa"
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          variant={isActive ? "outline" : "secondary"}
                          size="icon-xs"
                          type="button"
                          onClick={() => onToggleStatus(cat)}
                          title={isActive ? "Ẩn danh mục" : "Hiện lại danh mục"}
                        >
                          {isActive ? (
                            <EyeOff className="size-3.5 text-muted-foreground" />
                          ) : (
                            <Eye className="size-3.5 text-primary" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          type="button"
                          onClick={() => onPermanentDelete(cat)}
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          title="Xóa vĩnh viễn"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </table>
      </div>

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-border bg-card px-3 py-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <span>Hiển thị</span>
          <select
            value={pageSize}
            aria-label="Số danh mục mỗi trang"
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setCurrentPage(0);
            }}
            className="h-7 cursor-pointer border border-border bg-background px-2 text-xs font-semibold text-foreground outline-none focus:border-ring"
          >
            <option value={5}>5</option>
            <option value={10}>10</option>
            <option value={20}>20</option>
          </select>
          <span>
            trong tổng số <strong className="text-foreground">{categories.length}</strong> danh mục
          </span>
        </div>

        <div className="ml-auto flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={safePage <= 0 || loading}
            onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
            aria-label="Trang trước"
          >
            <ChevronLeft className="size-4" />
            <span className="hidden sm:inline">Trước</span>
          </Button>
          <span className="px-1 text-xs font-semibold text-foreground">
            Trang {safePage + 1} / {totalPages}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={safePage + 1 >= totalPages || loading}
            onClick={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
            aria-label="Trang sau"
          >
            <span className="hidden sm:inline">Sau</span>
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>
    </Card>
  );
};
