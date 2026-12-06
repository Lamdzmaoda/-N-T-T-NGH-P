import { useEffect } from "react";
import { Link } from "react-router";
import { PiggyBank, ChartPie, ReceiptText, Wallet, TrendingDown, TrendingUp, ShieldCheck } from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore";
import { useWalletStore } from "@/stores/useWalletStore";
import { useAnalyticsStore } from "@/stores/useAnalyticsStore";
import NganKeoThongBao from "@/components/bo-cuc/NganKeoThongBao";
import KhungUngDung from "@/components/bo-cuc/KhungUngDung";
import ThanhTabDuoi from "@/components/bo-cuc/ThanhTabDuoi";
import { chaoTheoGio, chuCaiDau, formatTien, formatTienGon, ngayHomNay } from "@/lib/tienIch";

const MAU_DOT = ["bg-primary", "bg-success", "bg-tertiary", "bg-secondary", "bg-error"];

const TongQuan = () => {
  const { user } = useAuthStore();
  const { totalBalance, wallets, fetchTotalBalance, fetchMyWallets } = useWalletStore();
  const { summary, cashFlow, categoryExpenses, fetchDashboardSummary, fetchCashFlow, fetchCategoryExpenses } = useAnalyticsStore();

  useEffect(() => {
    const homNay = new Date();
    fetchTotalBalance();
    fetchMyWallets();
    fetchDashboardSummary(homNay.getMonth() + 1, homNay.getFullYear());
    fetchCashFlow(homNay.getFullYear());
    fetchCategoryExpenses(undefined, homNay.getMonth() + 1, homNay.getFullYear());
  }, [fetchTotalBalance, fetchMyWallets, fetchDashboardSummary, fetchCashFlow, fetchCategoryExpenses]);

  const sauThangGanNhat = cashFlow.slice(-6);
  const lonNhat = Math.max(
    1,
    ...sauThangGanNhat.flatMap((t) => [t.income, t.expense]),
  );

  const tangTruong =
    summary?.netWorthGrowthRate != null && summary.netWorthGrowthRate !== 0
      ? `${summary.netWorthGrowthRate > 0 ? "↑ +" : "↓ "}${summary.netWorthGrowthRate.toFixed(1).replace(".", ",")}% so với tháng trước`
      : "Cập nhật liên tục theo số dư ví";

  return (
    <KhungUngDung>
      {/* Header chào + chuông */}
      <header className="px-lg pt-xl pb-md flex items-center justify-between gap-md">
        <div className="flex items-center gap-md min-w-0">
          <Link
            to="/profile"
            aria-label="Thông tin cá nhân"
            className="w-11 h-11 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center font-headline text-title-md shrink-0"
          >
            <span>{chuCaiDau(user?.full_name)}</span>
          </Link>
          <div className="flex flex-col min-w-0">
            <h1 className="font-headline text-title-md text-on-surface truncate">
              {chaoTheoGio()}, {user?.full_name?.split(" ").pop() || "bạn"}
            </h1>
            <span className="font-body text-body-sm text-on-surface-variant capitalize">{ngayHomNay()}</span>
          </div>
        </div>
        <NganKeoThongBao />
      </header>

      <main className="px-lg flex flex-col gap-xl">
        {/* Hero: Tổng tài sản */}
        <section aria-label="Tổng tài sản" className="the-hero flex flex-col gap-md">
          <div className="flex items-center justify-between gap-sm">
            <span className="font-label text-label-md text-on-primary-container">Tổng tài sản</span>
            <span className="px-md py-xs rounded-full bg-surface/15 text-on-primary font-label text-label-sm">
              {totalBalance?.totalWallets ?? wallets.length} ví
            </span>
          </div>
          <p className="font-display text-display-lg text-on-primary tabular-nums">
            {formatTien(totalBalance?.totalBalance ?? 0)}
          </p>
          <span className="font-label text-label-md text-on-primary-container tabular-nums">{tangTruong}</span>
        </section>

        {/* Ô chức năng nhanh */}
        <section aria-label="Chức năng nhanh" className="bg-surface rounded-card p-md shadow-[0_4px_20px_rgba(29,26,35,0.05)] grid grid-cols-4 gap-xs">
          {[
            { den: "/tiet-kiem", nhan: "Tiết kiệm", icon: PiggyBank, lop: "bg-secondary-container text-primary" },
            { den: "/ngan-sach", nhan: "Ngân sách", icon: ChartPie, lop: "bg-secondary-container text-primary" },
            { den: "/so-no", nhan: "Sổ nợ", icon: ReceiptText, lop: "bg-tertiary-container text-on-tertiary-container" },
            { den: "/wallets", nhan: "Ví chủ", icon: Wallet, lop: "bg-success-container text-on-success-container" },
          ].map(({ den, nhan, icon: Icon, lop }) => (
            <Link
              key={den}
              to={den}
              className="flex flex-col items-center gap-xs py-xs min-h-touch-min justify-center rounded-sm transition-transform duration-press ease-press active:scale-[0.97]"
            >
              <span className={`w-11 h-11 rounded-full flex items-center justify-center ${lop}`}>
                <Icon className="size-[22px]" />
              </span>
              <span className="font-label text-label-sm text-on-surface text-center">{nhan}</span>
            </Link>
          ))}
        </section>

        {/* 3 thẻ chỉ số */}
        <section className="grid grid-cols-2 gap-md items-stretch" aria-label="Chỉ số tài chính tháng này">
          <article className="bg-surface rounded-card p-lg shadow-[0_4px_20px_rgba(29,26,35,0.05)] flex flex-col justify-between gap-sm h-full">
            <span className="w-10 h-10 rounded-full bg-success-container text-on-success-container flex items-center justify-center">
              <TrendingDown className="size-5" />
            </span>
            <div className="flex flex-col gap-xs">
              <span className="font-body text-body-sm text-on-surface-variant">Thu nhập tháng này</span>
              <p className="font-display text-headline-md text-on-surface tabular-nums">
                {formatTien(summary?.totalIncome ?? 0)}
              </p>
              <span className="font-label text-label-sm text-success tabular-nums">
                {summary?.incomeGrowthRate != null && summary.incomeGrowthRate !== 0
                  ? `↑ +${summary.incomeGrowthRate.toFixed(1).replace(".", ",")}%`
                  : "—"}
              </span>
            </div>
          </article>

          <article className="bg-surface rounded-card p-lg shadow-[0_4px_20px_rgba(29,26,35,0.05)] flex flex-col justify-between gap-sm h-full">
            <span className="w-10 h-10 rounded-full bg-error-container text-on-error-container flex items-center justify-center">
              <TrendingUp className="size-5" />
            </span>
            <div className="flex flex-col gap-xs">
              <span className="font-body text-body-sm text-on-surface-variant">Chi tiêu tháng này</span>
              <p className="font-display text-headline-md text-on-surface tabular-nums">
                {formatTien(summary?.totalExpense ?? 0)}
              </p>
              <span className="font-label text-label-sm text-error tabular-nums">
                {summary?.expenseGrowthRate != null && summary.expenseGrowthRate !== 0
                  ? `↑ +${summary.expenseGrowthRate.toFixed(1).replace(".", ",")}%`
                  : "—"}
              </span>
            </div>
          </article>

          <article className="col-span-2 bg-surface rounded-card p-lg shadow-[0_4px_20px_rgba(29,26,35,0.05)] flex items-center justify-between gap-md">
            <div className="flex items-center gap-md">
              <span className="w-10 h-10 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
                <ShieldCheck className="size-5" />
              </span>
              <div>
                <span className="font-body text-body-sm text-on-surface-variant">Tiết kiệm tháng này</span>
                <p className="font-display text-headline-md text-on-surface tabular-nums">
                  {formatTien(summary?.totalSavings ?? 0)}
                </p>
              </div>
            </div>
            <span className="px-md py-xs rounded-full bg-secondary-container text-on-secondary-container font-label text-label-sm tabular-nums">
              {(summary?.totalIncome ?? 0) > 0
                ? `${Math.max(0, Math.round(((summary?.totalSavings ?? 0) / summary!.totalIncome) * 100))}%`
                : "0%"}
            </span>
          </article>
        </section>

        {/* Dòng tiền 6 tháng */}
        <article className="bg-surface rounded-card p-lg shadow-[0_4px_20px_rgba(29,26,35,0.05)] flex flex-col gap-md">
          <header className="flex items-center justify-between gap-sm">
            <h2 className="font-headline text-title-md text-on-surface">Dòng tiền</h2>
            <div className="flex items-center gap-md">
              <span className="inline-flex items-center gap-xs font-label text-label-sm text-on-surface-variant">
                <span className="w-2.5 h-2.5 rounded-full bg-primary" />Thu
              </span>
              <span className="inline-flex items-center gap-xs font-label text-label-sm text-on-surface-variant">
                <span className="w-2.5 h-2.5 rounded-full bg-tertiary" />Chi
              </span>
            </div>
          </header>

          {sauThangGanNhat.length === 0 ? (
            <p className="font-body text-body-sm text-on-surface-variant text-center py-lg">
              Chưa có dữ liệu dòng tiền
            </p>
          ) : (
            <div className="grid grid-cols-6 gap-sm items-end h-28 pt-sm" aria-label="Biểu đồ dòng tiền 6 tháng">
              {sauThangGanNhat.map((thang, i) => {
                const laThangCuoi = i === sauThangGanNhat.length - 1;
                return (
                  <div key={thang.month} className="flex flex-col items-center gap-xs h-full justify-end">
                    <div className="flex items-end gap-1 h-20">
                      <div
                        className="w-2.5 rounded-full bg-primary"
                        style={{ height: `${Math.max(8, (thang.income / lonNhat) * 100)}%` }}
                      />
                      <div
                        className="w-2.5 rounded-full bg-tertiary"
                        style={{ height: `${Math.max(8, (thang.expense / lonNhat) * 100)}%` }}
                      />
                    </div>
                    <span
                      className={`font-label text-label-sm tabular-nums ${
                        laThangCuoi ? "text-primary" : "text-on-surface-variant"
                      }`}
                    >
                      {thang.month}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </article>

        {/* Cơ cấu chi tiêu */}
        <article className="bg-surface rounded-card p-lg shadow-[0_4px_20px_rgba(29,26,35,0.05)] flex flex-col gap-md">
          <header className="flex items-center justify-between">
            <h2 className="font-headline text-title-md text-on-surface">Cơ cấu chi tiêu</h2>
            <span className="font-label text-label-md text-on-surface-variant tabular-nums">
              Tổng chi: {formatTienGon(summary?.totalExpense ?? 0)}
            </span>
          </header>

          {categoryExpenses.length === 0 ? (
            <p className="font-body text-body-sm text-on-surface-variant text-center py-lg">
              Chưa có dữ liệu chi tiêu
            </p>
          ) : (
            <ul className="flex flex-col gap-sm">
              {categoryExpenses.slice(0, 5).map((nhom, i) => (
                <li key={nhom.categoryId} className="flex items-center justify-between gap-sm font-body text-body-sm">
                  <span className="inline-flex items-center gap-sm text-on-surface min-w-0">
                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${MAU_DOT[i % MAU_DOT.length]}`} />
                    <span className="truncate">{nhom.categoryName}</span>
                  </span>
                  <span className="tabular-nums text-on-surface-variant shrink-0">
                    {nhom.percentage.toFixed(0)}% ·{" "}
                    <strong className="text-on-surface font-semibold">{formatTien(nhom.amount)}</strong>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </article>
      </main>

      <ThanhTabDuoi />
    </KhungUngDung>
  );
};

export default TongQuan;
