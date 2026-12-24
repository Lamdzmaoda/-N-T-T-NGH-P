import { useEffect, useMemo, useState } from "react";
import { AppSidebar } from "@/components/app-sidebar";
import DashboardHeader from "@/components/layout/DashboardHeader";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useCategoryStore } from "@/stores/useCategoryStore";
import { CategoryCard } from "@/components/category/content/CategoryCard";
import { UserCategoryCreateDialog } from "@/components/category/dialog/UserCategoryCreateDialog";
import { UserCategoryEditDialog } from "@/components/category/dialog/UserCategoryEditDialog";
import type { Category, CategoryType } from "@/types/category";
import { cn } from "@/lib/utils";
import {
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  Plus,
  Search,
} from "lucide-react";

type FilterTab = "ALL" | CategoryType | "PERSONAL" | "SYSTEM";

const FILTER_TABS: { id: FilterTab; label: string }[] = [
  { id: "ALL", label: "Tất cả" },
  { id: "EXPENSE", label: "Chi tiêu" },
  { id: "INCOME", label: "Thu nhập" },
  { id: "PERSONAL", label: "Cá nhân" },
  { id: "SYSTEM", label: "Mặc định" },
];

const CategoriesPage = () => {
  const { categories, loading, fetchAllCategories, deleteCategory } =
    useCategoryStore();

  const [activeTab, setActiveTab] = useState<FilterTab>("ALL");
  const [keyword, setKeyword] = useState("");
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(12);

  const [createOpen, setCreateOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  useEffect(() => {
    fetchAllCategories();
  }, [fetchAllCategories]);

  // Lọc Client-side tức thì (Zero-latency UX)
  const filteredCategories = useMemo(() => {
    const normalizedKeyword = keyword.trim().toLowerCase();
    return categories.filter((cat) => {
      const matchKeyword =
        !normalizedKeyword ||
        cat.name.toLowerCase().includes(normalizedKeyword);

      let matchTab = true;
      if (activeTab === "EXPENSE" || activeTab === "INCOME") {
        matchTab = cat.type === activeTab;
      } else if (activeTab === "PERSONAL") {
        matchTab = !cat.isDefault;
      } else if (activeTab === "SYSTEM") {
        matchTab = Boolean(cat.isDefault);
      }

      return matchKeyword && matchTab;
    });
  }, [categories, keyword, activeTab]);

  // Phân trang Client-side
  const totalElements = filteredCategories.length;
  const totalPages = Math.max(Math.ceil(totalElements / pageSize), 1);
  const safePage = Math.min(currentPage, totalPages - 1);

  const paginatedCategories = useMemo(() => {
    const start = safePage * pageSize;
    return filteredCategories.slice(start, start + pageSize);
  }, [filteredCategories, safePage, pageSize]);

  // Thống kê nhanh
  const stats = useMemo(() => {
    const expenseCount = categories.filter((c) => c.type === "EXPENSE").length;
    const incomeCount = categories.filter((c) => c.type === "INCOME").length;
    const personalCount = categories.filter((c) => !c.isDefault).length;
    return { expenseCount, incomeCount, personalCount };
  }, [categories]);

  const handleTabChange = (tab: FilterTab) => {
    setActiveTab(tab);
    setCurrentPage(0);
  };

  const handleKeywordChange = (value: string) => {
    setKeyword(value);
    setCurrentPage(0);
  };

  const [confirmDeleteCat, setConfirmDeleteCat] = useState<Category | null>(null);

  const handleDelete = (cat: Category) => {
    setConfirmDeleteCat(cat);
  };

  const confirmDeleteCategory = async () => {
    if (!confirmDeleteCat) return;
    await deleteCategory(confirmDeleteCat.id);
    setConfirmDeleteCat(null);
  };

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="flex h-screen flex-col overflow-hidden bg-background">
        <DashboardHeader />

        <div className="dash-enter mx-auto flex w-full max-w-6xl min-h-0 min-w-0 flex-1 flex-col gap-3 p-3 md:gap-4 md:p-6">
          {/* 1. Header trang (ghim cố định) */}
          <div className="flex shrink-0 items-center justify-between gap-2">
            <div className="min-w-0">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Danh mục
              </h1>
              <p className="mt-0.5 hidden text-xs text-muted-foreground md:block">
                Quản lý danh mục thu chi cá nhân và sử dụng các danh mục mặc định từ MoniQ.
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              onClick={() => setCreateOpen(true)}
              className="h-10 shrink-0 gap-1.5 rounded-lg"
            >
              <Plus className="size-4" />
              Thêm danh mục
            </Button>
          </div>

          <Card className="category-page-summary shrink-0 rounded-xl border border-border p-0 ring-0">
            <dl className="grid grid-cols-3 divide-x divide-border">
              <div className="min-w-0 px-2.5 py-2 md:px-4">
                <dt className="text-muted-foreground">Tổng danh mục</dt>
                <dd className="flex flex-wrap items-baseline gap-x-1.5">
                  <span className="text-lg font-bold tabular-nums">{categories.length}</span>
                  <span className="text-muted-foreground">{stats.personalCount} cá nhân</span>
                </dd>
              </div>
              <div className="min-w-0 px-2.5 py-2 md:px-4">
                <dt className="text-muted-foreground">Thu nhập</dt>
                <dd className="text-lg font-bold text-success tabular-nums">{stats.incomeCount}</dd>
              </div>
              <div className="min-w-0 px-2.5 py-2 md:px-4">
                <dt className="text-muted-foreground">Chi tiêu</dt>
                <dd className="text-lg font-bold text-destructive tabular-nums">{stats.expenseCount}</dd>
              </div>
            </dl>
          </Card>

          {/* 3. Thanh Lọc Tabs + Instant Search (ghim cố định) */}
          <div className="flex min-w-0 shrink-0 flex-col justify-between gap-2 rounded-xl border border-border bg-card p-2 md:flex-row md:items-center">
            <div role="group" aria-label="Lọc danh mục" className="grid grid-cols-5 gap-0.5 rounded-lg bg-muted p-0.5 md:flex md:w-fit md:gap-1 md:p-1">
              {FILTER_TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => handleTabChange(tab.id)}
                    className={cn(
                      "min-h-9 min-w-0 cursor-pointer rounded-md px-0.5 text-xs leading-tight font-medium focus-visible:outline-2 focus-visible:outline-ring md:px-3",
                      isActive
                        ? "bg-primary font-semibold text-primary-foreground shadow-xs"
                        : "text-muted-foreground hover:bg-background/60 hover:text-foreground"
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full md:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                aria-label="Tìm theo tên danh mục"
                value={keyword}
                onChange={(e) => handleKeywordChange(e.target.value)}
                placeholder="Tìm danh mục…"
                className="h-9 rounded-lg bg-muted/50 pl-9"
              />
            </div>
          </div>

          {/* 4. Vùng cuộn lưới Thẻ Danh mục (chỉ vùng này cuộn) */}
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1">
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-20 rounded-xl" />
                ))}
              </div>
            ) : paginatedCategories.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card p-12 text-center">
                <FolderKanban className="mb-2 size-10 text-muted-foreground/50" />
                <h3 className="text-sm font-bold text-foreground">
                  Không tìm thấy danh mục nào
                </h3>
                <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                  {activeTab === "PERSONAL"
                    ? "Bạn chưa tự tạo danh mục cá nhân nào. Hãy tạo danh mục riêng đầu tiên!"
                    : "Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc phía trên."}
                </p>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setCreateOpen(true)}
                  className="mt-4 gap-1.5 rounded-lg"
                >
                  <Plus className="size-3.5" /> Thêm danh mục mới
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pb-1">
                {paginatedCategories.map((cat) => (
                  <CategoryCard
                    key={cat.id}
                    category={cat}
                    onEdit={(c) => setEditingCategory(c)}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            )}
          </div>

          {/* 5. Footer Phân trang Client-side (ghim cố định ở đáy) */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl border border-border bg-card px-2.5 py-1.5 text-xs text-muted-foreground sm:px-4">
            <div className="flex min-w-0 items-center gap-1.5">
              <select
                aria-label="Số danh mục mỗi trang"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(0);
                }}
                className="h-7 cursor-pointer rounded-md border border-border bg-background px-2 text-xs font-semibold text-foreground outline-none focus:border-ring"
              >
                <option value={12}>12</option>
                <option value={24}>24</option>
                <option value={48}>48</option>
              </select>
              <span>
                / <strong className="text-foreground">{totalElements}</strong> danh mục
              </span>
            </div>

            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={safePage <= 0}
                onClick={() => setCurrentPage((p) => Math.max(p - 1, 0))}
                aria-label="Trang trước"
                className="size-9 rounded-lg p-0 sm:h-9 sm:w-auto sm:px-2.5"
              >
                <ChevronLeft aria-hidden="true" className="size-4" />
                <span className="hidden sm:inline">Trước</span>
              </Button>
              <span aria-live="polite" className="whitespace-nowrap px-1 text-xs font-semibold text-foreground tabular-nums">
                <span className="sr-only">Trang </span>{safePage + 1} / {totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={safePage + 1 >= totalPages}
                onClick={() => setCurrentPage((p) => p + 1)}
                aria-label="Trang sau"
                className="size-9 rounded-lg p-0 sm:h-9 sm:w-auto sm:px-2.5"
              >
                <span className="hidden sm:inline">Sau</span>
                <ChevronRight aria-hidden="true" className="size-4" />
              </Button>
            </div>
          </div>
        </div>
      </SidebarInset>

      {/* Modals Tạo & Sửa danh mục cá nhân */}
      <UserCategoryCreateDialog open={createOpen} onOpenChange={setCreateOpen} />
      <UserCategoryEditDialog
        category={editingCategory}
        open={!!editingCategory}
        onOpenChange={(open) => !open && setEditingCategory(null)}
      />
      <Dialog
        open={!!confirmDeleteCat}
        onOpenChange={(open) => !open && setConfirmDeleteCat(null)}
      >
        <DialogContent className="border-border bg-card sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-foreground">Xóa danh mục cá nhân</DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Bạn có chắc muốn xóa danh mục &ldquo;{confirmDeleteCat?.name}&rdquo;? Các giao dịch cũ vẫn sẽ được giữ nguyên.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDeleteCat(null)}>
              Hủy
            </Button>
            <Button variant="destructive" onClick={confirmDeleteCategory}>
              Xóa danh mục
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SidebarProvider>
  );
};

export default CategoriesPage;
