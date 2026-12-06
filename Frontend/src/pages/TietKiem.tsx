import { useEffect, useState } from "react";
import { Plus, PiggyBank, Trash2 } from "lucide-react";
import KhungUngDung from "@/components/bo-cuc/KhungUngDung";
import ThanhTabDuoi from "@/components/bo-cuc/ThanhTabDuoi";
import ThanhTieuDe from "@/components/bo-cuc/ThanhTieuDe";
import HopThoai from "@/components/chung/HopThoai";
import { Truong, lopNhap } from "@/components/chung/TruongNhap";
import { formatTien } from "@/lib/tienIch";

interface MucTieu {
  id: string;
  ten: string;
  mucTieu: number;
  daCo: number;
  han?: string;
}

const KHO_LUU = "pft-muc-tieu-tiet-kiem";

const docDuLieu = (): MucTieu[] => {
  try {
    const thongTin = localStorage.getItem(KHO_LUU);
    return thongTin ? (JSON.parse(thongTin) as MucTieu[]) : [];
  } catch {
    return [];
  }
};

const TietKiem = () => {
  const [cacMucTieu, setCacMucTieu] = useState<MucTieu[]>(docDuLieu);
  const [moThem, setMoThem] = useState(false);
  const [napChon, setNapChon] = useState<MucTieu | null>(null);
  const [xoaChon, setXoaChon] = useState<MucTieu | null>(null);

  useEffect(() => {
    localStorage.setItem(KHO_LUU, JSON.stringify(cacMucTieu));
  }, [cacMucTieu]);

  const tongDaCo = cacMucTieu.reduce((tong, m) => tong + m.daCo, 0);
  const tongMucTieu = cacMucTieu.reduce((tong, m) => tong + m.mucTieu, 0);
  const phanTram = tongMucTieu > 0 ? Math.round((tongDaCo / tongMucTieu) * 100) : 0;

  const themMucTieu = (ten: string, mucTieu: number, han?: string) => {
    setCacMucTieu((truoc) => [
      ...truoc,
      { id: crypto.randomUUID(), ten, mucTieu, daCo: 0, han: han || undefined },
    ]);
    setMoThem(false);
  };

  const napThem = (soTien: number) => {
    if (!napChon) return;
    setCacMucTieu((truoc) =>
      truoc.map((m) => (m.id === napChon.id ? { ...m, daCo: Math.min(m.mucTieu, m.daCo + soTien) } : m)),
    );
    setNapChon(null);
  };

  const xoaMucTieu = () => {
    if (!xoaChon) return;
    setCacMucTieu((truoc) => truoc.filter((m) => m.id !== xoaChon.id));
    setXoaChon(null);
  };

  return (
    <KhungUngDung>
      <ThanhTieuDe tieuDe="Tiết kiệm" quayLai />

      <main className="px-lg flex flex-col gap-xl">
        {/* Hero */}
        <section aria-label="Tổng quan tiết kiệm" className="the-hero flex flex-col gap-md">
          <div className="flex items-center justify-between gap-sm">
            <span className="font-label text-label-md text-on-primary-container">Tổng tiết kiệm</span>
            <span className="px-md py-xs rounded-full bg-surface/15 text-on-primary font-label text-label-sm tabular-nums">
              {cacMucTieu.length} mục tiêu
            </span>
          </div>
          <p className="font-display text-display-sm text-on-primary tabular-nums">{formatTien(tongDaCo)}</p>
          <div className="h-2.5 rounded-full bg-surface/20 overflow-hidden">
            <div className="h-full rounded-full bg-on-primary" style={{ width: `${Math.min(100, phanTram)}%` }} />
          </div>
          <span className="font-label text-label-md text-on-primary-container tabular-nums">
            {phanTram}% so với mục tiêu {formatTien(tongMucTieu)}
          </span>
        </section>

        {/* Danh sách mục tiêu */}
        <section className="flex flex-col gap-md" aria-label="Danh sách mục tiêu tiết kiệm">
          {cacMucTieu.length === 0 && (
            <div className="bg-surface rounded-card p-lg shadow-[0_4px_20px_rgba(29,26,35,0.05)] flex flex-col items-center text-center gap-sm">
              <span className="w-10 h-10 rounded-full bg-success-container text-on-success-container flex items-center justify-center">
                <PiggyBank className="size-5" />
              </span>
              <p className="font-title text-title-sm text-on-surface">Chưa có mục tiêu tiết kiệm</p>
              <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                Tạo mục tiêu để theo dõi tiến độ tiết kiệm của bạn.
              </p>
            </div>
          )}

          {cacMucTieu.map((m) => {
            const tyLe = m.mucTieu > 0 ? Math.round((m.daCo / m.mucTieu) * 100) : 0;
            const hoanThanh = m.daCo >= m.mucTieu;
            return (
              <article key={m.id} className="bg-surface rounded-card p-lg shadow-[0_4px_20px_rgba(29,26,35,0.05)] flex flex-col gap-md">
                <div className="flex items-center justify-between gap-sm">
                  <div className="flex items-center gap-md min-w-0">
                    <span className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${hoanThanh ? "bg-success text-on-success" : "bg-success-container text-on-success-container"}`}>
                      <PiggyBank className="size-5" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="font-title text-title-sm text-on-surface truncate">{m.ten}</h2>
                      {m.han && <p className="font-body text-body-sm text-on-surface-variant">Hạn {m.han}</p>}
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={`Xóa mục tiêu ${m.ten}`}
                    onClick={() => setXoaChon(m)}
                    className="w-9 h-9 rounded-full bg-surface-container text-on-surface-variant inline-flex items-center justify-center shrink-0"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>

                <div className="h-2 rounded-full bg-surface-container overflow-hidden">
                  <div
                    className={`h-full rounded-full ${hoanThanh ? "bg-success" : "bg-primary"}`}
                    style={{ width: `${Math.min(100, tyLe)}%` }}
                  />
                </div>

                <div className="flex items-center justify-between gap-sm">
                  <span className="font-display text-title-md text-on-surface tabular-nums">
                    {formatTien(m.daCo)}
                    <span className="font-body text-body-sm text-on-surface-variant"> / {formatTien(m.mucTieu)}</span>
                  </span>
                  {!hoanThanh && (
                    <button
                      type="button"
                      onClick={() => setNapChon(m)}
                      className="px-md py-xs rounded-full bg-secondary-container text-on-secondary-container font-label text-label-md transition-transform duration-press ease-press active:scale-[0.97]"
                    >
                      + Nạp thêm
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </section>

        <button type="button" onClick={() => setMoThem(true)} className="the-nut-chinh w-full inline-flex items-center justify-center gap-xs">
          <Plus className="size-5" />
          <span>Thêm mục tiêu</span>
        </button>
      </main>

      {/* Dialog thêm mục tiêu */}
      <HopThemMucTieu mo={moThem} dong={() => setMoThem(false)} daLuu={themMucTieu} />

      {/* Dialog nạp thêm */}
      <HopNapThem mucTieu={napChon} dong={() => setNapChon(null)} daLuu={napThem} />

      {/* Xác nhận xóa */}
      <HopThoai mo={!!xoaChon} dong={() => setXoaChon(null)} tieuDe="Xóa mục tiêu">
        <div className="flex flex-col gap-lg">
          <p className="font-body text-body-md text-on-surface-variant">
            Xóa mục tiêu <strong className="text-on-surface">{xoaChon?.ten}</strong>?
          </p>
          <div className="flex items-center gap-sm">
            <button type="button" onClick={() => setXoaChon(null)} className="h-touch-min flex-1 rounded-full bg-surface-container text-on-surface-variant font-label text-label-md">
              Hủy
            </button>
            <button type="button" onClick={xoaMucTieu} className="h-touch-min flex-1 rounded-full bg-error text-on-error font-label text-label-md">
              Xóa
            </button>
          </div>
        </div>
      </HopThoai>

      <ThanhTabDuoi />
    </KhungUngDung>
  );
};

const HopThemMucTieu = ({ mo, dong, daLuu }: { mo: boolean; dong: () => void; daLuu: (ten: string, mucTieu: number, han?: string) => void }) => {
  const [ten, setTen] = useState("");
  const [mucTieu, setMucTieu] = useState("");
  const [han, setHan] = useState("");
  const [loi, setLoi] = useState("");

  const gui = (e: React.FormEvent) => {
    e.preventDefault();
    const so = Number(mucTieu);
    if (!ten.trim()) return setLoi("Vui lòng nhập tên mục tiêu");
    if (!so || so <= 0) return setLoi("Vui lòng nhập số tiền hợp lệ");
    daLuu(ten.trim(), so, han || undefined);
    setTen("");
    setMucTieu("");
    setHan("");
    setLoi("");
  };

  return (
    <HopThoai mo={mo} dong={dong} tieuDe="Thêm mục tiêu tiết kiệm">
      <form onSubmit={gui} className="flex flex-col gap-md">
        <Truong nhan="Tên mục tiêu" batBuoc loi={loi}>
          <input className={lopNhap} placeholder="VD: Du lịch Đà Nẵng" value={ten} onChange={(e) => setTen(e.target.value)} />
        </Truong>
        <Truong nhan="Số tiền mục tiêu (VNĐ)" batBuoc>
          <input type="number" className={lopNhap} placeholder="VD: 10.000.000" value={mucTieu} onChange={(e) => setMucTieu(e.target.value)} />
        </Truong>
        <Truong nhan="Ngày hoàn thành (tùy chọn)">
          <input type="date" className={lopNhap} value={han} onChange={(e) => setHan(e.target.value)} />
        </Truong>
        <button type="submit" className="the-nut-chinh w-full">Tạo mục tiêu</button>
      </form>
    </HopThoai>
  );
};

const HopNapThem = ({ mucTieu, dong, daLuu }: { mucTieu: MucTieu | null; dong: () => void; daLuu: (soTien: number) => void }) => {
  const [soTien, setSoTien] = useState("");
  const [loi, setLoi] = useState("");

  const gui = (e: React.FormEvent) => {
    e.preventDefault();
    const so = Number(soTien);
    if (!so || so <= 0) return setLoi("Vui lòng nhập số tiền hợp lệ");
    daLuu(so);
    setSoTien("");
    setLoi("");
  };

  return (
    <HopThoai mo={!!mucTieu} dong={dong} tieuDe="Nạp thêm tiền" moTa={mucTieu ? `Nạp vào “${mucTieu.ten}” — hiện có ${formatTien(mucTieu.daCo)}` : undefined}>
      <form onSubmit={gui} className="flex flex-col gap-md">
        <Truong nhan="Số tiền nạp thêm (VNĐ)" batBuoc loi={loi}>
          <input type="number" className={lopNhap} placeholder="VD: 500.000" value={soTien} onChange={(e) => setSoTien(e.target.value)} />
        </Truong>
        <button type="submit" className="the-nut-chinh w-full">Nạp tiền</button>
      </form>
    </HopThoai>
  );
};

export default TietKiem;
