import { useState } from "react";
import {
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  FileText,
  Globe,
  EyeOff,
} from "lucide-react";
import type { BlogPost } from "@/types/blog";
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
import { useBlogAdminStore } from "@/stores/useBlogAdminStore";
import AdminConfirmDialog from "@/components/admin/dialog/AdminConfirmDialog";
import { getErrorMessage } from "@/lib/errorHandler";
import { toast } from "sonner";

interface Props {
  onEdit: (post: BlogPost) => void;
}

export const BlogPostTable = ({ onEdit }: Props) => {
  const { postPage, loading, filters, setFilters, fetchPosts, updateStatus, deletePost } =
    useBlogAdminStore();
  const [pendingDelete, setPendingDelete] = useState<BlogPost | null>(null);

  const posts = postPage?.content || [];
  const totalElements = postPage?.totalElements || 0;
  const totalPages = Math.max(postPage?.totalPages || 1, 1);
  const currentPage = filters.page ?? 0;
  const pageSize = filters.size ?? 10;

  const formatDate = (value?: string | null) => {
    if (!value) return "—";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    return d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
  };

  const handleTogglePublish = async (post: BlogPost) => {
    const next = post.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    try {
      await updateStatus(post.id, next);
      toast.success(next === "PUBLISHED" ? "Đã xuất bản bài viết" : "Đã chuyển về bản nháp");
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể đổi trạng thái"));
    }
  };

  const handleDelete = async () => {
    if (!pendingDelete) return;
    try {
      await deletePost(pendingDelete.id);
      toast.success("Đã xóa bài viết");
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể xóa bài viết"));
      throw error;
    }
  };

  return (
    <>
      <Card className="flex min-h-0 flex-1 flex-col gap-0 overflow-hidden py-0">
        <div className="min-h-0 flex-1 overflow-auto">
          <table className="w-full caption-bottom text-xs">
            <TableHeader className="sticky top-0 z-10 border-b border-border bg-card">
              <TableRow className="hover:bg-card">
                <TableHead className="w-72">Tiêu đề</TableHead>
                <TableHead>Tags</TableHead>
                <TableHead className="w-28">Trạng thái</TableHead>
                <TableHead className="w-28">Tác giả</TableHead>
                <TableHead className="w-28">Cập nhật</TableHead>
                <TableHead className="w-32 text-center">Hành động</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-12 text-center text-muted-foreground">
                    <Loader2 className="mx-auto mb-2 size-5 animate-spin text-primary" />
                    Đang tải bài viết...
                  </TableCell>
                </TableRow>
              ) : posts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-12 text-center text-muted-foreground">
                    <FileText className="mx-auto mb-2 size-5 text-muted-foreground" />
                    Chưa có bài viết nào
                  </TableCell>
                </TableRow>
              ) : (
                posts.map((post) => (
                  <TableRow key={post.id}>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="truncate font-semibold text-foreground">{post.title}</span>
                        <span className="truncate font-mono text-[10px] text-muted-foreground">/{post.slug}</span>
                      </div>
                    </TableCell>
                    <TableCell className="max-w-48 truncate text-muted-foreground">
                      {post.tags || "—"}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={post.status === "PUBLISHED" ? "default" : "secondary"}
                        className="text-[10px] font-semibold"
                      >
                        {post.status === "PUBLISHED" ? "Đã xuất bản" : "Bản nháp"}
                      </Badge>
                    </TableCell>
                    <TableCell className="truncate text-muted-foreground">
                      {post.authorName || "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(post.update_at || post.create_at)}
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          type="button"
                          onClick={() => handleTogglePublish(post)}
                          title={post.status === "PUBLISHED" ? "Gỡ xuất bản" : "Xuất bản"}
                        >
                          {post.status === "PUBLISHED" ? (
                            <EyeOff className="size-3.5" />
                          ) : (
                            <Globe className="size-3.5" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          type="button"
                          onClick={() => onEdit(post)}
                          title="Chỉnh sửa"
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          type="button"
                          onClick={() => setPendingDelete(post)}
                          title="Xóa"
                        >
                          <Trash2 className="size-3.5 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </table>
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-border bg-card px-3 py-2 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <span>Hiển thị</span>
            <select
              value={pageSize}
              aria-label="Số bài mỗi trang"
              onChange={(e) => {
                const newSize = Number(e.target.value);
                setFilters({ size: newSize, page: 0 });
                fetchPosts(0);
              }}
              className="h-7 cursor-pointer border border-border bg-background px-2 text-xs font-semibold text-foreground outline-none focus:border-ring"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
            <span>
              trong tổng số <strong className="text-foreground">{totalElements}</strong> bài viết
            </span>
          </div>

          <div className="ml-auto flex items-center gap-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={currentPage <= 0 || loading}
              onClick={() => fetchPosts(currentPage - 1)}
              aria-label="Trang trước"
            >
              <ChevronLeft className="size-4" />
              <span className="hidden sm:inline">Trước</span>
            </Button>
            <span className="px-1 text-xs font-semibold text-foreground">
              Trang {currentPage + 1} / {totalPages}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={currentPage + 1 >= totalPages || loading}
              onClick={() => fetchPosts(currentPage + 1)}
              aria-label="Trang sau"
            >
              <span className="hidden sm:inline">Sau</span>
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      </Card>

      <AdminConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title="Xóa bài viết"
        description={`Bài viết "${pendingDelete?.title ?? ""}" sẽ bị xóa (mềm) khỏi danh sách quản trị.`}
        confirmLabel="Xóa bài viết"
        destructive
        onConfirm={handleDelete}
      />
    </>
  );
};
