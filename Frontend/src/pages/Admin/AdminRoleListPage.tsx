import { useEffect, useMemo, useState } from "react";
import {
  Loader2,
  Plus,
  Pencil,
  Trash2,
  Settings2,
  KeyRound,
} from "lucide-react";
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
import { useRbacStore } from "@/stores/useRbacStore";
import RoleFormDialog from "@/components/admin/rbac/RoleFormDialog";
import PermissionManagerDialog from "@/components/admin/rbac/PermissionManagerDialog";
import AdminConfirmDialog from "@/components/admin/dialog/AdminConfirmDialog";
import { getErrorMessage } from "@/lib/errorHandler";
import { toast } from "sonner";
import { SYSTEM_ROLES, type RoleDetail } from "@/types/rbac";

const AdminRoleListPage = () => {
  const { roles, permissions, loading, fetchAll, deleteRole } = useRbacStore();
  const [roleDialogOpen, setRoleDialogOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<RoleDetail | null>(null);
  const [permissionOpen, setPermissionOpen] = useState(false);
  const [deletingRole, setDeletingRole] = useState<RoleDetail | null>(null);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const totalAssignments = useMemo(
    () => roles.reduce((sum, role) => sum + role.userCount, 0),
    [roles],
  );

  const openCreate = () => {
    setEditingRole(null);
    setRoleDialogOpen(true);
  };

  const openEdit = (role: RoleDetail) => {
    setEditingRole(role);
    setRoleDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!deletingRole) return;
    try {
      await deleteRole(deletingRole.name);
      toast.success(`Đã xóa vai trò ${deletingRole.name}`);
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể xóa vai trò"));
      throw error;
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      {/* 1. Header (ghim) */}
      <div className="flex shrink-0 flex-wrap items-start justify-between gap-2">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-foreground">
            Vai trò &amp; Quyền
          </h1>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {roles.length} vai trò • {permissions.length} quyền •{" "}
            {totalAssignments} lượt gán
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPermissionOpen(true)}
          >
            <KeyRound className="size-3.5" />
            Danh mục quyền
          </Button>
          <Button size="sm" onClick={openCreate}>
            <Plus className="size-3.5" />
            Thêm vai trò
          </Button>
        </div>
      </div>

      {/* 2. Bảng vai trò (chỉ rows cuộn) */}
      <Card className="flex min-h-0 flex-1 flex-col gap-0 overflow-hidden py-0">
        <div className="min-h-0 flex-1 overflow-auto">
          <table className="w-full caption-bottom text-xs">
            <TableHeader className="sticky top-0 z-10 border-b border-border bg-card">
              <TableRow className="hover:bg-card">
                <TableHead className="w-40">Vai trò</TableHead>
                <TableHead>Mô tả</TableHead>
                <TableHead className="w-28 text-center">Người dùng</TableHead>
                <TableHead>Quyền</TableHead>
                <TableHead className="w-36">Cập nhật</TableHead>
                <TableHead className="w-28 text-center">Hành động</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="py-12 text-center text-muted-foreground"
                  >
                    <Loader2 className="mx-auto mb-2 size-5 animate-spin text-primary" />
                    Đang tải vai trò...
                  </TableCell>
                </TableRow>
              ) : roles.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="py-12 text-center text-muted-foreground"
                  >
                    Chưa có vai trò nào
                  </TableCell>
                </TableRow>
              ) : (
                roles.map((role) => {
                  const isSystem = (SYSTEM_ROLES as readonly string[]).includes(
                    role.name,
                  );
                  return (
                    <TableRow key={role.name}>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <Badge
                            variant={
                              role.name === "ADMIN" ? "default" : "secondary"
                            }
                            className="text-[10px] font-bold"
                          >
                            {role.name}
                          </Badge>
                          {isSystem && (
                            <span className="text-[10px] text-muted-foreground">
                              hệ thống
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="max-w-64 truncate text-muted-foreground">
                        {role.description || "—"}
                      </TableCell>
                      <TableCell className="text-center font-semibold text-foreground">
                        {role.userCount}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {role.permissions.length === 0 ? (
                            <span className="text-[11px] text-muted-foreground">
                              Chưa gán
                            </span>
                          ) : (
                            <>
                              {role.permissions
                                .slice(0, 4)
                                .map((permission) => (
                                  <Badge
                                    key={permission.name}
                                    variant="outline"
                                    className="font-mono text-[10px]"
                                  >
                                    {permission.name}
                                  </Badge>
                                ))}
                              {role.permissions.length > 4 && (
                                <Badge
                                  variant="secondary"
                                  className="text-[10px]"
                                >
                                  +{role.permissions.length - 4}
                                </Badge>
                              )}
                            </>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {role.update_at
                          ? new Date(role.update_at).toLocaleDateString("vi-VN")
                          : "—"}
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            type="button"
                            onClick={() => openEdit(role)}
                            title="Phân quyền"
                          >
                            <Pencil className="size-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            type="button"
                            disabled={isSystem}
                            onClick={() => setDeletingRole(role)}
                            title={
                              isSystem
                                ? "Không thể xóa vai trò hệ thống"
                                : "Xóa vai trò"
                            }
                          >
                            <Trash2 className="size-3.5 text-destructive" />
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

        {/* 3. Footer ghim */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border bg-card px-3 py-2 text-xs text-muted-foreground">
          <span>
            Tổng <strong className="text-foreground">{roles.length}</strong> vai
            trò
          </span>
          <span className="flex items-center gap-1">
            <Settings2 className="size-3.5" />
            Quyền áp dụng từ lần đăng nhập kế tiếp
          </span>
        </div>
      </Card>

      <RoleFormDialog
        open={roleDialogOpen}
        onOpenChange={setRoleDialogOpen}
        role={editingRole}
        permissions={permissions}
      />
      <PermissionManagerDialog
        open={permissionOpen}
        onOpenChange={setPermissionOpen}
      />
      <AdminConfirmDialog
        open={deletingRole !== null}
        onOpenChange={(open) => !open && setDeletingRole(null)}
        title="Xóa vai trò"
        description={`Vai trò ${deletingRole?.name ?? ""} sẽ bị xóa vĩnh viễn. Chỉ xóa được khi chưa có người dùng nào thuộc vai trò này.`}
        confirmLabel="Xóa vai trò"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
};

export default AdminRoleListPage;
