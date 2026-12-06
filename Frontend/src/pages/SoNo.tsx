import { useEffect, useMemo, useState } from "react";
import { ArrowDownToLine, ArrowUpFromLine, Plus } from "lucide-react";
import KhungUngDung from "@/components/bo-cuc/KhungUngDung";
import ThanhTabDuoi from "@/components/bo-cuc/ThanhTabDuoi";
import ThanhTieuDe from "@/components/bo-cuc/ThanhTieuDe";
import HopThoai from "@/components/chung/HopThoai";
import { Truong, lopNhap } from "@/components/chung/TruongNhap";
import { formatTien } from "@/lib/tienIch";

type LoaiNo = "receivable" | "payable";

interface KhoanNo {
  id: string;
  ten: string;
  moTa: string;
  loai: LoaiNo;
  soTien: number;
  han?: string;
}

const KHO_LUU = "pft-so-no";

const docDuLieu = (): KhoanNo[] => {
  try {
    const thongTin = localStorage.getItem(KHO_LUU);
    return thongTin ? (JSON.parse(thongTin) as KhoanNo[]) : [];
  } catch {
    return [];
  }
};

const SoNo = () => {
  const [cacKhoanNo, setCacKhoanNo] = useState<KhoanNo[]>(docDuLieu);
  const [boLoc, setBoLoc] = useState<"all" | LoaiNo>("all");
  const [moThem, setMoThem] = useState(false);

  useEffect(() => {
    localStorage.setItem(KHO_LUU, JSON.stringify(cacKhoanNo));
  }, [cacKhoanNo]);

  const canThu = useMemo(() => cacKhoanNo.filter((k) => k.loai === "receivable").reduce((t, k) => t + k.soTien, 0), [cacKhoanNo]);
  const canTra = useMemo(() => cacKhoanNo.filter((k) => k.loai === "payable").reduce((t, k) => t + k.soTien, 0), [cacKhoanNo]);
  const chenhLech = canThu - canTra;

  const danhSach = boLoc === "all" ? cacKhoanNo : cacKhoanNo.filter((k) => k.loai === boLoc);

  const themKhoanNo = (k: Omit<KhoanNo, "id">) => {
    setCacKhoanNo((truoc) => [...truoc, { ...k, id: crypto.randomUUID() }]);
    setMoThem(false);
  };

  const danhDauDaXong = (id: string) => {
    setCacKhoanNo((truoc) => truoc.filter((k) => k.id !== id));
  };

  return (
    <KhungUngDung>
      <ThanhTieuDe tieuDe="Sổ nợ" quayLai />

      <main className="px-lg flex flex-col gap-xl">
        {/* Hero chênh lệch */}
        <section aria-label="Tổng quan sổ nợ" className="the-hero flex flex-col gap-md">
          <div className="flex items-center justify-between gap-sm">
            <span className="font-label text-label-md text-on-primary-container">Chênh lệch sổ nợ</span>
            <span className="px-md py-xs rounded-full bg-surface/15 text-on-primary font-label text-label-sm tabular-nums">
              {cacKhoanNo.length} khoản mở
            </span>
          </div>
          <p className="font-display text-display-sm text-on-primary tabular-nums">
            {chenhLech >= 0 ? "+" : "−"}
            {formatTien(Math.abs(chenhLech))}
          </p>
          <div className="grid grid-cols-2 gap-md pt-sm border-t border-on-primary/15">
            <div className="flex flex-col gap-xs">
              <span className="font-label text-label-sm text-on-primary-container">Cần thu (Cho vay)</span>
              <span className="font-headline text-title-md text-on-primary tabular-nums">{formatTien(canThu)}</span>
            </div>
            <div className="flex flex-col gap-xs">
              <span className="font-label text-label-sm text-on-primary-container">Cần trả (Đi vay)</span>
              <span className="font-headline text-title-md text-on-primary tabular-nums">{formatTien(canTra)}</span>
            </div>
          </div>
        </section>

        {/* Filter chips */}
        <div className="grid grid-cols-3 p-xs bg-surface rounded-full shadow-[0_2px_10px_rgba(29,26,35,0.05)]" role="tablist" aria-label="Lọc khoản nợ">
          {(
            [
              { giaTri: "all", nhan: "Tất cả" },
              { giaTri: "receivable", nhan: "Cần thu" },
              { giaTri: "payable", nhan: "Cần trả" },
            ] as const
          ).map(({ giaTri, nhan }) => (
            <button
              key={giaTri}
              type="button"
              role="tab"
              aria-selected={boLoc === giaTri}
              onClick={() => setBoLoc(giaTri)}
              className={`h-touch-min rounded-full font-label text-label-md transition-colors ${
                boLoc === giaTri ? "bg-primary text-on-primary" : "text-on-surface-variant"
              }`}
            >
              {nhan}
            </button>
          ))}
        </div>

        {/* Danh sách nợ */}
        <section className="flex flex-col gap-md" aria-label="Danh sách sổ nợ">
          {danhSach.length === 0 && (
            <p className="font-body text-body-sm text-on-surface-variant text-center py-lg">
              Không có khoản nợ nào
            </p>
          )}

          {danhSach.map((k) => {
            const laChoVay = k.loai === "receivable";
            return (
              <article key={k.id} className="bg-surface rounded-card p-lg shadow-[0_4px_20px_rgba(29,26,35,0.05)] flex flex-col gap-md">
                <div className="flex items-start justify-between gap-sm">
                  <div className="flex items-center gap-md">
                    <span className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${laChoVay ? "bg-success-container text-on-success-container" : "bg-error-container text-on-error-container"}`}>
                      {laChoVay ? <ArrowDownToLine className="size-5" /> : <ArrowUpFromLine className="size-5" />}
                    </span>
                    <div>
                      <h2 className="font-title text-title-sm text-on-surface">{k.ten}</h2>
                      <p className="font-body text-body-sm text-on-surface-variant">
                        {laChoVay ? "Cho vay" : "Đi vay"} · {k.moTa}
                        {k.han ? ` · Hạn ${k.han}` : ""}
                      </p>
                    </div>
                  </div>
                  <span className={`px-sm py-xs rounded-full font-label text-label-sm ${laChoVay ? "bg-success-container text-on-success-container" : "bg-error-container text-on-error-container"}`}>
                    {laChoVay ? "Cần thu" : "Cần trả"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-sm">
                  <span className={`font-display text-headline-md tabular-nums ${laChoVay ? "text-success" : "text-error"}`}>
                    {laChoVay ? "+" : "−"}
                    {formatTien(k.soTien)}
                  </span>
                  <button
                    type="button"
                    onClick={() => danhDauDaXong(k.id)}
                    className="px-md py-xs rounded-full bg-secondary-container text-on-secondary-container font-label text-label-md transition-transform duration-press ease-press active:scale-[0.97]"
                  >
                    {laChoVay ? "Đánh dấu đã thu" : "Đánh dấu đã trả"}
                  </button>
                </div>
              </article>
            );
          })}
        </section>

        <button type="button" onClick={() => setMoThem(true)} className="the-nut-chinh w-full inline-flex items-center justify-center gap-xs">
          <Plus className="size-5" />
          <span>Thêm khoản nợ mới</span>
        </button>
      </main>

      <HopThemKhoanNo mo={moThem} dong={() => setMoThem(false)} daLuu={themKhoanNo} />
      <ThanhTabDuoi />
    </KhungUngDung>
  );
};

const HopThemKhoanNo = ({ mo, dong, daLuu }: { mo: boolean; dong: () => void; daLuu: (k: Omit<KhoanNo, "id">) => void }) => {
  const [ten, setTen] = useState("");
  const [moTa, setMoTa] = useState("");
  const [loai, setLoai] = useState<LoaiNo>("receivable");
  const [soTien, setSoTien] = useState("");
  const [han, setHan] = useState("");
  const [loi, setLoi] = useState("");

  const gui = (e: React.FormEvent) => {
    e.preventDefault();
    const so = Number(soTien);
    if (!ten.trim()) return setLoi("Vui lòng nhập tên người");
    if (!so || so <= 0) return setLoi("Vui lòng nhập số tiền hợp lệ");
    daLuu({ ten: ten.trim(), moTa: moTa.trim() || "Khoản nợ", loai, soTien: so, han: han || undefined });
    setTen("");
    setMoTa("");
    setLoai("receivable");
    setSoTien("");
    setHan("");
    setLoi("");
  };

  return (
    <HopThoai mo={mo} dong={dong} tieuDe="Thêm khoản nợ mới">
      <form onSubmit={gui} className="flex flex-col gap-md">
        <Truong nhan="Tên người" batBuoc loi={loi}>
          <input className={lopNhap} placeholder="VD: Minh Tuấn" value={ten} onChange={(e) => setTen(e.target.value)} />
        </Truong>
        <Truong nhan="Loại khoản nợ" batBuoc>
          <select className={lopNhap} value={loai} onChange={(e) => setLoai(e.target.value as LoaiNo)}>
            <option value="receivable">Cần thu (Cho vay)</option>
            <option value="payable">Cần trả (Đi vay)</option>
          </select>
        </Truong>
        <Truong nhan="Số tiền (VNĐ)" batBuoc>
          <input type="number" className={lopNhap} placeholder="VD: 500.000" value={soTien} onChange={(e) => setSoTien(e.target.value)} />
        </Truong>
        <Truong nhan="Ghi chú">
          <input className={lopNhap} placeholder="VD: Tiền ăn nhóm T11" value={moTa} onChange={(e) => setMoTa(e.target.value)} />
        </Truong>
        <Truong nhan="Ngày hạn (tùy chọn)">
          <input type="date" className={lopNhap} value={han} onChange={(e) => setHan(e.target.value)} />
        </Truong>
        <button type="submit" className="the-nut-chinh w-full">Lưu khoản nợ</button>
      </form>
    </HopThoai>
  );
};

export default SoNo;
