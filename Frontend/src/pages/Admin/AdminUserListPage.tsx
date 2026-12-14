import { useEffect, useState } from "react";
import { useAdminUserStore } from "@/stores/useAdminUserStore";
import type { User } from "@/types/User";
import { UserFilterBar } from "@/components/admin/sidebar/UserFilterBar";
import { UserTable } from "@/components/admin/content/UserTable";
import UserDetailDialog from "@/components/admin/dialog/UserDetailDialog";
import UserCreateDialog from "@/components/admin/dialog/UserCreateDialog";
import UserEditDialog from "@/components/admin/dialog/UserEditDialog";

const AdminUserListPage = () => {
  const { fetchUsers } = useAdminUserStore();
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [isViewOpen, setIsViewOpen] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);

  useEffect(() => {
    fetchUsers(0);
  }, [fetchUsers]);

  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      {/* 1. Tiêu đề trang (ghim) */}
      <div className="shrink-0">
        <h1 className="text-2xl font-black tracking-tight text-foreground">
          Quản lý Tài Khoản
        </h1>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Khóa/mở khóa, phân quyền, xác thực email và đặt lại mật khẩu cho toàn bộ người dùng.
        </p>
      </div>

      {/* 2. Bộ lọc (ghim) */}
      <div className="shrink-0">
        <UserFilterBar onOpenAdd={() => setIsAddOpen(true)} />
      </div>

      {/* 3. Bảng dữ liệu (chỉ rows cuộn) */}
      <UserTable
        onViewUser={(user) => {
          setSelectedUser(user);
          setIsViewOpen(true);
        }}
        onEditUser={(user) => {
          setEditingUser(user);
          setIsEditOpen(true);
        }}
      />

      <UserDetailDialog
        user={selectedUser}
        open={isViewOpen}
        onOpenChange={setIsViewOpen}
      />
      <UserCreateDialog
        open={isAddOpen}
        onOpenChange={setIsAddOpen}
        onSuccess={() => fetchUsers(0)}
      />
      <UserEditDialog
        user={editingUser}
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        onSuccess={() => fetchUsers()}
      />
    </div>
  );
};

export default AdminUserListPage;