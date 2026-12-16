import { useState } from "react";
import {
  Eye,
  Pencil,
  Lock,
  Unlock,
  KeyRound,
  ChevronLeft,
  ChevronRight,
  Loader2,
  ShieldCheck,
  ShieldAlert,
} from "lucide-react";
import type { User } from "@/types/User";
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
import { useAdminUserStore } from "@/stores/useAdminUserStore";
import AdminConfirmDialog from "@/components/admin/dialog/AdminConfirmDialog";
import { getErrorMessage } from "@/lib/errorHandler";
import { toast } from "sonner";

interface UserTableProps {
  onViewUser: (user: User) => void;
  onEditUser?: (user: User) => void;
}

type PendingAction =
  | { type: "lock" | "unlock" | "reset"; user: User }
  | null;

export const UserTable = ({ onViewUser, onEditUser }: UserTableProps) => {
  const {
    userPage,
    loading,
    filters,
    setFilters,
    fetchUsers,
    setUserStatus,
    resetUserPassword,
  } = useAdminUserStore();

  const [pendingAction, setPendingAction] = useState<PendingAction>(null);

  const formatDateTime = (dateStr?: string) => {
    if (!dateStr) return "-";
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return dateStr;
    return (
      d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) +
      " " +
      d.toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    );
  };

  const users = userPage?.content || [];
  const totalElements = userPage?.totalElements || 0;
  const totalPages = Math.max(userPage?.totalPages || 1, 1);
  const currentPage = filters.page ?? 0;
  const pageSize = filters.size ?? 10;

  const handleConfirmAction = async () => {
    if (!pendingAction) return;
    const { type, user } = pendingAction;
    try {
      if (type === "reset") {
        await resetUserPassword(user.id);
        toast.success(`Đã gửi OTP đặt lại mật khẩu tới ${user.email}`);
      } else {
        const active = type === "unlock";
        await setUserStatus(user.id, active);
        toast.success(active ? "Đã mở khóa tài khoản" : "Đã khóa tài khoản");
      }
    } catch (error) {
      toast.error(getErrorMessage(error, "Thao tác thất bại"));
      throw error;
    }
  };

  const confirmContent = (() => {
    if (!pendingAction) return { title: "", description: "", label: "", destructive: false };
    const { type, user } = pendingAction;
    if (type === "reset") {
      return {
        title: "Gửi OTP đặt lại mật khẩu",
        description: `Hệ thống sẽ gửi mã OTP tới ${user.email}. Người dùng nhập mã này ở trang Quên mật khẩu để đặt mật khẩu mới.`,
        label: "Gửi OTP",
        destructive: false,
      };
    }
    if (type === "lock") {
      return {
        title: "Khóa tài khoản",
        description: `Tài khoản ${user.email} sẽ không thể đăng nhập cho tới khi được mở khóa.`,
        label: "Khóa tài khoản",
        destructive: true,
      };
    }
    return {
      title: "Mở khóa tài khoản",
      description: `Cho phép ${user.email} đăng nhập trở lại hệ thống FinFlow.`,
      label: "Mở khóa",
      destructive: false,
    };
  })();

  return (
    <>
      <Card className="flex min-h-0 flex-1 flex-col gap-0 overflow-hidden py-0">
        {/* Vùng cuộn duy nhất: chỉ rows cuộn (Rule 2 AGENTS.md) */}
        <div className="min-h-0 flex-1 overflow-auto">
          <table className="w-full caption-bottom text-xs">
            <TableHeader className="sticky top-0 z-10 border-b border-border bg-card">
              <TableRow className="hover:bg-card">
                <TableHead className="w-12 text-center">STT</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Họ tên</TableHead>
                <TableHead>Số điện thoại</TableHead>
                <TableHead className="text-center">Vai trò</TableHead>
                <TableHead className="text-center">Email</TableHead>
                <TableHead className="text-center">Trạng thái</TableHead>
                <TableHead>Ngày tạo</TableHead>
                <TableHead className="w-40 text-center">Hành động</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={9} className="py-12 text-center text-muted-foreground">
                    <Loader2 className="mx-auto mb-2 size-5 animate-spin text-primary" />
                    <span>Đang tải danh sách người dùng...</span>
                  </TableCell>
                </TableRow>
              ) : users.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="py-12 text-center text-muted-foreground">
                    Không tìm thấy tài khoản nào
                  </TableCell>
                </TableRow>
              ) : (
                users.map((u, idx) => {
                  const roleNames = (u.roles || []).map((r) => r.name);
                  const isAccountActive = u.isActive !== false;
                  const isVerified = u.isEmailVerified === true;
                  return (
                    <TableRow key={u.id}>
                      <TableCell className="text-center font-medium text-muted-foreground">
                        {currentPage * pageSize + idx + 1}
                      </TableCell>
                      <TableCell className="max-w-56 truncate font-semibold text-foreground" title={u.email}>
                        {u.email}
                      </TableCell>
                      <TableCell className="font-medium">
                        {u.full_name || u.username}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {u.phone || "-"}
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex flex-wrap items-center justify-center gap-1">
                          {roleNames.length === 0 ? (
                            <Badge variant="secondary" className="text-[10px]">USER</Badge>
                          ) : (
                            roleNames.map((role) => (
                              <Badge
                                key={role}
                                variant={role === "ADMIN" ? "default" : "secondary"}
                                className="text-[10px]"
                              >
                                {role}
                              </Badge>
                            ))
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge
                          variant={isVerified ? "secondary" : "outline"}
                          className="gap-1 text-[10px]"
                        >
                          {isVerified ? (
                            <ShieldCheck className="size-3" />
                          ) : (
                            <ShieldAlert className="size-3" />
                          )}
                          {isVerified ? "Đã xác thực" : "Chưa xác thực"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge
                          variant={isAccountActive ? "secondary" : "destructive"}
                          className="text-[10px]"
                        >
                          {isAccountActive ? "Đang hoạt động" : "Đã khóa"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatDateTime(u.create_at)}
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            type="button"
                            onClick={() => onViewUser(u)}
                            title="Xem chi tiết"
                          >
                            <Eye className="size-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            type="button"
                            onClick={() => onEditUser?.(u)}
                            title="Chỉnh sửa"
                          >
                            <Pencil className="size-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            type="button"
                            onClick={() => setPendingAction({ type: "reset", user: u })}
                            title="Gửi OTP đặt lại mật khẩu"
                          >
                            <KeyRound className="size-3.5" />
                          </Button>
                          <Button
                            variant={isAccountActive ? "destructive" : "secondary"}
                            size="icon-xs"
                            type="button"
                            onClick={() =>
                              setPendingAction({
                                type: isAccountActive ? "lock" : "unlock",
                                user: u,
                              })
                            }
                            title={isAccountActive ? "Khóa tài khoản" : "Mở khóa tài khoản"}
                          >
                            {isAccountActive ? (
                              <Lock className="size-3.5" />
                            ) : (
                              <Unlock className="size-3.5" />
                            )}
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

        {/* Footer phân trang ghim cố định */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-border bg-card px-3 py-2 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <span>Hiển thị</span>
            <select
              value={pageSize}
              aria-label="Số tài khoản mỗi trang"
              onChange={(e) => {
                const newSize = Number(e.target.value);
                setFilters({ size: newSize, page: 0 });
                fetchUsers(0);
              }}
              className="h-7 cursor-pointer border border-border bg-background px-2 text-xs font-semibold text-foreground outline-none focus:border-ring"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
            <span>
              trong tổng số <strong className="text-foreground">{totalElements}</strong> tài khoản
            </span>
          </div>

          <div className="ml-auto flex items-center gap-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={currentPage <= 0 || loading}
              onClick={() => fetchUsers(currentPage - 1)}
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
              onClick={() => fetchUsers(currentPage + 1)}
              aria-label="Trang sau"
            >
              <span className="hidden sm:inline">Sau</span>
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      </Card>

      <AdminConfirmDialog
        open={pendingAction !== null}
        onOpenChange={(open) => !open && setPendingAction(null)}
        title={confirmContent.title}
        description={confirmContent.description}
        confirmLabel={confirmContent.label}
        destructive={confirmContent.destructive}
        onConfirm={handleConfirmAction}
      />
    </>
  );
};