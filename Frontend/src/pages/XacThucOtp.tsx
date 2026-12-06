import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from "react";
import { useLocation, useNavigate } from "react-router";
import { BadgeCheck, Loader2, X } from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore";
import { lopNhap, Truong } from "@/components/chung/TruongNhap";

const XacThucOtp = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { verifyOtp, resendOtp, loading } = useAuthStore();

  const emailTruyenVao = (location.state as { email?: string } | null)?.email || "";
  const [email, setEmail] = useState(emailTruyenVao);
  const [cacChuSo, setCacChuSo] = useState<string[]>(Array(6).fill(""));
  const [loi, setLoi] = useState("");
  const [giay, setGiay] = useState(45);
  const cacO = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    cacO.current[0]?.focus();
  }, []);

  useEffect(() => {
    const dem = setInterval(() => {
      setGiay((g) => (g > 0 ? g - 1 : 0));
    }, 1000);
    return () => clearInterval(dem);
  }, []);

  const nhapSo = (chiSo: number, giaTri: string) => {
    const so = giaTri.replace(/\D/g, "").slice(-1);
    const moi = [...cacChuSo];
    moi[chiSo] = so;
    setCacChuSo(moi);
    setLoi("");
    if (so && chiSo < 5) cacO.current[chiSo + 1]?.focus();
  };

  const nhanPhim = (chiSo: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !cacChuSo[chiSo] && chiSo > 0) {
      cacO.current[chiSo - 1]?.focus();
    }
  };

  const danVao = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const dan = (e.clipboardData?.getData("text") || "").replace(/\D/g, "").slice(0, 6);
    if (!dan) return;
    const moi = Array(6).fill("");
    dan.split("").forEach((kyTu, i) => (moi[i] = kyTu));
    setCacChuSo(moi);
    cacO.current[Math.min(dan.length, 5)]?.focus();
    setLoi("");
  };

  const guiLai = async () => {
    if (giay > 0) return;
    setCacChuSo(Array(6).fill(""));
    cacO.current[0]?.focus();
    setGiay(45);
    if (email) await resendOtp(email);
  };

  const xacNhan = async (e: FormEvent) => {
    e.preventDefault();
    const ma = cacChuSo.join("");
    if (ma.length < 6) {
      setLoi("Vui lòng nhập đủ 6 chữ số OTP.");
      cacO.current[cacChuSo.findIndex((s) => !s) >= 0 ? cacChuSo.findIndex((s) => !s) : 0]?.focus();
      return;
    }
    if (!email) {
      setLoi("Vui lòng nhập email đã đăng ký.");
      return;
    }
    try {
      await verifyOtp(email, ma);
      navigate("/");
    } catch {
      // Lỗi đã được toast trong store
    }
  };

  return (
    <div className="min-h-screen w-full max-w-[390px] mx-auto bg-background flex items-center justify-center px-lg py-xl">
      <main className="w-full max-w-[304px]">
        <section className="bg-surface rounded-card p-lg shadow-[0_8px_28px_rgba(29,26,35,0.08)] flex flex-col gap-md">
          <div className="flex items-center justify-between gap-sm">
            <div className="flex items-center gap-sm">
              <span className="w-8 h-8 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
                <BadgeCheck className="size-[18px]" />
              </span>
              <h1 className="font-headline text-title-md text-on-surface">Xác thực OTP</h1>
            </div>
            <button
              type="button"
              aria-label="Quay lại đăng ký"
              onClick={() => navigate("/signup")}
              className="inline-flex items-center justify-center w-8 h-8 rounded-full text-on-surface-variant transition-transform duration-press ease-press active:scale-[0.96]"
            >
              <X className="size-[18px]" />
            </button>
          </div>

          <p className="font-body text-body-sm text-on-surface-variant text-pretty">
            Nhập 6 số gửi đến{" "}
            <span className="font-label text-label-md text-on-surface">
              {emailTruyenVao || "email của bạn"}
            </span>
          </p>

          <form onSubmit={xacNhan} className="flex flex-col gap-md">
            {!emailTruyenVao && (
              <Truong nhan="Email đăng ký" batBuoc>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nam.nguyen@pft.vn"
                  className={lopNhap}
                />
              </Truong>
            )}

            <div className="grid grid-cols-6 gap-xs" role="group" aria-label="6 chữ số OTP">
              {cacChuSo.map((chuSo, chiSo) => (
                <input
                  key={chiSo}
                  ref={(el) => {
                    cacO.current[chiSo] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={1}
                  autoComplete="one-time-code"
                  placeholder="•"
                  aria-label={`Chữ số OTP thứ ${chiSo + 1}`}
                  value={chuSo}
                  onChange={(e) => nhapSo(chiSo, e.target.value)}
                  onKeyDown={(e) => nhanPhim(chiSo, e)}
                  onPaste={danVao}
                  className="w-full h-touch-min px-0 text-center bg-background border-0 rounded-sm font-headline text-title-md text-on-surface tabular-nums placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary"
                />
              ))}
            </div>
            {loi && <p className="font-body text-body-sm text-error">{loi}</p>}

            <div className="flex items-center justify-between gap-sm">
              <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                {giay > 0 ? `00:${String(giay).padStart(2, "0")}` : "Hết hạn"}
              </span>
              <button
                type="button"
                onClick={guiLai}
                disabled={giay > 0}
                className={`min-h-touch-min inline-flex items-center font-label text-label-md ${
                  giay > 0 ? "text-on-surface-variant disabled:cursor-not-allowed" : "text-primary"
                }`}
              >
                Gửi lại mã
              </button>
            </div>

            <button type="submit" disabled={loading} className="the-nut-chinh disabled:opacity-60">
              {loading && <Loader2 className="size-4 animate-spin" />}
              <span>{loading ? "Đang xác nhận..." : "Xác nhận"}</span>
            </button>
          </form>
        </section>
      </main>
    </div>
  );
};

export default XacThucOtp;
