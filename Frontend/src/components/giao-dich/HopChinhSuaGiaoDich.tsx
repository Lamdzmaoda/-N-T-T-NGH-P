import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import HopThoai from "@/components/chung/HopThoai";
import { Truong, lopNhap } from "@/components/chung/TruongNhap";
import { useWalletStore } from "@/stores/useWalletStore";
import { useCategoryStore } from "@/stores/useCategoryStore";
import { useTransactionStore } from "@/stores/useTransactionStore";
import { transactionService } from "@/services/transactionService";
import type { Transaction } from "@/types/transaction";

const schema = z
  .object({
    amount: z.number({ message: "Vui lòng nhập số tiền hợp lệ" }).gt(0, "Số tiền phải lớn hơn 0"),
    walletId: z.string(),
    destinationWalletId: z.string(),
    categoryId: z.string(),
    transactionDate: z.string().min(1, "Vui lòng chọn thời gian"),
    note: z.string().max(255, "Ghi chú tối đa 255 ký tự"),
    imageUrl: z.string(),
  })
  .superRefine((data, ctx) => {
    if (!data.walletId) {
      ctx.addIssue({ code: "custom", path: ["walletId"], message: "Vui lòng chọn ví" });
    }
  });

type GiaTri = z.infer<typeof schema>;

interface Props {
  giaoDich: Transaction | null;
  dong: () => void;
  daLuu?: () => void;
}

const HopChinhSuaGiaoDich = ({ giaoDich, dong, daLuu }: Props) => {
  const { wallets, fetchMyWallets } = useWalletStore();
  const { categories, fetchAllCategories } = useCategoryStore();
  const { updateTransaction, updateTransfer, submitting } = useTransactionStore();

  const fileRef = useRef<HTMLInputElement>(null);
  const [dangTaiAnh, setDangTaiAnh] = useState(false);

  const laChuyenKhoan = giaoDich?.type === "TRANSFER";

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<GiaTri>({
    resolver: zodResolver(schema),
    defaultValues: {
      amount: 0,
      walletId: "",
      destinationWalletId: "",
      categoryId: "",
      transactionDate: "",
      note: "",
      imageUrl: "",
    },
  });

  const anhHienTai = watch("imageUrl");

  useEffect(() => {
    if (!giaoDich) return;
    fetchMyWallets();
    fetchAllCategories();
    reset({
      amount: giaoDich.amount,
      walletId: giaoDich.walletId,
      destinationWalletId: giaoDich.destinationWalletId ?? "",
      categoryId: giaoDich.categoryId ?? "",
      transactionDate: (giaoDich.transactionDate ?? "").slice(0, 16),
      note: giaoDich.note ?? "",
      imageUrl: giaoDich.imageUrl ?? "",
    });
  }, [giaoDich, reset, fetchMyWallets, fetchAllCategories]);

  const danhMucLoc = categories.filter((c) => c.type === giaoDich?.type);

  const taiAnh = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const tep = e.target.files?.[0];
    if (!tep) return;
    try {
      setDangTaiAnh(true);
      const duongDan = await transactionService.uploadInvoice(tep);
      setValue("imageUrl", duongDan);
      toast.success("Đã đính kèm ảnh hóa đơn");
    } catch {
      toast.error("Tải ảnh hóa đơn thất bại");
    } finally {
      setDangTaiAnh(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const gui = async (giaTri: GiaTri) => {
    if (!giaoDich) return;
    const thoiGian =
      giaTri.transactionDate.length === 16 ? `${giaTri.transactionDate}:00` : giaTri.transactionDate;

    let ok = false;
    if (laChuyenKhoan) {
      ok = await updateTransfer(giaoDich.id, {
        sourceWalletId: giaTri.walletId,
        destinationWalletId: giaTri.destinationWalletId,
        amount: giaTri.amount,
        transactionDate: thoiGian,
        note: giaTri.note.trim() || undefined,
      });
    } else {
      ok = await updateTransaction(giaoDich.id, {
        walletId: giaTri.walletId,
        categoryId: giaTri.categoryId,
        amount: giaTri.amount,
        transactionDate: thoiGian,
        note: giaTri.note.trim() || undefined,
        imageUrl: giaTri.imageUrl || undefined,
      });
    }
    if (ok) {
      if (daLuu) daLuu();
      else dong();
    }
  };

  return (
    <HopThoai mo={!!giaoDich} dong={dong} tieuDe="Chỉnh sửa giao dịch">
      <form onSubmit={handleSubmit(gui)} className="flex flex-col gap-md">
        <Truong nhan="Số tiền (VNĐ)" batBuoc loi={errors.amount?.message}>
          <input
            type="number"
            className={`${lopNhap} font-display text-title-md`}
            {...register("amount", { valueAsNumber: true })}
          />
        </Truong>

        <div className="grid grid-cols-2 gap-sm">
          <Truong nhan={laChuyenKhoan ? "Từ ví" : "Ví thanh toán"} batBuoc loi={errors.walletId?.message}>
            <select className={lopNhap} {...register("walletId")}>
              <option value="">-- Chọn ví --</option>
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </Truong>

          {laChuyenKhoan ? (
            <Truong nhan="Đến ví" batBuoc loi={errors.destinationWalletId?.message}>
              <select className={lopNhap} {...register("destinationWalletId")}>
                <option value="">-- Chọn ví nhận --</option>
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </Truong>
          ) : (
            <Truong nhan="Danh mục" batBuoc loi={errors.categoryId?.message}>
              <select className={lopNhap} {...register("categoryId")}>
                <option value="">-- Chọn danh mục --</option>
                {danhMucLoc.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Truong>
          )}
        </div>

        <div className="grid grid-cols-2 gap-sm">
          <Truong nhan="Thời gian" batBuoc loi={errors.transactionDate?.message}>
            <input type="datetime-local" className={lopNhap} {...register("transactionDate")} />
          </Truong>
          <Truong nhan="Ghi chú" loi={errors.note?.message}>
            <input className={lopNhap} placeholder="Ghi chú..." {...register("note")} />
          </Truong>
        </div>

        {!laChuyenKhoan && (
          <Truong nhan="Đính kèm ảnh hóa đơn (tùy chọn)">
            <input ref={fileRef} type="file" accept="image/*" onChange={taiAnh} className="hidden" />
            {anhHienTai ? (
              <div className="flex items-center justify-between p-sm rounded-DEFAULT border border-outline-variant bg-background">
                <div className="flex items-center gap-sm min-w-0">
                  <img src={anhHienTai} alt="Hóa đơn" className="size-12 rounded-lg object-cover border border-outline-variant" />
                  <span className="font-label text-label-sm text-success">Đã đính kèm ảnh hóa đơn</span>
                </div>
                <button
                  type="button"
                  onClick={() => setValue("imageUrl", "")}
                  className="w-8 h-8 rounded-full bg-error-container text-on-error-container inline-flex items-center justify-center"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={dangTaiAnh}
                onClick={() => fileRef.current?.click()}
                className="flex items-center justify-center gap-xs p-md rounded-DEFAULT border-2 border-dashed border-outline-variant font-label text-label-md text-on-surface-variant hover:border-primary transition-colors"
              >
                {dangTaiAnh ? <Loader2 className="size-4 animate-spin text-primary" /> : <ImagePlus className="size-4 text-primary" />}
                <span>{dangTaiAnh ? "Đang tải lên..." : "Chọn ảnh hóa đơn"}</span>
              </button>
            )}
          </Truong>
        )}

        <div className="flex items-center gap-sm pt-xs">
          <button type="button" onClick={dong} disabled={submitting} className="h-touch-min flex-1 rounded-full bg-surface-container text-on-surface-variant font-label text-label-md">
            Hủy
          </button>
          <button type="submit" disabled={submitting || dangTaiAnh} className="the-nut-chinh flex-1 inline-flex items-center justify-center gap-xs">
            {submitting && <Loader2 className="size-4 animate-spin" />}
            <span>{submitting ? "Đang lưu..." : "Lưu thay đổi"}</span>
          </button>
        </div>
      </form>
    </HopThoai>
  );
};

export default HopChinhSuaGiaoDich;
