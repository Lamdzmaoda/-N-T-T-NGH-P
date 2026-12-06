import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowDownLeft, ArrowUpRight, ArrowLeftRight, ImagePlus, Loader2, Trash2 } from "lucide-react";
import HopThoai from "@/components/chung/HopThoai";
import { Truong, lopNhap } from "@/components/chung/TruongNhap";
import { useWalletStore } from "@/stores/useWalletStore";
import { useCategoryStore } from "@/stores/useCategoryStore";
import { useTransactionStore } from "@/stores/useTransactionStore";
import { transactionService } from "@/services/transactionService";
import { toast } from "sonner";

type LoaiTab = "EXPENSE" | "INCOME" | "TRANSFER";

const schema = z
  .object({
    tabType: z.enum(["EXPENSE", "INCOME", "TRANSFER"]),
    amount: z
      .number({ message: "Vui lòng nhập số tiền hợp lệ" })
      .gt(0, "Số tiền phải lớn hơn 0"),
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
    if (data.tabType === "TRANSFER") {
      if (!data.destinationWalletId) {
        ctx.addIssue({ code: "custom", path: ["destinationWalletId"], message: "Vui lòng chọn ví nhận" });
      }
      if (data.walletId && data.walletId === data.destinationWalletId) {
        ctx.addIssue({
          code: "custom",
          path: ["destinationWalletId"],
          message: "Ví chuyển và ví nhận không được trùng nhau",
        });
      }
    } else if (!data.categoryId) {
      ctx.addIssue({ code: "custom", path: ["categoryId"], message: "Vui lòng chọn danh mục" });
    }
  });

type GiaTri = z.infer<typeof schema>;

const chuoiNgayGio = () => {
  const homNay = new Date();
  const lech = homNay.getTimezoneOffset() * 60000;
  return new Date(homNay.getTime() - lech).toISOString().slice(0, 16);
};

interface Props {
  mo: boolean;
  dong: () => void;
}

const HopThemGiaoDich = ({ mo, dong }: Props) => {
  const { wallets, fetchMyWallets } = useWalletStore();
  const { categories, fetchAllCategories } = useCategoryStore();
  const { createTransaction, transferMoney, submitting } = useTransactionStore();

  const fileRef = useRef<HTMLInputElement>(null);
  const [dangTaiAnh, setDangTaiAnh] = useState(false);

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
      tabType: "EXPENSE",
      amount: 0,
      walletId: "",
      destinationWalletId: "",
      categoryId: "",
      transactionDate: chuoiNgayGio(),
      note: "",
      imageUrl: "",
    },
  });

  const tab = watch("tabType");
  const viHienTai = watch("walletId");
  const viNhanHienTai = watch("destinationWalletId");
  const anhHienTai = watch("imageUrl");

  useEffect(() => {
    if (mo) {
      fetchMyWallets();
      fetchAllCategories();
      reset({
        tabType: "EXPENSE",
        amount: 0,
        walletId: "",
        destinationWalletId: "",
        categoryId: "",
        transactionDate: chuoiNgayGio(),
        note: "",
        imageUrl: "",
      });
    }
  }, [mo, fetchMyWallets, fetchAllCategories, reset]);

  useEffect(() => {
    if (wallets.length > 0 && !viHienTai) {
      setValue("walletId", wallets[0].id);
      if (wallets.length > 1 && !viNhanHienTai) {
        setValue("destinationWalletId", wallets[1].id);
      }
    }
  }, [wallets, viHienTai, viNhanHienTai, setValue]);

  const danhMucLoc = categories.filter((c) => c.type === tab);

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
    const thoiGian =
      giaTri.transactionDate.length === 16 ? `${giaTri.transactionDate}:00` : giaTri.transactionDate;

    if (giaTri.tabType === "TRANSFER") {
      await transferMoney({
        sourceWalletId: giaTri.walletId,
        destinationWalletId: giaTri.destinationWalletId,
        amount: giaTri.amount,
        transactionDate: thoiGian,
        note: giaTri.note.trim() || undefined,
      });
    } else {
      await createTransaction({
        walletId: giaTri.walletId,
        categoryId: giaTri.categoryId,
        amount: giaTri.amount,
        type: giaTri.tabType,
        transactionDate: thoiGian,
        note: giaTri.note.trim() || undefined,
        imageUrl: giaTri.imageUrl || undefined,
      });
    }
    dong();
  };

  return (
    <HopThoai mo={mo} dong={dong} tieuDe="Thêm giao dịch mới" moTa="Ghi chép thu chi hàng ngày hoặc chuyển tiền nội bộ">
      {/* Tab loại */}
      <div className="grid grid-cols-3 p-xs bg-surface-container rounded-full" role="tablist" aria-label="Loại giao dịch">
        {(
          [
            { giaTri: "EXPENSE", nhan: "Chi tiêu", icon: ArrowDownLeft, lop: "text-error" },
            { giaTri: "INCOME", nhan: "Thu nhập", icon: ArrowUpRight, lop: "text-success" },
            { giaTri: "TRANSFER", nhan: "Chuyển tiền", icon: ArrowLeftRight, lop: "text-secondary" },
          ] as const
        ).map(({ giaTri, nhan, icon: Icon, lop }) => (
          <button
            key={giaTri}
            type="button"
            role="tab"
            aria-selected={tab === giaTri}
            onClick={() => {
              setValue("tabType", giaTri);
              setValue("categoryId", "");
            }}
            className={`h-touch-min rounded-full inline-flex items-center justify-center gap-xs font-label text-label-md transition-colors ${
              tab === giaTri ? "bg-surface text-on-surface shadow-[0_2px_8px_rgba(29,26,35,0.08)]" : "text-on-surface-variant"
            }`}
          >
            <Icon className={`size-4 ${lop}`} />
            {nhan}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit(gui)} className="flex flex-col gap-md">
        <Truong nhan="Số tiền (VNĐ)" batBuoc loi={errors.amount?.message}>
          <input
            type="number"
            placeholder="0"
            className={`${lopNhap} font-display text-title-md`}
            {...register("amount", { valueAsNumber: true })}
          />
        </Truong>

        <div className="grid grid-cols-2 gap-sm">
          <Truong nhan={tab === "TRANSFER" ? "Từ ví" : "Ví thanh toán"} batBuoc loi={errors.walletId?.message}>
            <select className={lopNhap} {...register("walletId")}>
              <option value="">-- Chọn ví --</option>
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </Truong>

          {tab === "TRANSFER" ? (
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
            <input className={lopNhap} placeholder="VD: Ăn trưa, Tiền điện..." {...register("note")} />
          </Truong>
        </div>

        {tab !== "TRANSFER" && (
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
                <span>{dangTaiAnh ? "Đang tải lên Cloudinary..." : "Chọn ảnh hóa đơn"}</span>
              </button>
            )}
          </Truong>
        )}

        <div className="flex items-center gap-sm pt-xs">
          <button type="button" onClick={dong} disabled={submitting || dangTaiAnh} className="h-touch-min flex-1 rounded-full bg-surface-container text-on-surface-variant font-label text-label-md">
            Hủy
          </button>
          <button type="submit" disabled={submitting || dangTaiAnh} className="the-nut-chinh flex-1 inline-flex items-center justify-center gap-xs">
            {submitting && <Loader2 className="size-4 animate-spin" />}
            <span>{submitting ? "Đang lưu..." : "Lưu giao dịch"}</span>
          </button>
        </div>
      </form>
    </HopThoai>
  );
};

export default HopThemGiaoDich;
