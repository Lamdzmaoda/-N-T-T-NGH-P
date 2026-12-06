import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { Eye, EyeOff, Loader2, LogOut } from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/stores/useAuthStore";
import { authService } from "@/services/authService";
import KhungUngDung from "@/components/bo-cuc/KhungUngDung";
import ThanhTabDuoi from "@/components/bo-cuc/ThanhTabDuoi";
import ThanhTieuDe from "@/components/bo-cuc/ThanhTieuDe";
import HopThoai from "@/components/chung/HopThoai";
import { Truong, lopNhap } from "@/components/chung/TruongNhap";
import { chuCaiDau } from "@/lib/tienIch";

const ThongTinCaNhan = () => {
  const { user, updateProfile, uploadAvatar, signOut, loading } = useAuthStore();
  const navigate = useNavigate();

  const [hoTen, setHoTen] = useState("");
  const [dienThoai, setDienThoai] = useState("");
  const [tienTe, setTienTe] = useState("VND");
  const [xacThuc2Buoc, setXacThuc2Buoc] = useState(true);
  const [moDoiMatKhau, setMoDoiMatKhau] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setHoTen(user?.full_name ?? "");
    setDienThoai(user?.phone ?? "");
  }, [user]);

  const laAdmin = user?.roles?.some((r) => r.name === "ADMIN");

  const luu = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateProfile({ full_name: hoTen.trim(), phone: dienThoai.trim() });
    } catch {
      // đã toast trong store
    }
  };

  const taiAnhDaiDien = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const tep = e.target.files?.[0];
    if (!tep) return;
    try {
      await uploadAvatar(tep);
    } catch {
      // đã toast trong store
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const dangXuat = async () => {
    await signOut();
    navigate("/signin", { replace: true });
  };

  return (
    <KhungUngDung>
      <ThanhTieuDe tieuDe="Thông tin cá nhân" quayLai />

      <main className="px-lg flex flex-col gap-xl">
        {/* Thẻ định danh */}
        <section className="bg-surface rounded-card p-lg shadow-[0_4px_20px_rgba(29,26,35,0.05)] flex items-center justify-between gap-md">
          <div className="flex items-center gap-md min-w-0">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="w-12 h-12 rounded-full bg-primary text-on-primary flex items-center justify-center font-headline text-headline-md shrink-0 overflow-hidden"
              aria-label="Đổi ảnh đại diện"
            >
              {user?.avatarUrl ? (
                <img src={user.avatarUrl} alt="Ảnh đại diện" className="w-full h-full object-cover" />
              ) : (
                <span>{chuCaiDau(user?.full_name)}</span>
              )}
            </button>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={taiAnhDaiDien} />
            <div className="min-w-0">
              <p className="font-headline text-title-md text-on-surface truncate">{user?.full_name || user?.username || "Người dùng"}</p>
              <p className="font-body text-body-sm text-on-surface-variant truncate">{user?.email}</p>
            </div>
          </div>
          {laAdmin && <span className="px-md py-xs rounded-full bg-secondary-container text-on-secondary-container font-label text-label-sm shrink-0">ADMIN</span>}
        </section>

        {/* Form chỉnh sửa */}
        <form onSubmit={luu} className="bg-surface rounded-card p-xl shadow-[0_4px_20px_rgba(29,26,35,0.05)] flex flex-col gap-md">
          <Truong nhan="Tên người dùng">
            <input value={hoTen} onChange={(e) => setHoTen(e.target.value)} className={lopNhap} />
          </Truong>

          <Truong nhan="Tên đăng nhập">
            <input value={user?.username ?? ""} disabled className={`${lopNhap} opacity-60`} />
          </Truong>

          <Truong nhan="Gmail">
            <input value={user?.email ?? ""} disabled className={`${lopNhap} opacity-60`} />
          </Truong>

          <Truong nhan="Mật khẩu">
            <button
              type="button"
              onClick={() => setMoDoiMatKhau(true)}
              className="w-full h-touch-min px-lg bg-background border-0 rounded-DEFAULT font-label text-label-md text-primary text-left focus:outline-none focus:ring-2 focus:ring-primary"
            >
              Đổi mật khẩu...
            </button>
          </Truong>

          <div className="grid grid-cols-2 gap-md">
            <Truong nhan="Điện thoại">
              <input value={dienThoai} onChange={(e) => setDienThoai(e.target.value)} className={`${lopNhap} tabular-nums`} placeholder="0912 345 678" />
            </Truong>
            <Truong nhan="Tiền tệ">
              <select
                value={tienTe}
                onChange={(e) => {
                  setTienTe(e.target.value);
                  toast.info("Đơn vị tiền tệ chỉ áp dụng cho giao diện demo");
                }}
                className={lopNhap}
              >
                <option value="VND">VND (₫)</option>
                <option value="USD">USD ($)</option>
              </select>
            </Truong>
          </div>

          <label className="flex items-center justify-between py-xs cursor-pointer min-h-touch-min">
            <span className="font-label text-label-md text-on-surface">Xác thực 2 bước (2FA)</span>
            <input
              type="checkbox"
              checked={xacThuc2Buoc}
              onChange={(e) => {
                setXacThuc2Buoc(e.target.checked);
                toast.info("Tính năng 2FA đang được phát triển");
              }}
              className="w-4 h-4 rounded text-primary focus:ring-primary"
            />
          </label>

          <div className="grid grid-cols-2 gap-sm pt-xs">
            <button type="submit" disabled={loading} className="h-touch-min rounded-full bg-primary text-on-primary font-label text-label-md inline-flex items-center justify-center gap-xs shadow-[0_6px_18px_rgba(66,0,147,0.22)]">
              {loading && <Loader2 className="size-4 animate-spin" />}
              <span>Lưu thay đổi</span>
            </button>
            <button
              type="button"
              onClick={dangXuat}
              className="h-touch-min rounded-full bg-error-container text-on-error-container font-label text-label-md inline-flex items-center justify-center gap-xs"
            >
              <LogOut className="size-4" />
              <span>Đăng xuất</span>
            </button>
          </div>
        </form>
      </main>

      <HopDoiMatKhau mo={moDoiMatKhau} dong={() => setMoDoiMatKhau(false)} />
      <ThanhTabDuoi />
    </KhungUngDung>
  );
};

const HopDoiMatKhau = ({ mo, dong }: { mo: boolean; dong: () => void }) => {
  const [matKhauCu, setMatKhauCu] = useState("");
  const [matKhauMoi, setMatKhauMoi] = useState("");
  const [xacNhan, setXacNhan] = useState("");
  const [hienMk, setHienMk] = useState(false);
  const [dangLuu, setDangLuu] = useState(false);

  const gui = async (e: React.FormEvent) => {
    e.preventDefault();
    if (matKhauMoi.length < 8) {
      toast.error("Mật khẩu mới phải có ít nhất 8 ký tự");
      return;
    }
    if (matKhauMoi !== xacNhan) {
      toast.error("Mật khẩu xác nhận không khớp");
      return;
    }
    try {
      setDangLuu(true);
      await authService.changePassword({ oldPassword: matKhauCu, newPassword: matKhauMoi, confirmPassword: xacNhan });
      toast.success("Đổi mật khẩu thành công");
      setMatKhauCu("");
      setMatKhauMoi("");
      setXacNhan("");
      dong();
    } catch {
      toast.error("Không thể đổi mật khẩu, kiểm tra lại mật khẩu cũ");
    } finally {
      setDangLuu(false);
    }
  };

  return (
    <HopThoai mo={mo} dong={dong} tieuDe="Đổi mật khẩu">
      <form onSubmit={gui} className="flex flex-col gap-md">
        <Truong nhan="Mật khẩu cũ" batBuoc>
          <input type="password" className={lopNhap} value={matKhauCu} onChange={(e) => setMatKhauCu(e.target.value)} />
        </Truong>
        <Truong nhan="Mật khẩu mới" batBuoc>
          <div className="relative">
            <input
              type={hienMk ? "text" : "password"}
              className={`${lopNhap} pr-12`}
              value={matKhauMoi}
              onChange={(e) => setMatKhauMoi(e.target.value)}
            />
            <button type="button" aria-label="Hiện hoặc ẩn mật khẩu" onClick={() => setHienMk(!hienMk)} className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full inline-flex items-center justify-center text-on-surface-variant">
              {hienMk ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
            </button>
          </div>
        </Truong>
        <Truong nhan="Xác nhận mật khẩu mới" batBuoc>
          <input type="password" className={lopNhap} value={xacNhan} onChange={(e) => setXacNhan(e.target.value)} />
        </Truong>
        <button type="submit" disabled={dangLuu} className="the-nut-chinh w-full inline-flex items-center justify-center gap-xs">
          {dangLuu && <Loader2 className="size-4 animate-spin" />}
          <span>{dangLuu ? "Đang lưu..." : "Đổi mật khẩu"}</span>
        </button>
      </form>
    </HopThoai>
  );
};

export default ThongTinCaNhan;
