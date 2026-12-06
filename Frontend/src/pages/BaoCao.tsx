import { useEffect, useMemo, useState } from "react";
import { Download, TrendingDown, TrendingUp } from "lucide-react";
import { useAnalyticsStore } from "@/stores/useAnalyticsStore";
import { useTransactionStore } from "@/stores/useTransactionStore";
import KhungUngDung from "@/components/bo-cuc/KhungUngDung";
import ThanhTabDuoi from "@/components/bo-cuc/ThanhTabDuoi";
import ThanhTieuDe from "@/components/bo-cuc/ThanhTieuDe";
import { formatTien } from "@/lib/tienIch";

type Ky = "week" | "month" | "year";

const MAU_DOT = ["bg-primary", "bg-success", "bg-tertiary", "bg-secondary", "bg-error"];

const BaoCao = () => {
  const { summary, cashFlow, categoryExpenses, fetchDashboardSummary, fetchCashFlow, fetchCategoryExpenses } =
    useAnalyticsStore();
  const { exportExcel, exporting } = useTransactionStore();

  const homNay = new Date();
  const [ky, setKy] = useState<Ky>("month");

  useEffect(() => {
    fetchDashboardSummary(homNay.getMonth() + 1, homNay.getFullYear());
    fetchCashFlow(homNay.getFullYear());
    fetchCategoryExpenses(undefined, homNay.getMonth() + 1, homNay.getFullYear());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const doiKy = (k: Ky) => {
    setKy(k);
    if (k === "week") {
      fetchCategoryExpenses(homNay.getDate(), homNay.getMonth() + 1, homNay.getFullYear());
    } else if (k === "month") {
      fetchCategoryExpenses(undefined, homNay.getMonth() + 1, homNay.getFullYear());
      fetchDashboardSummary(homNay.getMonth() + 1, homNay.getFullYear());
    } else {
      fetchCashFlow(homNay.getFullYear());
    }
  };

  const tongThu = useMemo(() => {
    if (ky === "year") return cashFlow.reduce((tong, t) => tong + t.income, 0);
    return summary?.totalIncome ?? 0;
  }, [ky, cashFlow, summary]);

  const tongChi = useMemo(() => {
    if (ky === "year") return cashFlow.reduce((tong, t) => tong + t.expense, 0);
    if (ky === "week") return categoryExpenses.reduce((tong, c) => tong + c.amount, 0);
    return summary?.totalExpense ?? 0;
  }, [ky, cashFlow, categoryExpenses, summary]);

  const tongTietKiem = Math.max(0, tongThu - tongChi);
  const tyLeTietKiem = tongThu > 0 ? Math.round((tongTietKiem / tongThu) * 100) : 0;

  const sauThang = cashFlow.slice(-6);

  const nhanKy =
    ky === "week"
      ? `Hôm nay · ${homNay.toLocaleDateString("vi-VN")}`
      : ky === "month"
        ? `Tháng ${homNay.getMonth() + 1}/${homNay.getFullYear()}`
        : `Năm ${homNay.getFullYear()}`;

  return (
    <KhungUngDung>
      <ThanhTieuDe
        tieuDe="Báo cáo"
        phai={
          <button
            type="button"
            aria-label="Tải báo cáo Excel"
            disabled={exporting}
            onClick={exportExcel}
            className="inline-flex items-center gap-xs h-touch-min px-md rounded-full bg-surface text-primary shadow-[0_2px_10px_rgba(29,26,35,0.06)] font-label text-label-sm"
          >
            <Download className="size-4" />
            {exporting ? "Đang xuất..." : "Excel"}
          </button>
        }
      />

      <main className="px-lg flex flex-col gap-xl">
        {/* Chuyển kỳ */}
        <div className="grid grid-cols-3 p-xs bg-surface rounded-full shadow-[0_2px_10px_rgba(29,26,35,0.05)]" role="tablist" aria-label="Chọn kỳ báo cáo">
          {(
            [
              { giaTri: "week", nhan: "Tuần" },
              { giaTri: "month", nhan: `Tháng ${homNay.getMonth() + 1}` },
              { giaTri: "year", nhan: `Năm ${homNay.getFullYear()}` },
            ] as const
          ).map(({ giaTri, nhan }) => (
            <button
              key={giaTri}
              type="button"
              role="tab"
              aria-selected={ky === giaTri}
              onClick={() => doiKy(giaTri)}
              className={`h-touch-min rounded-full font-label text-label-md transition-colors ${
                ky === giaTri ? "bg-primary text-on-primary" : "text-on-surface-variant"
              }`}
            >
              {nhan}
            </button>
          ))}
        </div>

        <p className="font-label text-label-md text-on-surface-variant text-center -mt-sm">{nhanKy}</p>

        {/* 2 KPI */}
        <section className="grid grid-cols-2 gap-md" aria-label="Chỉ số thu chi">
          <article className="bg-surface rounded-card p-lg shadow-[0_4px_20px_rgba(29,26,35,0.05)] flex flex-col gap-sm">
            <span className="w-10 h-10 rounded-full bg-success-container text-on-success-container flex items-center justify-center">
              <TrendingDown className="size-5" />
            </span>
            <span className="font-body text-body-sm text-on-surface-variant">Tổng thu</span>
            <p className="font-display text-headline-md text-on-surface tabular-nums">{formatTien(tongThu)}</p>
          </article>
          <article className="bg-surface rounded-card p-lg shadow-[0_4px_20px_rgba(29,26,35,0.05)] flex flex-col gap-sm">
            <span className="w-10 h-10 rounded-full bg-error-container text-on-error-container flex items-center justify-center">
              <TrendingUp className="size-5" />
            </span>
            <span className="font-body text-body-sm text-on-surface-variant">Tổng chi</span>
            <p className="font-display text-headline-md text-on-surface tabular-nums">{formatTien(tongChi)}</p>
          </article>
        </section>

        {/* Cơ cấu chi tiêu */}
        {ky !== "year" && (
          <article className="bg-surface rounded-card p-lg shadow-[0_4px_20px_rgba(29,26,35,0.05)] flex flex-col gap-md">
            <h2 className="font-headline text-title-md text-on-surface">Cơ cấu chi tiêu</h2>

            {categoryExpenses.length === 0 ? (
              <p className="font-body text-body-sm text-on-surface-variant text-center py-lg">Chưa có dữ liệu chi tiêu</p>
            ) : (
              <>
                <div className="flex h-3 rounded-full overflow-hidden bg-surface-container">
                  {categoryExpenses.map((c, i) => (
                    <div
                      key={c.categoryId}
                      className={`${MAU_DOT[i % MAU_DOT.length]}`}
                      style={{ width: `${(c.amount / Math.max(1, tongChi)) * 100}%` }}
                    />
                  ))}
                </div>
                <ul className="flex flex-col gap-sm">
                  {categoryExpenses.slice(0, 6).map((c, i) => (
                    <li key={c.categoryId} className="flex items-center justify-between gap-sm">
                      <span className="inline-flex items-center gap-sm font-body text-body-sm text-on-surface min-w-0">
                        <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${MAU_DOT[i % MAU_DOT.length]}`} />
                        <span className="truncate">{c.categoryName}</span>
                      </span>
                      <span className="font-body text-body-sm tabular-nums text-on-surface-variant shrink-0">
                        {c.percentage.toFixed(0)}% · {formatTien(c.amount)}
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </article>
        )}

        {/* Tỷ lệ tiết kiệm 6 tháng */}
        <article className="bg-surface rounded-card p-lg shadow-[0_4px_20px_rgba(29,26,35,0.05)] flex flex-col gap-md">
          <header className="flex items-center justify-between gap-sm">
            <h2 className="font-headline text-title-md text-on-surface">Tỷ lệ tiết kiệm 6 tháng</h2>
            <span className="px-md py-xs rounded-full bg-secondary-container text-on-secondary-container font-label text-label-sm tabular-nums">
              {tyLeTietKiem}%
            </span>
          </header>

          {sauThang.length === 0 ? (
            <p className="font-body text-body-sm text-on-surface-variant text-center py-lg">Chưa có dữ liệu</p>
          ) : (
            <ul className="flex flex-col gap-md">
              {sauThang.map((thang) => {
                const tyLe = thang.income > 0 ? Math.max(0, Math.round(((thang.income - thang.expense) / thang.income) * 100)) : 0;
                return (
                  <li key={thang.month} className="flex flex-col gap-xs">
                    <div className="flex items-center justify-between gap-sm">
                      <span className="font-label text-label-md text-on-surface">{thang.month}</span>
                      <span className="font-label text-label-md text-on-surface-variant tabular-nums">{tyLe}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-surface-container overflow-hidden">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${tyLe}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </article>
      </main>

      <ThanhTabDuoi />
    </KhungUngDung>
  );
};

export default BaoCao;
