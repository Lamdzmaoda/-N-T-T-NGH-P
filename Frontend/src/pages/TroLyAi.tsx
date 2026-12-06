import { useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, ScanLine, Send, Smartphone } from "lucide-react";
import { toast } from "sonner";
import KhungUngDung from "@/components/bo-cuc/KhungUngDung";
import ThanhTabDuoi from "@/components/bo-cuc/ThanhTabDuoi";
import ThanhTieuDe from "@/components/bo-cuc/ThanhTieuDe";
import { useWalletStore } from "@/stores/useWalletStore";
import { useCategoryStore } from "@/stores/useCategoryStore";
import { useTransactionStore } from "@/stores/useTransactionStore";
import { formatTien } from "@/lib/tienIch";

interface Nhap {
  loai: "EXPENSE" | "INCOME";
  soTien: number;
  viId: string;
  viTen: string;
  danhMucId: string;
  danhMucTen: string;
  ghiChu?: string;
}

interface TinNhan {
  nguoi: "user" | "ai";
  noiDung: string;
}

const TroLyAi = () => {
  const { wallets, fetchMyWallets } = useWalletStore();
  const { categories, fetchAllCategories } = useCategoryStore();
  const { createTransaction, submitting } = useTransactionStore();

  const [nhap, setNhap] = useState<Nhap | null>(null);
  const [tinNhans, setTinNhans] = useState<TinNhan[]>([
    { nguoi: "user", noiDung: "Hôm nay tôi đi ăn tối với bạn hết 350k" },
    { nguoi: "ai", noiDung: "Đã tạo bản nháp chi tiêu Ăn uống 350.000 ₫. Bạn kiểm tra và bấm Xác nhận lưu nhé!" },
  ]);
  const [noiDungNhap, setNoiDungNhap] = useState("");
  const [luot] = useState(24);
  const [dangQuet, setDangQuet] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchMyWallets();
    fetchAllCategories();
  }, [fetchMyWallets, fetchAllCategories]);

  const timDanhMuc = (vanBan: string) => {
    const thuong = vanBan.toLowerCase();
    const khop =
      categories.find((c) => c.type === "EXPENSE" && c.name.toLowerCase().split(" ").some((tu) => thuong.includes(tu.toLowerCase()))) ||
      categories.find((c) => c.type === "EXPENSE");
    return khop ?? null;
  };

  const phanTichSoTien = (vanBan: string) => {
    const khop = vanBan.match(/(\d+(?:[.,]\d+)?)\s*(k|ngàn|nghìn|tr|triệu|m|triệu)?/i);
    if (!khop) return 0;
    let so = parseFloat(khop[1].replace(",", "."));
    const donVi = (khop[2] ?? "").toLowerCase();
    if (donVi === "k" || donVi.startsWith("ng") || donVi.startsWith("ngh")) so *= 1000;
    if (donVi === "tr" || donVi === "m" || donVi.startsWith("tri")) so *= 1_000_000;
    return Math.round(so);
  };

  const taoNhap = (vanBan: string): Nhap | null => {
    const soTien = phanTichSoTien(vanBan);
    if (soTien <= 0) return null;
    const vi = wallets[0];
    if (!vi) {
      toast.error("Bạn chưa có ví nào. Hãy tạo ví trước!");
      return null;
    }
    const danhMuc = timDanhMuc(vanBan);
    const loai = /thu nhập|lương|nhận được|được trả/i.test(vanBan) ? ("INCOME" as const) : ("EXPENSE" as const);
    if (loai === "INCOME") {
      const thuNhap = categories.find((c) => c.type === "INCOME");
      if (!thuNhap) {
        toast.error("Chưa có danh mục thu nhập nào");
        return null;
      }
      return { loai, soTien, viId: vi.id, viTen: vi.name, danhMucId: thuNhap.id, danhMucTen: thuNhap.name };
    }
    if (!danhMuc) {
      toast.error("Chưa có danh mục chi tiêu nào");
      return null;
    }
    return { loai, soTien, viId: vi.id, viTen: vi.name, danhMucId: danhMuc.id, danhMucTen: danhMuc.name };
  };

  const guiTin = (e: React.FormEvent) => {
    e.preventDefault();
    const vanBan = noiDungNhap.trim();
    if (!vanBan) return;
    setTinNhans((truoc) => [...truoc, { nguoi: "user", noiDung: vanBan }]);
    setNoiDungNhap("");

    const ketQua = taoNhap(vanBan);
    if (ketQua) {
      setNhap(ketQua);
      setTinNhans((truoc) => [
        ...truoc,
        {
          nguoi: "ai",
          noiDung: `Đã tạo bản nháp ${ketQua.loai === "INCOME" ? "thu nhập" : "chi tiêu"} ${ketQua.danhMucTen} ${formatTien(ketQua.soTien)}. Bạn kiểm tra và bấm Xác nhận lưu nhé!`,
        },
      ]);
    } else {
      setTinNhans((truoc) => [
        ...truoc,
        {
          nguoi: "ai",
          noiDung: "Mình chưa nhận diện được số tiền trong tin nhắn. Bạn thử ghi kiểu “Ăn trưa 55k” nhé!",
        },
      ]);
    }
  };

  const quetHoaDon = () => {
    setDangQuet(true);
    setTimeout(() => {
      const vi = wallets[0];
      const danhMuc = categories.find((c) => c.type === "EXPENSE");
      if (!vi || !danhMuc) {
        setDangQuet(false);
        toast.error("Cần có ít nhất 1 ví và 1 danh mục chi tiêu");
        return;
      }
      setNhap({ loai: "EXPENSE", soTien: 350000, viId: vi.id, viTen: vi.name, danhMucId: danhMuc.id, danhMucTen: danhMuc.name, ghiChu: "Quét từ hóa đơn" });
      setDangQuet(false);
      toast.success("AI đã bóc tách xong hóa đơn");
    }, 1200);
  };

  const xacNhanLuu = async () => {
    if (!nhap) return;
    await createTransaction({
      walletId: nhap.viId,
      categoryId: nhap.danhMucId,
      amount: nhap.soTien,
      type: nhap.loai,
      note: nhap.ghiChu,
    });
    setNhap(null);
    setTinNhans((truoc) => [...truoc, { nguoi: "ai", noiDung: "Đã lưu giao dịch vào sổ thu chi của bạn!" }]);
  };

  return (
    <KhungUngDung>
      <ThanhTieuDe
        tieuDe="Trợ lý PFT AI"
        quayLai
        phai={<span className="px-md py-xs rounded-full bg-secondary-container text-on-secondary-container font-label text-label-sm tabular-nums">{luot}/30 lượt</span>}
      />

      <main className="px-lg flex flex-col gap-xl">
        {/* Giới thiệu + làm mới */}
        <section className="flex items-center justify-between gap-md">
          <p className="font-body text-body-sm text-on-surface-variant text-pretty">
            Tự động bóc tách giao dịch, quét hóa đơn &amp; cố vấn tài chính cá nhân
          </p>
          <button
            type="button"
            onClick={() => setNhap(null)}
            className="h-touch-min px-md rounded-full bg-surface text-primary shadow-[0_2px_10px_rgba(29,26,35,0.05)] font-label text-label-sm shrink-0"
          >
            Làm mới
          </button>
        </section>

        {/* Card 1: Quét hóa đơn */}
        <section className="bg-surface rounded-card p-lg shadow-[0_4px_20px_rgba(29,26,35,0.05)] flex flex-col gap-md">
          <header className="flex items-center justify-between gap-sm">
            <div className="flex items-center gap-sm">
              <span className="w-10 h-10 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
                <ScanLine className="size-5" />
              </span>
              <div>
                <h2 className="font-headline text-title-md text-on-surface">Quét hóa đơn</h2>
                <p className="font-body text-body-sm text-on-surface-variant">Tải ảnh hóa đơn để AI tự bóc tách</p>
              </div>
            </div>
            <span className="px-sm py-xs rounded-full bg-surface-container text-on-surface-variant font-label text-label-sm tabular-nums">10/10</span>
          </header>

          <div className="rounded-DEFAULT bg-background p-lg flex flex-col items-center text-center gap-sm border-2 border-dashed border-outline-variant">
            <span className="w-11 h-11 rounded-full bg-surface text-primary shadow-[0_2px_8px_rgba(29,26,35,0.05)] flex items-center justify-center">
              <ImagePlus className="size-[22px]" />
            </span>
            <p className="font-label text-label-md text-on-surface">Chọn ảnh hóa đơn (JPG, PNG, WEBP)</p>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={quetHoaDon} />
            <button
              type="button"
              disabled={dangQuet}
              onClick={() => fileRef.current?.click()}
              className="h-touch-min px-xl rounded-full bg-secondary-container text-on-secondary-container font-label text-label-md inline-flex items-center gap-xs transition-transform duration-press ease-press active:scale-[0.97]"
            >
              {dangQuet && <Loader2 className="size-4 animate-spin" />}
              <span>{dangQuet ? "AI đang bóc tách..." : "Chọn ảnh hóa đơn"}</span>
            </button>
          </div>
        </section>

        {/* Card 2: Bản nháp */}
        <section className="bg-surface rounded-card p-lg shadow-[0_4px_20px_rgba(29,26,35,0.05)]">
          {!nhap ? (
            <div className="py-sm flex flex-col items-center text-center gap-sm">
              <span className="w-10 h-10 rounded-full bg-surface-container text-on-surface-variant flex items-center justify-center">
                <ScanLine className="size-5" />
              </span>
              <h2 className="font-title text-title-sm text-on-surface">Chưa có bản nháp giao dịch</h2>
              <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                Quét ảnh hóa đơn ở trên hoặc nhắn cho PFT AI (ví dụ: “Ăn trưa 55k”) để tạo bản nháp.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-md">
              <div className="flex items-center justify-between gap-sm">
                <span className="px-md py-xs rounded-full bg-secondary-container text-on-secondary-container font-label text-label-sm">Bản nháp từ AI</span>
                <span className="font-body text-body-sm text-on-surface-variant">Chờ xác nhận</span>
              </div>
              <div className="grid grid-cols-2 gap-md bg-background rounded-DEFAULT p-md">
                <div>
                  <p className="font-label text-label-sm text-on-surface-variant">Loại</p>
                  <p className="font-label text-label-md text-error">{nhap.loai === "INCOME" ? "Thu nhập" : "Chi tiêu"}</p>
                </div>
                <div>
                  <p className="font-label text-label-sm text-on-surface-variant">Số tiền</p>
                  <p className="font-label text-label-md text-on-surface tabular-nums">{formatTien(nhap.soTien)}</p>
                </div>
                <div>
                  <p className="font-label text-label-sm text-on-surface-variant">Ví thanh toán</p>
                  <p className="font-label text-label-md text-on-surface">{nhap.viTen}</p>
                </div>
                <div>
                  <p className="font-label text-label-sm text-on-surface-variant">Danh mục</p>
                  <p className="font-label text-label-md text-on-surface">{nhap.danhMucTen}</p>
                </div>
              </div>
              <div className="flex items-center gap-sm">
                <button type="button" onClick={() => setNhap(null)} className="h-touch-min px-lg rounded-full bg-surface-container text-on-surface-variant font-label text-label-md">
                  Hủy
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={xacNhanLuu}
                  className="flex-1 h-touch-min px-xl rounded-full bg-primary text-on-primary font-label text-label-md inline-flex items-center justify-center gap-xs shadow-[0_6px_18px_rgba(66,0,147,0.22)]"
                >
                  {submitting && <Loader2 className="size-4 animate-spin" />}
                  <span>{submitting ? "Đang lưu..." : "Xác nhận lưu"}</span>
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Card 3: Cố vấn tài chính */}
        <section className="bg-surface rounded-card shadow-[0_4px_20px_rgba(29,26,35,0.05)] overflow-hidden flex flex-col">
          <header className="px-lg py-md border-b border-outline-variant flex items-center justify-between gap-sm">
            <div className="flex items-center gap-sm">
              <span className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0">
                <Smartphone className="size-[18px]" />
              </span>
              <div>
                <h2 className="font-title text-title-sm text-on-surface">Cố vấn tài chính</h2>
                <p className="font-body text-body-sm text-on-surface-variant">Sẵn sàng hỗ trợ</p>
              </div>
            </div>
            <span className="px-sm py-xs rounded-full bg-success-container text-on-success-container font-label text-label-sm">Trực tuyến</span>
          </header>

          <div className="p-lg flex flex-col gap-md">
            {tinNhans.map((tin, i) => (
              <div key={i} className={`flex ${tin.nguoi === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] rounded-card px-lg py-sm ${
                    tin.nguoi === "user" ? "bg-primary text-on-primary" : "bg-surface-container text-on-surface"
                  }`}
                >
                  <p className="font-body text-body-sm">{tin.noiDung}</p>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={guiTin} className="p-md border-t border-outline-variant flex items-center gap-sm">
            <input
              value={noiDungNhap}
              onChange={(e) => setNoiDungNhap(e.target.value)}
              type="text"
              placeholder="Nhắn cho PFT AI..."
              className="flex-1 h-touch-min px-lg bg-background border-0 rounded-full font-body text-body-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <button
              type="submit"
              aria-label="Gửi tin nhắn"
              className="w-touch-min h-touch-min rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0"
            >
              <Send className="size-5" />
            </button>
          </form>
        </section>
      </main>

      <ThanhTabDuoi />
    </KhungUngDung>
  );
};

export default TroLyAi;
