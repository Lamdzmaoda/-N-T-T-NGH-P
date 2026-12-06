import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Search, SlidersHorizontal, Trash2, ArrowLeftRight, Loader2 } from "lucide-react";
import { useTransactionStore } from "@/stores/useTransactionStore";
import { useWalletStore } from "@/stores/useWalletStore";
import { useCategoryStore } from "@/stores/useCategoryStore";
import type { TransactionType } from "@/types/transaction";
import KhungUngDung from "@/components/bo-cuc/KhungUngDung";
import ThanhTabDuoi from "@/components/bo-cuc/ThanhTabDuoi";
import ThanhTieuDe from "@/components/bo-cuc/ThanhTieuDe";
import HopThoai from "@/components/chung/HopThoai";
import { Truong, lopNhap } from "@/components/chung/TruongNhap";
import HopThemGiaoDich from "@/components/giao-dich/HopThemGiaoDich";
import HopChiTietGiaoDich from "@/components/giao-dich/HopChiTietGiaoDich";
import HopThungRac from "@/components/giao-dich/HopThungRac";
import { formatTien, gioPhut, iconDanhMuc, nhomTheoNgay, thongTinLoaiGiaoDich } from "@/lib/tienIch";
import type { Transaction } from "@/types/transaction";

const BO_LOC: { nhan: string; giaTri: TransactionType | "" }[] = [
  { nhan: "Tất cả", giaTri: "" },
  { nhan: "Chi", giaTri: "EXPENSE" },
  { nhan: "Thu", giaTri: "INCOME" },
  { nhan: "Chuyển khoản", giaTri: "TRANSFER" },
];

const GiaoDich = () => {
  const { transactionPage, filters, loading, fetchTransactions, setFilters } = useTransactionStore();
  const { wallets, fetchMyWallets } = useWalletStore();
  const { categories, fetchAllCategories } = useCategoryStore();

  const [moThem, setMoThem] = useState(false);
  const [moThungRac, setMoThungRac] = useState(false);
  const [moLoc, setMoLoc] = useState(false);
  const [giaoDichChon, setGiaoDichChon] = useState<Transaction | null>(null);
  const [tuKhoa, setTuKhoa] = useState("");
  const demNghi = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    fetchMyWallets();
    fetchAllCategories();
    setFilters({ size: 50, page: 0 });
    fetchTransactions(0);
    // chỉ chạy một lần khi vào trang
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const doiTuKhoa = (giaTri: string) => {
    setTuKhoa(giaTri);
    if (demNghi.current) clearTimeout(demNghi.current);
    demNghi.current = setTimeout(() => {
      setFilters({ keyword: giaTri, page: 0 });
      fetchTransactions(0);
    }, 400);
  };

  const doiLoai = (loai: TransactionType | "") => {
    setFilters({ type: loai, page: 0 });
    fetchTransactions(0);
  };

  const cacNhom = useMemo(
    () => nhomTheoNgay(transactionPage?.content ?? []),
    [transactionPage?.content],
  );

  const taiThem = () => {
    const trangHienTai = transactionPage?.number ?? 0;
    fetchTransactions(trangHienTai + 1);
  };

  return (
    <KhungUngDung>
      <ThanhTieuDe
        tieuDe="Giao dịch"
        phai={
          <button
            type="button"
            aria-label="Thùng rác"
            onClick={() => setMoThungRac(true)}
            className="relative inline-flex items-center justify-center w-touch-min h-touch-min rounded-full bg-surface text-on-surface shadow-[0_2px_10px_rgba(29,26,35,0.06)]"
          >
            <Trash2 className="size-5" />
          </button>
        }
      />

      <main className="px-lg flex flex-col gap-md">
        {/* Tìm kiếm + lọc */}
        <div className="flex items-center gap-sm">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 size-4 text-on-surface-variant pointer-events-none" />
            <input
              value={tuKhoa}
              onChange={(e) => doiTuKhoa(e.target.value)}
              placeholder="Tìm kiếm giao dịch..."
              className={`${lopNhap} pl-11`}
            />
          </div>
          <button
            type="button"
            aria-label="Bộ lọc"
            onClick={() => setMoLoc(true)}
            className="w-touch-min h-touch-min shrink-0 rounded-full bg-surface text-on-surface shadow-[0_2px_10px_rgba(29,26,35,0.06)] inline-flex items-center justify-center"
          >
            <SlidersHorizontal className="size-5" />
          </button>
        </div>

        {/* Chip lọc loại */}
        <div className="grid grid-cols-4 p-xs bg-surface rounded-full shadow-[0_2px_10px_rgba(29,26,35,0.05)]" role="tablist" aria-label="Lọc theo loại giao dịch">
          {BO_LOC.map((bo) => {
            const dangChon = (filters.type ?? "") === bo.giaTri;
            return (
              <button
                key={bo.giaTri}
                type="button"
                role="tab"
                aria-selected={dangChon}
                onClick={() => doiLoai(bo.giaTri)}
                className={`h-touch-min rounded-full font-label text-label-md transition-colors ${
                  dangChon ? "bg-primary text-on-primary" : "text-on-surface-variant"
                }`}
              >
                {bo.nhan}
              </button>
            );
          })}
        </div>

        {/* Danh sách giao dịch theo ngày */}
        {loading && (transactionPage?.content.length ?? 0) === 0 ? (
          <div className="flex items-center justify-center py-3xl text-on-surface-variant">
            <Loader2 className="size-6 animate-spin" />
          </div>
        ) : cacNhom.length === 0 ? (
          <p className="font-body text-body-sm text-on-surface-variant text-center py-3xl">
            Không có giao dịch nào
          </p>
        ) : (
          cacNhom.map((nhom) => (
            <section key={nhom.nhan} className="flex flex-col gap-sm" aria-label={nhom.nhan}>
              <h2 className="font-label text-label-md text-on-surface-variant px-xs">{nhom.nhan}</h2>
              <div className="bg-surface rounded-card p-lg shadow-[0_4px_20px_rgba(29,26,35,0.05)] flex flex-col divide-y divide-outline-variant">
                {nhom.cacGiaoDich.map((gd) => {
                  const tt = thongTinLoaiGiaoDich(gd.type);
                  const laChuyenKhoan = gd.type === "TRANSFER";
                  return (
                    <button
                      key={gd.id}
                      type="button"
                      onClick={() => setGiaoDichChon(gd)}
                      className="py-md first:pt-0 last:pb-0 flex items-center justify-between gap-md text-left"
                    >
                      <div className="flex items-center gap-md min-w-0">
                        <span className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${tt.mauNen}`}>
                          {laChuyenKhoan ? (
                            <ArrowLeftRight className="size-5" />
                          ) : (
                            iconDanhMuc(gd.categoryIcon, "size-5")
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="font-title text-title-sm text-on-surface truncate">
                            {laChuyenKhoan
                              ? `${gd.walletName} → ${gd.destinationWalletName ?? ""}`
                              : gd.categoryName || (gd.type === "INCOME" ? "Thu nhập" : "Chi tiêu")}
                          </p>
                          <p className="font-body text-body-sm text-on-surface-variant truncate">
                            {gioPhut(gd.transactionDate)} · {gd.note || gd.walletName}
                          </p>
                        </div>
                      </div>
                      <span className={`font-display text-title-md tabular-nums shrink-0 ${tt.mauChu}`}>
                        {tt.dau}
                        {formatTien(gd.amount)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          ))
        )}

        {transactionPage && transactionPage.totalPages > transactionPage.number + 1 && (
          <button
            type="button"
            onClick={taiThem}
            disabled={loading}
            className="h-touch-min rounded-full bg-surface-container text-on-surface-variant font-label text-label-md"
          >
            {loading ? "Đang tải..." : "Xem thêm"}
          </button>
        )}
      </main>

      {/* Nút thêm nổi */}
      <button
        type="button"
        aria-label="Thêm giao dịch"
        onClick={() => setMoThem(true)}
        className="fixed bottom-24 left-1/2 -translate-x-1/2 translate-x-[150px] z-40 w-14 h-14 rounded-full bg-primary text-on-primary flex items-center justify-center shadow-[0_6px_18px_rgba(66,0,147,0.35)] transition-transform duration-press ease-press active:scale-[0.95]"
      >
        <Plus className="size-6" />
      </button>

      <HopThemGiaoDich mo={moThem} dong={() => setMoThem(false)} />
      <HopChiTietGiaoDich giaoDich={giaoDichChon} dong={() => setGiaoDichChon(null)} />
      <HopThungRac mo={moThungRac} dong={() => setMoThungRac(false)} />

      {/* Bộ lọc nâng cao */}
      <HopThoai mo={moLoc} dong={() => setMoLoc(false)} tieuDe="Bộ lọc" moTa="Lọc giao dịch theo ví, danh mục và thời gian">
        <BoLocNoiDung dong={() => setMoLoc(false)} />
      </HopThoai>

      <ThanhTabDuoi />
    </KhungUngDung>
  );
};

const BoLocNoiDung = ({ dong }: { dong: () => void }) => {
  const { filters, setFilters, fetchTransactions } = useTransactionStore();
  const { wallets } = useWalletStore();
  const { categories } = useCategoryStore();
  const [vi, setVi] = useState(filters.walletId ?? "");
  const [danhMuc, setDanhMuc] = useState(filters.categoryId ?? "");
  const [tuNgay, setTuNgay] = useState(filters.startDate ?? "");
  const [denNgay, setDenNgay] = useState(filters.endDate ?? "");

  const apDung = () => {
    setFilters({ walletId: vi, categoryId: danhMuc, startDate: tuNgay, endDate: denNgay, page: 0 });
    fetchTransactions(0);
    dong();
  };

  const datLai = () => {
    setVi("");
    setDanhMuc("");
    setTuNgay("");
    setDenNgay("");
    setFilters({ walletId: "", categoryId: "", startDate: "", endDate: "", page: 0 });
    fetchTransactions(0);
    dong();
  };

  return (
    <div className="flex flex-col gap-md">
      <Truong nhan="Ví">
        <select className={lopNhap} value={vi} onChange={(e) => setVi(e.target.value)}>
          <option value="">Tất cả ví</option>
          {wallets.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </select>
      </Truong>
      <Truong nhan="Danh mục">
        <select className={lopNhap} value={danhMuc} onChange={(e) => setDanhMuc(e.target.value)}>
          <option value="">Tất cả danh mục</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </Truong>
      <div className="grid grid-cols-2 gap-sm">
        <Truong nhan="Từ ngày">
          <input type="date" className={lopNhap} value={tuNgay} onChange={(e) => setTuNgay(e.target.value)} />
        </Truong>
        <Truong nhan="Đến ngày">
          <input type="date" className={lopNhap} value={denNgay} onChange={(e) => setDenNgay(e.target.value)} />
        </Truong>
      </div>
      <div className="flex items-center gap-sm pt-xs">
        <button type="button" onClick={datLai} className="h-touch-min flex-1 rounded-full bg-surface-container text-on-surface-variant font-label text-label-md">
          Đặt lại
        </button>
        <button type="button" onClick={apDung} className="the-nut-chinh flex-1">
          Áp dụng
        </button>
      </div>
    </div>
  );
};

export default GiaoDich;
