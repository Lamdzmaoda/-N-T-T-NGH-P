import { Navigate, Outlet, useNavigate } from "react-router";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/stores/useAuthStore";

const hasAdminRole = (roles?: { name: string }[]) =>
  roles?.some(
    (role) => role.name === "ADMIN" || role.name === "ROLE_ADMIN",
  ) ?? false;

const AdminRoute = () => {
  const navigate = useNavigate();
  const { token, user, loading } = useAuthStore();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center text-sm text-muted-foreground">
        Đang kiểm tra quyền truy cập...
      </div>
    );
  }

  if (!token) {
    return <Navigate to="/signin" replace />;
  }

  if (!hasAdminRole(user?.roles)) {
    return (
      <div className="app-page-surface flex min-h-screen flex-col items-center justify-center gap-3 bg-background p-6 text-center">
        <ShieldAlert className="size-14 text-destructive" />
        <h1 className="text-2xl font-bold text-foreground">
          Quyền truy cập bị từ chối
        </h1>
        <p className="max-w-md text-sm text-muted-foreground">
          Trang quản trị chỉ dành cho tài khoản có quyền Quản trị viên.
        </p>
        <Button onClick={() => navigate("/")} className="mt-2">
          Về trang chủ
        </Button>
      </div>
    );
  }

  return <Outlet />;
};

export default AdminRoute;
