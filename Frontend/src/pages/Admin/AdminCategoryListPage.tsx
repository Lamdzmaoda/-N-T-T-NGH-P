import { useEffect, useState, useMemo } from "react";
import type { Category, CategoryType } from "@/types/category";
import { categoryService } from "@/services/categoryService";
import { CategoryTable } from "@/components/admin/content/CategoryTable";
import { CategoryCreateDialog } from "@/components/admin/dialog/CategoryCreateDialog";
import { CategoryEditDialog } from "@/components/admin/dialog/CategoryEditDialog";
import { CategoryFilterBar } from "@/components/admin/sidebar/CategoryFilterBar";
import AdminConfirmDialog from "@/components/admin/dialog/AdminConfirmDialog";
import { getErrorMessage } from "@/lib/errorHandler";
import { toast } from "sonner";

type PendingAction =
  | { type: "toggle" | "delete"; category: Category }
  | null;

const AdminCategoryListPage = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [keyword, setKeyword] = useState("");
  const [typeFilter, setTypeFilter] = useState<"ALL" | CategoryType>("ALL");

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const data = await categoryService.getAdminCategories();
      setCategories(data);
    } catch (error) {
      console.error("Lỗi tải danh mục:", error);
      toast.error(getErrorMessage(error, "Không thể tải danh sách danh mục"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const filteredCategories = useMemo(() => {
    return categories.filter((cat) => {
      const matchKeyword =
        !keyword.trim() ||
        cat.name.toLowerCase().includes(keyword.trim().toLowerCase());
      const matchType = typeFilter === "ALL" || cat.type === typeFilter;
      return matchKeyword && matchType;
    });
  }, [categories, keyword, typeFilter]);

  const expenseCount = categories.filter((c) => c.type === "EXPENSE").length;
  const incomeCount = categories.filter((c) => c.type === "INCOME").length;

  const handleConfirmAction = async () => {
    if (!pendingAction) return;
    const { type, category } = pendingAction;
    try {
      if (type === "toggle") {
        const isHiding = category.isActive !== false;
        await categoryService.toggleAdminCategoryStatus(category.id);
        toast.success(
          isHiding ? "Đã ẩn danh mục thành công" : "Đã hiện lại danh mục",
        );
      } else {
        await categoryService.permanentDeleteAdminCategory(category.id);
        toast.success(`Đã xóa vĩnh viễn danh mục ${category.name}`);
      }
      await fetchCategories();
    } catch (error) {
      toast.error(getErrorMessage(error, "Thao tác thất bại"));
      throw error;
    }
  };

  const confirmTitle =
    pendingAction?.type === "delete"
      ? "Xóa vĩnh viễn danh mục"
      : pendingAction?.category.isActive !== false
        ? "Ẩn danh mục"
        : "Hiện lại danh mục";

  const confirmDescription =
    pendingAction?.type === "delete"
      ? `Danh mục "${pendingAction.category.name}" sẽ bị xóa vĩnh viễn khỏi cơ sở dữ liệu. Hành động này không thể hoàn tác.`
      : pendingAction?.category.isActive !== false
        ? `Danh mục "${pendingAction?.category.name}" sẽ bị ẩn khỏi người dùng.`
        : `Danh mục "${pendingAction?.category.name}" sẽ được hiện lại cho người dùng.`;

  const confirmLabel =
    pendingAction?.type === "delete"
      ? "Xóa vĩnh viễn"
      : pendingAction?.category.isActive !== false
        ? "Ẩn danh mục"
        : "Hiện lại";

  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <div className="shrink-0">
        <h1 className="text-2xl font-black tracking-tight text-foreground">
          Quản lý Danh mục Hệ thống
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">
          Cấu hình các danh mục chi tiêu &amp; thu nhập mặc định cho toàn bộ người dùng FinFlow.
        </p>
      </div>

      <div className="shrink-0">
        <CategoryFilterBar
          keyword={keyword}
          onKeywordChange={setKeyword}
          typeFilter={typeFilter}
          onTypeFilterChange={setTypeFilter}
          totalCount={categories.length}
          expenseCount={expenseCount}
          incomeCount={incomeCount}
          onReset={() => {
            setKeyword("");
            setTypeFilter("ALL");
          }}
          onOpenCreate={() => setIsCreateOpen(true)}
        />
      </div>

      <CategoryTable
        categories={filteredCategories}
        loading={loading}
        onEdit={(cat) => {
          setEditingCategory(cat);
          setIsEditOpen(true);
        }}
        onToggleStatus={(cat) => setPendingAction({ type: "toggle", category: cat })}
        onPermanentDelete={(cat) => setPendingAction({ type: "delete", category: cat })}
      />

      <CategoryCreateDialog
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        onSuccess={fetchCategories}
      />

      <CategoryEditDialog
        category={editingCategory}
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        onSuccess={fetchCategories}
      />

      <AdminConfirmDialog
        open={pendingAction !== null}
        onOpenChange={(open) => !open && setPendingAction(null)}
        title={confirmTitle}
        description={confirmDescription}
        confirmLabel={confirmLabel}
        destructive={
          pendingAction?.type === "delete" ||
          pendingAction?.category.isActive !== false
        }
        onConfirm={handleConfirmAction}
      />
    </div>
  );
};

export default AdminCategoryListPage;
