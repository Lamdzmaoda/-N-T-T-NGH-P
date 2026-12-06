import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import HopThoai from "@/components/chung/HopThoai";
import { Truong, lopNhap } from "@/components/chung/TruongNhap";
import { useWalletStore } from "@/stores/useWalletStore";
import type { WalletType } from "@/types/wallet";

const schema = z.object({
  name: z.string().min(1, "Vui lòng nhập tên ví").max(50, "Tên ví tối đa 50 ký tự"),
  type: z.enum(["CASH", "BANK", "E_WALLET", "CREDIT", "SAVING"]),
  initialBalance: z.number({ message: "Vui lòng nhập số dư hợp lệ" }).gte(0, "Số dư không được âm"),
  includeInTotal: z.boolean(),
});

type GiaTri = z.infer<typeof schema>;

const LOAI_VI: { value: WalletType; nhan: string }[] = [
  { value: "CASH", nhan: "Tiền mặt" },
  { value: "BANK", nhan: "Tài khoản ngân hàng" },
  { value: "E_WALLET", nhan: "Ví điện tử" },
  { value: "SAVING", nhan: "Tiết kiệm" },
  { value: "CREDIT", nhan: "Thẻ tín dụng" },
];

interface Props {
  mo: boolean;
  dong: () => void;
}

const HopThemVi = ({ mo, dong }: Props) => {
  const { createWallet, submitting } = useWalletStore();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<GiaTri>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", type: "CASH", initialBalance: 0, includeInTotal: true },
  });

  useEffect(() => {
    if (mo) reset({ name: "", type: "CASH", initialBalance: 0, includeInTotal: true });
  }, [mo, reset]);

  const gui = async (giaTri: GiaTri) => {
    const ok = await createWallet(giaTri);
    if (ok) dong();
  };

  return (
    <HopThoai mo={mo} dong={dong} tieuDe="Thêm ví mới" moTa="Tạo ví để theo dõi số dư và giao dịch">
      <form onSubmit={handleSubmit(gui)} className="flex flex-col gap-md">
        <Truong nhan="Tên ví" batBuoc loi={errors.name?.message}>
          <input className={lopNhap} placeholder="VD: Ví tiền mặt" {...register("name")} />
        </Truong>

        <Truong nhan="Loại ví" batBuoc>
          <select className={lopNhap} {...register("type")}>
            {LOAI_VI.map((l) => (
              <option key={l.value} value={l.value}>
                {l.nhan}
              </option>
            ))}
          </select>
        </Truong>

        <Truong nhan="Số dư ban đầu (VNĐ)" loi={errors.initialBalance?.message}>
          <input type="number" className={lopNhap} placeholder="0" {...register("initialBalance", { valueAsNumber: true })} />
        </Truong>

        <label className="flex items-center justify-between py-xs cursor-pointer min-h-touch-min">
          <span className="font-label text-label-md text-on-surface">Tính vào tổng tài sản</span>
          <input type="checkbox" defaultChecked className="w-4 h-4 rounded text-primary focus:ring-primary" {...register("includeInTotal")} />
        </label>

        <button type="submit" disabled={submitting} className="the-nut-chinh w-full inline-flex items-center justify-center gap-xs">
          {submitting && <Loader2 className="size-4 animate-spin" />}
          <span>{submitting ? "Đang tạo..." : "Tạo ví"}</span>
        </button>
      </form>
    </HopThoai>
  );
};

export default HopThemVi;
