import { useEffect, useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useBudgetStore } from "@/stores/useBudgetStore";
import type { BudgetProgressResponse } from "@/types/budget";
import KhungUngDung from "@/components/bo-cuc/KhungUngDung";
import ThanhTabDuoi from "@/components/bo-cuc/ThanhTabDuoi";
import ThanhTieuDe from "@/components/bo-cuc/ThanhTieuDe";
import HopThoai from "@/components/chung/HopThoai";
import HopThemNganSach from "@/components/ngan-sach/HopThemNganSach";
import { formatTien, iconDanhMuc } from "@/lib/tienIch";

const mauThanh = (percent: number) => (percent >= 100 ? "bg-error" : percent >= 80 ? "bg-tertiary" : "bg-primary");

const NganSach = () => {
  const { budgets, fetchBudgetProgress, deleteBudget } = useBudgetStore();
  const [moThem, setMoThem] = useState(false);
  const [xoaChon, setXoaChon] = useState<BudgetProgressResponse | null>(null);

  const homNay = new Date();
  const thang = homNay.getMonth() + 1;
  const nam = homNay.getFullYear();

  useEffect(() => {
    fetchBudgetProgress(thang, nam);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tongHanMuc = useMemo(() => budgets.reduce((tong, b) => tong + b.limit, 0), [budgets]);
  const tongChi = useMemo(() => budgets.reduce((tong, b) => tong + b.spent, 0), [budgets]);
  const phanTram = tongHanMuc > 0 ? Math.round((tongChi / tongHanMuc) * 100) : 0;

  const xuLyXoa = async () => {
    if (!xoaChon) return;
    await deleteBudget(xoaChon.id);
    setXoaChon(null);
  };

  return (
    <KhungUngDung>
      <ThanhTieuDe tieuDe="Ngân sách" quayLai />

      <main className="px-lg flex flex-col gap-xl">
        {/* Tổng quan ngân sách */}
        <section aria-label="Tổng quan ngân sách" className="the-hero flex flex-col gap-md">
          <div className="flex items-center justify-between gap-sm">
            <span className="font-label text-label-md text-on-primary-container">
              Ngân sách tháng {thang}/{nam}
            </span>
            <span className="px-md py-xs rounded-full bg-surface/15 text-on-primary font-label text-label-sm tabular-nums">
              {phanTram}% đã dùng
            </span>
          </div>
          <p className="font-display text-display-sm text-on-primary tabular-nums">
            {formatTien(tongChi)}
            <span className="font-label text-label-md text-on-primary-container"> / {formatTien(tongHanMuc)}</span>
          </p>
          <div className="h-2.5 rounded-full bg-surface/20 overflow-hidden">
            <div className="h-full rounded-full bg-on-primary" style={{ width: `${Math.min(100, phanTram)}%` }} />
          </div>
          <span className="font-label text-label-md text-on-primary-container tabular-nums">
            Còn lại {formatTien(Math.max(0, tongHanMuc - tongChi))}
          </span>
        </section>

        {/* Danh sách hạn mức */}
        <section className="flex flex-col gap-md" aria-label="Hạn mức theo danh mục">
          {budgets.length === 0 && (
            <p className="font-body text-body-sm text-on-surface-variant text-center py-lg">
              Chưa có hạn mức nào. Bấm “Thêm hạn mức” để kiểm soát chi tiêu!
            </p>
          )}

          {budgets.map((b) => {
            const vuot = b.isExceeded;
            return (
              <article key={b.id} className="bg-surface rounded-card p-lg shadow-[0_4px_20px_rgba(29,26,35,0.05)] flex flex-col gap-md">
                <div className="flex items-center justify-between gap-sm">
                  <div className="flex items-center gap-md min-w-0">
                    <span className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${vuot ? "bg-error-container text-on-error-container" : "bg-secondary-container text-on-secondary-container"}`}>
                      {iconDanhMuc(b.categoryIcon, "size-5")}
                    </span>
                    <span className="font-title text-title-sm text-on-surface truncate">{b.categoryName}</span>
                  </div>
                  <div className="flex items-center gap-xs shrink-0">
                    <span className={`px-sm py-xs rounded-full font-label text-label-sm tabular-nums ${vuot ? "bg-error-container text-on-error-container" : "bg-success-container text-on-success-container"}`}>
                      {Math.round(b.percent)}%
                    </span>
                    <button
                      type="button"
                      aria-label={`Xóa hạn mức ${b.categoryName}`}
                      onClick={() => setXoaChon(b)}
                      className="w-9 h-9 rounded-full bg-surface-container text-on-surface-variant inline-flex items-center justify-center"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>

                <div className="h-2 rounded-full bg-surface-container overflow-hidden">
                  <div className={`h-full rounded-full ${mauThanh(b.percent)}`} style={{ width: `${Math.min(100, b.percent)}%` }} />
                </div>

                <div className="flex items-center justify-between gap-sm">
                  <span className="font-body text-body-sm text-on-surface-variant">
                    Đã chi {formatTien(b.spent)} / {formatTien(b.limit)}
                  </span>
                  <span className={`font-label text-label-sm tabular-nums ${vuot ? "text-error" : "text-on-surface-variant"}`}>
                    {vuot ? `Vượt ${formatTien(b.spent - b.limit)}` : `Còn ${formatTien(b.limit - b.spent)}`}
                  </span>
                </div>
              </article>
            );
          })}
        </section>

        <button type="button" onClick={() => setMoThem(true)} className="the-nut-chinh w-full inline-flex items-center justify-center gap-xs">
          <Plus className="size-5" />
          <span>Thêm hạn mức</span>
        </button>
      </main>

      <HopThemNganSach mo={moThem} dong={() => setMoThem(false)} />

      {/* Xác nhận xóa hạn mức */}
      <HopThoai mo={!!xoaChon} dong={() => setXoaChon(null)} tieuDe="Xóa hạn mức">
        <div className="flex flex-col gap-lg">
          <p className="font-body text-body-md text-on-surface-variant">
            Xóa hạn mức chi tiêu cho danh mục <strong className="text-on-surface">{xoaChon?.categoryName}</strong>?
          </p>
          <div className="flex items-center gap-sm">
            <button type="button" onClick={() => setXoaChon(null)} className="h-touch-min flex-1 rounded-full bg-surface-container text-on-surface-variant font-label text-label-md">
              Hủy
            </button>
            <button type="button" onClick={xuLyXoa} className="h-touch-min flex-1 rounded-full bg-error text-on-error font-label text-label-md">
              Xóa
            </button>
          </div>
        </div>
      </HopThoai>

      <ThanhTabDuoi />
    </KhungUngDung>
  );
};

export default NganSach;
