import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { Eye, EyeOff, Loader2, LockKeyhole, ShieldCheck } from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore";
import { toast } from "sonner";
import { lopNhap, Truong } from "@/components/chung/TruongNhap";

const DangNhap = () => {
  const navigate = useNavigate();
  const { signIn, loading } = useAuthStore();
  const [taiKhoan, setTaiKhoan] = useState("");
  const [matKhau, setMatKhau] = useState("");
  const [nhoToi, setNhoToi] = useState(true);
  const [hienMatKhau, setHienMatKhau] = useState(false);

  const dangNhap = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await signIn(taiKhoan.trim(), matKhau);
      navigate("/");
    } catch (error: any) {
      const maLoi = error?.response?.data?.code;
      if (maLoi === 1034) {
        const email = error?.response?.data?.result || (taiKhoan.includes("@") ? taiKhoan : "");
        navigate("/xac-thuc-otp", { state: { email } });
      }
    }
  };

  const dangNhapGoogle = () => {
    const clientId = "439501246780-4ivum8o87k04h63qciepbec81p12ljn8.apps.googleusercontent.com";
    const redirectUri = "http://localhost:5173/oauth2/callback";
    const rootUrl = "https://accounts.google.com/o/oauth2/v2/auth";
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "openid email profile",
      access_type: "offline",
      prompt: "consent",
    });
    window.location.href = `${rootUrl}?${params.toString()}`;
  };

  return (
    <div className="min-h-screen w-full max-w-[390px] mx-auto bg-background flex flex-col justify-between px-lg pt-2xl pb-2xl">
      <header className="flex flex-col gap-md">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-sm">
            <div className="w-10 h-10 rounded-DEFAULT bg-gradient-to-br from-primary to-primary-container text-on-primary shadow-[0_6px_16px_rgba(66,0,147,0.22)] flex items-center justify-center font-display text-title-md">
              <span>P</span>
            </div>
            <span className="font-headline text-title-md text-on-surface">PFT FINANCE</span>
          </div>
          <span className="px-md py-xs rounded-full bg-success-container text-on-success-container font-label text-label-sm inline-flex items-center gap-xs">
            <ShieldCheck className="size-3.5" />
            Bảo mật
          </span>
        </div>

        <div className="flex flex-col gap-xs pt-sm">
          <h1 className="font-display text-display-sm text-on-surface">Chào mừng trở lại</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Đăng nhập để theo dõi dòng tiền và mục tiêu tiết kiệm.
          </p>
        </div>
      </header>

      <main className="my-lg">
        <form onSubmit={dangNhap} className="bg-surface rounded-card p-xl shadow-[0_4px_20px_rgba(29,26,35,0.05)] flex flex-col gap-md">
          <Truong nhan="Email hoặc Tên đăng nhập" batBuoc>
            <input
              type="text"
              value={taiKhoan}
              onChange={(e) => setTaiKhoan(e.target.value)}
              placeholder="nam.nguyen@pft.vn"
              className={lopNhap}
              required
            />
          </Truong>

          <Truong nhan="Mật khẩu" batBuoc>
            <div className="relative flex items-center">
              <input
                type={hienMatKhau ? "text" : "password"}
                value={matKhau}
                onChange={(e) => setMatKhau(e.target.value)}
                placeholder="••••••••••••"
                className={`${lopNhap} pr-12`}
                required
              />
              <button
                type="button"
                aria-label="Hiện hoặc ẩn mật khẩu"
                onClick={() => setHienMatKhau(!hienMatKhau)}
                className="absolute right-2 w-9 h-9 rounded-full inline-flex items-center justify-center text-on-surface-variant"
              >
                {hienMatKhau ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
              </button>
            </div>
          </Truong>

          <div className="flex items-center justify-between gap-sm">
            <label className="inline-flex items-center gap-sm font-body text-body-sm text-on-surface cursor-pointer min-h-touch-min">
              <input
                type="checkbox"
                checked={nhoToi}
                onChange={(e) => setNhoToi(e.target.checked)}
                className="w-4 h-4 rounded accent-primary"
              />
              <span>Ghi nhớ tôi</span>
            </label>
            <button
              type="button"
              onClick={() => toast.info("Vui lòng liên hệ hỗ trợ để đặt lại mật khẩu")}
              className="font-label text-label-md text-primary"
            >
              Quên mật khẩu?
            </button>
          </div>

          <button type="submit" disabled={loading} className="the-nut-chinh disabled:opacity-60">
            {loading ? <Loader2 className="size-4 animate-spin" /> : <LockKeyhole className="size-4" />}
            <span>{loading ? "Đang đăng nhập..." : "Đăng nhập ngay"}</span>
          </button>

          <div className="flex items-center gap-md py-xs">
            <div className="flex-1 h-px bg-outline-variant" />
            <span className="font-label text-label-sm text-on-surface-variant">HOẶC</span>
            <div className="flex-1 h-px bg-outline-variant" />
          </div>

          <div className="grid grid-cols-2 gap-sm">
            <button
              type="button"
              onClick={dangNhapGoogle}
              className="h-touch-min rounded-full bg-background text-on-surface font-label text-label-md active:scale-[0.97] inline-flex items-center justify-center gap-xs"
            >
              <svg className="size-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              Google
            </button>
            <button
              type="button"
              onClick={() => toast.info("Đăng nhập Facebook chưa được hỗ trợ")}
              className="h-touch-min rounded-full bg-background text-on-surface font-label text-label-md active:scale-[0.97]"
            >
              Facebook
            </button>
          </div>
        </form>
      </main>

      <footer className="flex justify-center">
        <Link to="/signup" className="min-h-touch-min inline-flex items-center font-body text-body-md text-on-surface-variant">
          Chưa có tài khoản?{" "}
          <span className="ml-xs font-label text-label-lg text-primary">Đăng ký</span>
        </Link>
      </footer>
    </div>
  );
};

export default DangNhap;
