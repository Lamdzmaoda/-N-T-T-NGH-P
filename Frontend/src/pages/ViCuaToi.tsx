import { useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useWalletStore } from "@/stores/useWalletStore";
import type { Wallet } from "@/types/wallet";
import KhungUngDung from "@/components/bo-cuc/KhungUngDung";
import ThanhTabDuoi from "@/components/bo-cuc/ThanhTabDuoi";
import ThanhTieuDe from "@/components/bo-cuc/ThanhTieuDe";
import HopThoai from "@/components/chung/HopThoai";
import HopThemVi from "@/components/vi/HopThemVi";
import HopChinhSuaVi from "@/components/vi/HopChinhSuaVi";
import { formatTien, thongTinLoaiVi } from "@/lib/tienIch";

const ViCuaToi = () => {
  const { wallets, totalBalance, fetchMyWallets, fetchTotalBalance, toggleIncludeInTotal, deleteWallet } =
    useWalletStore();

  const [moThem, setMoThem] = useState(false);
  const [viSua, setViSua] = useState<Wallet | null>(null);
  const [viXoa, setViXoa] = useState<Wallet | null>(null);

  useEffect(() => {
    fetchMyWallets();
    fetchTotalBalance();
  }, [fetchMyWallets, fetchTotalBalance]);

  const xuLyXoa = async () => {
    if (!viXoa) return;
    const ok = await deleteWallet(viXoa.id);
    if (ok) setViXoa(null);
  };

  return (
    <KhungUngDung>
      <ThanhTieuDe tieuDe="Ví của tôi" quayLai />

      <main className="px-lg flex flex-col gap-xl">
        {/* Hero tổng số dư */}
        <section aria-label="Tổng số dư" className="the-hero flex flex-col gap-md">
          <div className="flex items-center justify-between gap-sm">
            <span className="font-label text-label-md text-on-primary-container">Tổng số dư</span>
            <span className="px-md py-xs rounded-full bg-surface/15 text-on-primary font-label text-label-sm tabular-nums">
              {totalBalance?.totalWallets ?? wallets.length} ví
            </span>
          </div>
          <p className="font-display text-display-lg text-on-primary tabular-nums">
            {formatTien(totalBalance?.totalBalance ?? 0)}
          </p>
          <span className="font-body text-body-sm text-on-primary-container">
            Chỉ gồm các ví được tính vào tổng tài sản
          </span>
        </section>

        {/* Danh sách ví */}
        <section className="flex flex-col gap-md" aria-label="Danh sách ví">
          {wallets.length === 0 && (
            <p className="font-body text-body-sm text-on-surface-variant text-center py-lg">
              Chưa có ví nào. Bấm “Thêm ví” để bắt đầu!
            </p>
          )}

          {wallets.map((vi) => {
            const tt = thongTinLoaiVi(vi.type);
            const Icon = tt.icon;
            return (
              <article
                key={vi.id}
                className="bg-surface rounded-card p-lg shadow-[0_4px_20px_rgba(29,26,35,0.05)] flex flex-col gap-md"
              >
                <div className="flex items-center justify-between gap-sm">
                  <div className="flex items-center gap-md min-w-0">
                    <span className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${tt.lop}`}>
                      <Icon className="size-5" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="font-title text-title-sm text-on-surface truncate">{vi.name}</h2>
                      <span className="font-body text-body-sm text-on-surface-variant">{tt.nhan}</span>
                    </div>
                  </div>
                  <span className="font-display text-headline-md text-on-surface tabular-nums shrink-0">
                    {formatTien(vi.balance)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-sm">
                  <button
                    type="button"
                    onClick={() => toggleIncludeInTotal(vi)}
                    className={`px-md py-xs rounded-full font-label text-label-sm transition-transform duration-press ease-press active:scale-[0.97] ${
                      vi.includeInTotal
                        ? "bg-success-container text-on-success-container"
                        : "bg-surface-container text-on-surface-variant"
                    }`}
                  >
                    {vi.includeInTotal ? "Tính vào tổng" : "Không tính vào tổng"}
                  </button>
                  <div className="flex items-center gap-xs">
                    <button
                      type="button"
                      aria-label={`Chỉnh sửa ví ${vi.name}`}
                      onClick={() => setViSua(vi)}
                      className="w-9 h-9 rounded-full bg-surface-container text-on-surface-variant inline-flex items-center justify-center transition-transform duration-press ease-press active:scale-[0.97]"
                    >
                      <Pencil className="size-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Xóa ví ${vi.name}`}
                      onClick={() => setViXoa(vi)}
                      className="w-9 h-9 rounded-full bg-error-container text-on-error-container inline-flex items-center justify-center transition-transform duration-press ease-press active:scale-[0.97]"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>

        <button
          type="button"
          onClick={() => setMoThem(true)}
          className="the-nut-chinh w-full inline-flex items-center justify-center gap-xs"
        >
          <Plus className="size-5" />
          <span>Thêm ví</span>
        </button>
      </main>

      <HopThemVi mo={moThem} dong={() => setMoThem(false)} />
      <HopChinhSuaVi vi={viSua} dong={() => setViSua(null)} />

      {/* Xác nhận xóa ví */}
      <HopThoai mo={!!viXoa} dong={() => setViXoa(null)} tieuDe="Xóa ví">
        <div className="flex flex-col gap-lg">
          <p className="font-body text-body-md text-on-surface-variant">
            Bạn có chắc muốn xóa ví <strong className="text-on-surface">{viXoa?.name}</strong>? Dữ liệu giao dịch liên
            quan đến ví này có thể bị ảnh hưởng.
          </p>
          <div className="flex items-center gap-sm">
            <button
              type="button"
              onClick={() => setViXoa(null)}
              className="h-touch-min flex-1 rounded-full bg-surface-container text-on-surface-variant font-label text-label-md"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={xuLyXoa}
              className="h-touch-min flex-1 rounded-full bg-error text-on-error font-label text-label-md"
            >
              Xóa ví
            </button>
          </div>
        </div>
      </HopThoai>

      <ThanhTabDuoi />
    </KhungUngDung>
  );
};

export default ViCuaToi;
