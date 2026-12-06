import { useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Loader2 } from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore";
import { toast } from "sonner";

/** Xử lý mã code Google OAuth2 trả về sau khi đăng nhập */
const XuLyOauth = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { loginWithGoogle } = useAuthStore();
  const daChay = useRef(false);

  useEffect(() => {
    if (daChay.current) return;
    daChay.current = true;

    const code = searchParams.get("code");
    const error = searchParams.get("error");

    if (error) {
      toast.error("Bạn đã hủy hoặc đăng nhập Google thất bại!");
      navigate("/signin", { replace: true });
      return;
    }
    if (!code) {
      toast.error("Không tìm thấy mã xác thực từ Google");
      navigate("/signin", { replace: true });
      return;
    }

    const xuLy = async () => {
      try {
        await loginWithGoogle(code);
        navigate("/", { replace: true });
      } catch {
        navigate("/signin", { replace: true });
      }
    };
    xuLy();
  }, [searchParams, loginWithGoogle, navigate]);

  return (
    <div className="min-h-screen w-full max-w-[390px] mx-auto flex flex-col items-center justify-center bg-background gap-3">
      <Loader2 className="size-8 animate-spin text-primary" />
      <p className="font-body text-body-sm text-on-surface-variant animate-pulse">
        Đang xác thực tài khoản Google với PFT Finance...
      </p>
    </div>
  );
};

export default XuLyOauth;
