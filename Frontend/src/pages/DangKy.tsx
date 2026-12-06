import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore";
import { toast } from "sonner";
import { lopNhap, Truong } from "@/components/chung/TruongNhap";

const DangKy = () => {
  const navigate = useNavigate();
  const { signUp, loading } = useAuthStore();
  const [hoTen, setHoTen] = useState("");
  const [email, setEmail] = useState("");
  const [matKhau, setMatKhau] = useState("");

  const dangKy = async (e: FormEvent) => {
    e.preventDefault();
    if (matKhau.length < 8) {
      toast.error("Mật khẩu phải có ít nhất 8 ký tự");
      return;
    }
    try {
      // Backend yêu cầu username — tạm lấy phần trước @ của email
      const tenDangNhap = email.trim().split("@")[0];
      await signUp(tenDangNhap, matKhau, email.trim(), "", hoTen.trim());
      navigate("/xac-thuc-otp", { state: { email: email.trim() } });
    } catch {
      // Lỗi đã được toast trong store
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
    <div className="min-h-screen w-full max-w-[390px] mx-auto bg-background flex flex-col justify-between px-lg pt-xl pb-2xl">
      <header className="flex flex-col gap-md">
        <button
          type="button"
          aria-label="Quay lại đăng nhập"
          onClick={() => navigate("/signin")}
          className="inline-flex items-center justify-center w-touch-min h-touch-min rounded-full bg-surface text-on-surface shadow-[0_2px_10px_rgba(29,26,35,0.06)] transition-transform duration-press ease-press active:scale-[0.97] self-start"
        >
          <ArrowLeft className="size-5" />
        </button>

        <div className="flex flex-col gap-xs">
          <h1 className="font-display text-display-sm text-on-surface">Tạo tài khoản mới</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Bắt đầu quản lý chi tiêu thông minh chỉ trong 30 giây.
          </p>
        </div>
      </header>

      <main className="my-lg">
        <form onSubmit={dangKy} className="bg-surface rounded-card p-xl shadow-[0_4px_20px_rgba(29,26,35,0.05)] flex flex-col gap-md">
          <Truong nhan="Họ và tên" batBuoc>
            <input
              type="text"
              value={hoTen}
              onChange={(e) => setHoTen(e.target.value)}
              placeholder="Nguyễn Văn Nam"
              className={lopNhap}
              required
            />
          </Truong>

          <Truong nhan="Email" batBuoc>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nam.nguyen@pft.vn"
              className={lopNhap}
              required
            />
          </Truong>

          <Truong nhan="Mật khẩu mới" batBuoc>
            <input
              type="password"
              value={matKhau}
              onChange={(e) => setMatKhau(e.target.value)}
              placeholder="Tối thiểu 8 ký tự"
              className={lopNhap}
              required
            />
          </Truong>

          <button type="submit" disabled={loading} className="the-nut-chinh disabled:opacity-60">
            {loading ? <Loader2 className="size-4 animate-spin" /> : <ArrowRight className="size-4" />}
            <span>{loading ? "Đang tạo..." : "Tạo tài khoản →"}</span>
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
              className="h-touch-min rounded-full bg-background text-on-surface font-label text-label-md active:scale-[0.97]"
            >
              Google
            </button>
            <button
              type="button"
              onClick={() => toast.info("Đăng ký Facebook chưa được hỗ trợ")}
              className="h-touch-min rounded-full bg-background text-on-surface font-label text-label-md active:scale-[0.97]"
            >
              Facebook
            </button>
          </div>
        </form>
      </main>

      <footer className="flex justify-center">
        <Link to="/signin" className="min-h-touch-min inline-flex items-center font-body text-body-md text-on-surface-variant">
          Đã có tài khoản?{" "}
          <span className="ml-xs font-label text-label-lg text-primary">Đăng nhập</span>
        </Link>
      </footer>
    </div>
  );
};

export default DangKy;
