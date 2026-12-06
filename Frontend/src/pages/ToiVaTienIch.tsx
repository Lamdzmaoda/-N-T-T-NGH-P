import { Link, useNavigate } from "react-router";
import { BarChart3, ChevronRight, PiggyBank, ReceiptText, Sparkles, Target } from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore";
import KhungUngDung from "@/components/bo-cuc/KhungUngDung";
import ThanhTabDuoi from "@/components/bo-cuc/ThanhTabDuoi";
import ThanhTieuDe from "@/components/bo-cuc/ThanhTieuDe";
import { chuCaiDau } from "@/lib/tienIch";

const ToiVaTienIch = () => {
  const { user, signOut } = useAuthStore();
  const navigate = useNavigate();

  const dangXuat = async () => {
    await signOut();
    navigate("/signin", { replace: true });
  };

  return (
    <KhungUngDung>
      <ThanhTieuDe tieuDe="Tôi & Tiện ích" />

      <main className="px-lg flex flex-col gap-xl">
        {/* Thẻ hồ sơ */}
        <Link
          to="/profile"
          className="bg-surface rounded-card p-lg shadow-[0_4px_20px_rgba(29,26,35,0.05)] flex items-center justify-between gap-md transition-transform duration-press ease-press active:scale-[0.98]"
        >
          <div className="flex items-center gap-md min-w-0">
            <div className="w-11 h-11 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center font-headline text-title-md shrink-0">
              <span>{chuCaiDau(user?.full_name)}</span>
            </div>
            <div className="min-w-0">
              <h2 className="font-headline text-title-md text-on-surface truncate">{user?.full_name || user?.username || "Người dùng"}</h2>
              <p className="font-body text-body-sm text-on-surface-variant truncate">{user?.email}</p>
            </div>
          </div>
          <ChevronRight className="size-5 text-on-surface-variant shrink-0" />
        </Link>

        {/* Mẹo tài chính */}
        <article className="bg-surface-container rounded-card p-lg flex flex-col gap-sm">
          <div className="flex items-center gap-sm text-primary">
            <Sparkles className="size-5" />
            <h3 className="font-title text-title-sm">Mẹo tài chính</h3>
          </div>
          <p className="font-body text-body-sm text-on-surface">
            Duy trì ghi chép đều đặn mỗi ngày giúp bạn hiểu rõ dòng tiền và tiết kiệm hiệu quả hơn!
          </p>
          <Link to="/bao-cao" className="font-label text-label-md text-primary w-fit">
            Xem phân tích &gt;
          </Link>
        </article>

        {/* KẾ HOẠCH & PHÂN TÍCH */}
        <section className="flex flex-col gap-sm" aria-label="Kế hoạch và phân tích">
          <h2 className="font-label text-label-md text-on-surface-variant px-xs">KẾ HOẠCH &amp; PHÂN TÍCH</h2>
          <div className="bg-surface rounded-card p-lg shadow-[0_4px_20px_rgba(29,26,35,0.05)] flex flex-col divide-y divide-outline-variant">
            <Link to="/tro-ly-ai" className="pb-md flex items-center justify-between gap-md min-h-touch-min">
              <div className="flex items-center gap-md min-w-0">
                <span className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0">
                  <Sparkles className="size-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-title text-title-sm text-on-surface truncate">Trợ lý PFT AI</p>
                  <p className="font-body text-body-sm text-on-surface-variant truncate">Quét hóa đơn &amp; cố vấn</p>
                </div>
              </div>
              <span className="px-sm py-xs rounded-full bg-secondary-container text-on-secondary-container font-label text-label-sm">AI</span>
            </Link>

            <Link to="/ngan-sach" className="py-md flex items-center justify-between gap-md min-h-touch-min">
              <div className="flex items-center gap-md">
                <span className="w-10 h-10 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
                  <Target className="size-5" />
                </span>
                <span className="font-title text-title-sm text-on-surface">Ngân sách</span>
              </div>
              <ChevronRight className="size-5 text-on-surface-variant" />
            </Link>

            <Link to="/tiet-kiem" className="py-md flex items-center justify-between gap-md min-h-touch-min">
              <div className="flex items-center gap-md">
                <span className="w-10 h-10 rounded-full bg-success-container text-on-success-container flex items-center justify-center shrink-0">
                  <PiggyBank className="size-5" />
                </span>
                <span className="font-title text-title-sm text-on-surface">Tiết kiệm</span>
              </div>
              <ChevronRight className="size-5 text-on-surface-variant" />
            </Link>

            <Link to="/so-no" className="py-md flex items-center justify-between gap-md min-h-touch-min">
              <div className="flex items-center gap-md">
                <span className="w-10 h-10 rounded-full bg-tertiary-container text-on-tertiary-container flex items-center justify-center shrink-0">
                  <ReceiptText className="size-5" />
                </span>
                <span className="font-title text-title-sm text-on-surface">Sổ nợ</span>
              </div>
              <ChevronRight className="size-5 text-on-surface-variant" />
            </Link>

            <Link to="/bao-cao" className="pt-md flex items-center justify-between gap-md min-h-touch-min">
              <div className="flex items-center gap-md">
                <span className="w-10 h-10 rounded-full bg-tertiary-container text-on-tertiary-container flex items-center justify-center shrink-0">
                  <BarChart3 className="size-5" />
                </span>
                <span className="font-title text-title-sm text-on-surface">Báo cáo</span>
              </div>
              <ChevronRight className="size-5 text-on-surface-variant" />
            </Link>
          </div>
        </section>

        {/* Đăng xuất */}
        <button
          type="button"
          onClick={dangXuat}
          className="w-full h-touch-min inline-flex items-center justify-center bg-error-container text-on-error-container rounded-full px-xl font-label text-label-lg transition-transform duration-press ease-press active:scale-[0.97]"
        >
          Đăng xuất
        </button>
      </main>

      <ThanhTabDuoi />
    </KhungUngDung>
  );
};

export default ToiVaTienIch;
