import { useState } from "react";
import { ArrowLeftRight, Pencil, Trash2 } from "lucide-react";
import HopThoai from "@/components/chung/HopThoai";
import HopChinhSuaGiaoDich from "@/components/giao-dich/HopChinhSuaGiaoDich";
import { useTransactionStore } from "@/stores/useTransactionStore";
import { formatTien, iconDanhMuc, thongTinLoaiGiaoDich } from "@/lib/tienIch";
import type { Transaction } from "@/types/transaction";

const chuoiNgay = (d: string) =>
  new Date(d).toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

interface Props {
  giaoDich: Transaction | null;
  dong: () => void;
}

const HopChiTietGiaoDich = ({ giaoDich, dong }: Props) => {
  const { deleteTransaction, submitting } = useTransactionStore();
  const [moSua, setMoSua] = useState(false);
  const [xacNhanXoa, setXacNhanXoa] = useState(false);

  const tt = giaoDich ? thongTinLoaiGiaoDich(giaoDich.type) : thongTinLoaiGiaoDich("EXPENSE");
  const laChuyenKhoan = giaoDich?.type === "TRANSFER";

  const xuLyXoa = async () => {
    if (!giaoDich) return;
    const ok = await deleteTransaction(giaoDich.id);
    if (ok) {
      setXacNhanXoa(false);
      dong();
    }
  };

  if (!giaoDich) return null;

  return (
    <>
      <HopThoai mo={!!giaoDich && !moSua} dong={dong} tieuDe="Chi tiết giao dịch">
        <div className="flex flex-col gap-md">
          <div className="flex items-center justify-between gap-sm">
            <div className="flex items-center gap-md">
              <span className={`w-12 h-12 rounded-full flex items-center justify-center ${tt.mauNen}`}>
                {laChuyenKhoan ? <ArrowLeftRight className="size-6" /> : iconDanhMuc(giaoDich.categoryIcon, "size-6")}
              </span>
              <div>
                <p className="font-title text-title-md text-on-surface">
                  {laChuyenKhoan ? "Chuyển tiền" : giaoDich.categoryName || (giaoDich.type === "INCOME" ? "Thu nhập" : "Chi tiêu")}
                </p>
                <span className="font-body text-body-sm text-on-surface-variant">{chuoiNgay(giaoDich.transactionDate)}</span>
              </div>
            </div>
          </div>

          <p className={`font-display text-display-sm text-center py-sm ${tt.mauChu} tabular-nums`}>
            {tt.dau}
            {formatTien(giaoDich.amount)}
          </p>

          <div className="grid grid-cols-2 gap-sm bg-background rounded-DEFAULT p-md">
            <div className="flex flex-col gap-xs">
              <span className="font-label text-label-sm text-on-surface-variant">Ví thanh toán</span>
              <span className="font-label text-label-md text-on-surface">{giaoDich.walletName}</span>
            </div>
            <div className="flex flex-col gap-xs">
              <span className="font-label text-label-sm text-on-surface-variant">
                {laChuyenKhoan ? "Ví nhận" : "Danh mục"}
              </span>
              <span className="font-label text-label-md text-on-surface">
                {laChuyenKhoan ? giaoDich.destinationWalletName ?? "—" : giaoDich.categoryName ?? "—"}
              </span>
            </div>
            <div className="flex flex-col gap-xs">
              <span className="font-label text-label-sm text-on-surface-variant">Số dư sau giao dịch</span>
              <span className="font-label text-label-md text-on-surface tabular-nums">{formatTien(giaoDich.balanceAfter)}</span>
            </div>
          </div>

          {giaoDich.note && (
            <div className="flex flex-col gap-xs">
              <span className="font-label text-label-sm text-on-surface-variant">Ghi chú</span>
              <p className="font-body text-body-md text-on-surface bg-background rounded-DEFAULT p-md">{giaoDich.note}</p>
            </div>
          )}

          {giaoDich.imageUrl && (
            <div className="flex flex-col gap-xs">
              <span className="font-label text-label-sm text-on-surface-variant">Hóa đơn</span>
              <img src={giaoDich.imageUrl} alt="Hóa đơn" className="rounded-DEFAULT border border-outline-variant max-h-56 object-contain bg-background" />
            </div>
          )}

          {xacNhanXoa ? (
            <div className="flex flex-col gap-sm p-md rounded-DEFAULT bg-error-container">
              <p className="font-label text-label-md text-on-error-container">Chuyển giao dịch vào thùng rác và hoàn trả số dư?</p>
              <div className="flex items-center gap-sm">
                <button
                  type="button"
                  onClick={() => setXacNhanXoa(false)}
                  className="h-touch-min flex-1 rounded-full bg-surface text-on-surface font-label text-label-md"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={xuLyXoa}
                  className="h-touch-min flex-1 rounded-full bg-error text-on-error font-label text-label-md"
                >
                  Xác nhận xóa
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-sm pt-xs">
              <button
                type="button"
                onClick={() => setMoSua(true)}
                className="h-touch-min flex-1 rounded-full bg-secondary-container text-on-secondary-container font-label text-label-md inline-flex items-center justify-center gap-xs"
              >
                <Pencil className="size-4" />
                Sửa
              </button>
              <button
                type="button"
                onClick={() => setXacNhanXoa(true)}
                className="h-touch-min flex-1 rounded-full bg-error-container text-on-error-container font-label text-label-md inline-flex items-center justify-center gap-xs"
              >
                <Trash2 className="size-4" />
                Xóa
              </button>
            </div>
          )}
        </div>
      </HopThoai>

      <HopChinhSuaGiaoDich
        giaoDich={moSua ? giaoDich : null}
        dong={() => setMoSua(false)}
        daLuu={() => {
          setMoSua(false);
          dong();
        }}
      />
    </>
  );
};

export default HopChiTietGiaoDich;