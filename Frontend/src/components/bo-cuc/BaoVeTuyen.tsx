import { useEffect, useRef, useState } from "react";
import { Navigate, Outlet } from "react-router";
import { Loader2 } from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore";
import { useWebSocket } from "@/hooks/useWebSocket";

/** Bao bọc các tuyến cần đăng nhập: khôi phục phiên + mở WebSocket */
const BaoVeTuyen = () => {
  const { token, loading, refresh } = useAuthStore();
  const [dangKhoiTao, setDangKhoiTao] = useState(true);
  const daChay = useRef(false);

  useWebSocket();

  useEffect(() => {
    if (daChay.current) return;
    daChay.current = true;
    const khoiTao = async () => {
      try {
        await refresh();
      } catch (error) {
        console.error("Phiên đăng nhập hết hạn:", error);
      } finally {
        setDangKhoiTao(false);
      }
    };
    khoiTao();
  }, [refresh]);

  if (dangKhoiTao || loading) {
    return (
      <div className="min-h-screen w-full max-w-[390px] mx-auto flex flex-col items-center justify-center gap-3 bg-background">
        <Loader2 className="size-8 animate-spin text-primary" />
        <p className="font-body text-body-sm text-on-surface-variant">Đang tải...</p>
      </div>
    );
  }

  if (!token) {
    return <Navigate to="/signin" replace />;
  }

  return <Outlet />;
};

export default BaoVeTuyen;
