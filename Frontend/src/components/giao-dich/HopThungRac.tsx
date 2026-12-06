import { useEffect, useState } from "react";
import { RotateCcw, Trash2 } from "lucide-react";
import HopThoai from "@/components/chung/HopThoai";
import { useTransactionStore } from "@/stores/useTransactionStore";
import { formatTien, thongTinLoaiGiaoDich } from "@/lib/tienIch";
import type { Transaction } from "@/types/transaction";

const chuoiNgay = (d: string) =>
  new Date(d).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });

interface Props {
  mo: boolean;
  dong: () => void;
}

const HopThungRac = ({ mo, dong }: Props) => {
  const { trashTransactions, fetchTrashTransactions, restoreTransaction, permanentDeleteTransaction, submitting } =
    useTransactionStore();
  const [xacNhan, setXacNhan] = useState<{ gd: Transaction; kieu: "restore" | "delete" } | null>(null);

  useEffect(() => {
    if (mo) fetchTrashTransactions();
  }, [mo, fetchTrashTransactions]);

  const xuLyXacNhan = async () => {
    if (!xacNhan) return;
    const ok =
      xacNhan.kieu === "restore"
        ? await restoreTransaction(xacNhan.gd.id)
        : await permanentDeleteTransaction(xacNhan.gd.id);
    if (ok) setXacNhan(null);
  };

  return (
    <HopThoai mo={mo} dong={dong} tieuDe="Thùng rác" moTa="Giao dịch đã xóa được giữ ở đây trước khi xóa vĩnh viễn">
      {trashTransactions.length === 0 ? (
        <p className="font-body text-body-sm text-on-surface-variant text-center py-lg">Thùng rác trống</p>
      ) : (
        <ul className="flex flex-col divide-y divide-outline-variant">
          {trashTransactions.map((gd) => {
            const tt = thongTinLoaiGiaoDich(gd.type);
            return (
              <li key={gd.id} className="py-md first:pt-0 last:pb-0 flex items-center justify-between gap-md">
                <div className="min-w-0">
                  <p className="font-title text-title-sm text-on-surface truncate">
                    {gd.categoryName || (gd.type === "INCOME" ? "Thu nhập" : "Chi tiêu")}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    {chuoiNgay(gd.transactionDate)} · {gd.walletName}
                  </p>
                </div>
                <div className="flex items-center gap-xs shrink-0">
                  <span className={`font-display text-title-sm tabular-nums ${tt.mauChu}`}>
                    {tt.dau}
                    {formatTien(gd.amount)}
                  </span>
                  <button
                    type="button"
                    aria-label="Khôi phục"
                    disabled={submitting}
                    onClick={() => setXacNhan({ gd, kieu: "restore" })}
                    className="w-9 h-9 rounded-full bg-success-container text-on-success-container inline-flex items-center justify-center"
                  >
                    <RotateCcw className="size-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Xóa vĩnh viễn"
                    disabled={submitting}
                    onClick={() => setXacNhan({ gd, kieu: "delete" })}
                    className="w-9 h-9 rounded-full bg-error-container text-on-error-container inline-flex items-center justify-center"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {xacNhan && (
        <div className="flex flex-col gap-sm p-md rounded-DEFAULT bg-error-container">
          <p className="font-label text-label-md text-on-error-container">
            {xacNhan.kieu === "restore"
              ? "Khôi phục giao dịch này về danh sách?"
              : "Xóa vĩnh viễn giao dịch này? Không thể hoàn tác."}
          </p>
          <div className="flex items-center gap-sm">
            <button
              type="button"
              onClick={() => setXacNhan(null)}
              className="h-touch-min flex-1 rounded-full bg-surface text-on-surface font-label text-label-md"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={xuLyXacNhan}
              className="h-touch-min flex-1 rounded-full bg-error text-on-error font-label text-label-md"
            >
              Xác nhận
            </button>
          </div>
        </div>
      )}
    </HopThoai>
  );
};

export default HopThungRac;
