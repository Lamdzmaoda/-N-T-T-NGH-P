import { useState } from "react";
import { Eye, Trash2, ChevronLeft, ChevronRight, Loader2, Mail } from "lucide-react";
import type { ContactMessage } from "@/types/contact";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TableHeader, TableBody, TableHead, TableRow, TableCell } from "@/components/ui/table";
import { useContactAdminStore } from "@/stores/useContactAdminStore";
import AdminConfirmDialog from "@/components/admin/dialog/AdminConfirmDialog";
import { getErrorMessage } from "@/lib/errorHandler";
import { toast } from "sonner";
import { contactStatusLabel } from "./ContactFilterBar";

interface Props {
  onView: (contact: ContactMessage) => void;
}

const statusVariant = (status: string) => {
  switch (status) {
    case "NEW":
      return "default";
    case "REPLIED":
      return "secondary";
    case "ARCHIVED":
      return "outline";
    default:
      return "secondary";
  }
};

export const ContactTable = ({ onView }: Props) => {
  const { contactPage, loading, filters, setFilters, fetchContacts, deleteContact } =
    useContactAdminStore();
  const [pendingDelete, setPendingDelete] = useState<ContactMessage | null>(null);

  const items = contactPage?.content || [];
  const totalElements = contactPage?.totalElements || 0;
  const totalPages = Math.max(contactPage?.totalPages || 1, 1);
  const currentPage = filters.page ?? 0;
  const pageSize = filters.size ?? 10;

  const formatDate = (value?: string) => {
    if (!value) return "—";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    return d.toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" });
  };

  const handleDelete = async () => {
    if (!pendingDelete) return;
    try {
      await deleteContact(pendingDelete.id);
      toast.success("Đã xóa tin nhắn liên hệ");
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể xóa liên hệ"));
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
                <TableHead className="w-40">Người gửi</TableHead>
                <TableHead className="w-48">Email</TableHead>
                <TableHead>Chủ đề / Nội dung</TableHead>
                <TableHead className="w-28">Trạng thái</TableHead>
                <TableHead className="w-36">Thời gian</TableHead>
                <TableHead className="w-24 text-center">Hành động</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-12 text-center text-muted-foreground">
                    <Loader2 className="mx-auto mb-2 size-5 animate-spin text-primary" />
                    Đang tải liên hệ...
                  </TableCell>
                </TableRow>
              ) : items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-12 text-center text-muted-foreground">
                    <Mail className="mx-auto mb-2 size-5 text-muted-foreground" />
                    Chưa có tin nhắn liên hệ
                  </TableCell>
                </TableRow>
              ) : (
                items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium text-foreground">{item.name}</TableCell>
                    <TableCell className="truncate text-muted-foreground">{item.email}</TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="truncate font-medium text-foreground">{item.subject || "(Không có chủ đề)"}</span>
                        {item.rating != null && <span className="text-xs text-muted-foreground">{item.rating}/5 sao</span>}
                        <span className="max-w-md truncate text-[10px] text-muted-foreground">{item.message}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={statusVariant(item.status) as any} className="text-[10px]">
                        {contactStatusLabel(item.status)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatDate(item.create_at)}</TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <Button variant="ghost" size="icon-xs" type="button" onClick={() => onView(item)} title="Xem / xử lý">
                          <Eye className="size-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon-xs" type="button" onClick={() => setPendingDelete(item)} title="Xóa">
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
              aria-label="Số liên hệ mỗi trang"
              onChange={(e) => {
                const newSize = Number(e.target.value);
                setFilters({ size: newSize, page: 0 });
                fetchContacts(0);
              }}
              className="h-7 cursor-pointer border border-border bg-background px-2 text-xs font-semibold text-foreground outline-none focus:border-ring"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
            <span>
              trong tổng số <strong className="text-foreground">{totalElements}</strong> tin nhắn
            </span>
          </div>

          <div className="ml-auto flex items-center gap-1">
            <Button type="button" variant="outline" size="sm" disabled={currentPage <= 0 || loading} onClick={() => fetchContacts(currentPage - 1)}>
              <ChevronLeft className="size-4" />
              <span className="hidden sm:inline">Trước</span>
            </Button>
            <span className="px-1 text-xs font-semibold text-foreground">
              Trang {currentPage + 1} / {totalPages}
            </span>
            <Button type="button" variant="outline" size="sm" disabled={currentPage + 1 >= totalPages || loading} onClick={() => fetchContacts(currentPage + 1)}>
              <span className="hidden sm:inline">Sau</span>
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      </Card>

      <AdminConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title="Xóa tin nhắn liên hệ"
        description={`Xóa tin nhắn từ "${pendingDelete?.email ?? ""}"? (xóa mềm)`}
        confirmLabel="Xóa"
        destructive
        onConfirm={handleDelete}
      />
    </>
  );
};
