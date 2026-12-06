import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import HopThoai from "@/components/chung/HopThoai";
import { Truong, lopNhap } from "@/components/chung/TruongNhap";
import { useWalletStore } from "@/stores/useWalletStore";
import type { Wallet, WalletType } from "@/types/wallet";

const schema = z.object({
  name: z.string().min(1, "Vui lòng nhập tên ví").max(50, "Tên ví tối đa 50 ký tự"),
  type: z.enum(["CASH", "BANK", "E_WALLET", "CREDIT", "SAVING"]),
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
  vi: Wallet | null;
  dong: () => void;
}

const HopChinhSuaVi = ({ vi, dong }: Props) => {
  const { updateWallet, submitting } = useWalletStore();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<GiaTri>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", type: "CASH", includeInTotal: true },
  });

  useEffect(() => {
    if (vi) reset({ name: vi.name, type: vi.type, includeInTotal: vi.includeInTotal });
  }, [vi, reset]);

  const gui = async (giaTri: GiaTri) => {
    if (!vi) return;
    const ok = await updateWallet(vi.id, giaTri);
    if (ok) dong();
  };

  return (
    <HopThoai mo={!!vi} dong={dong} tieuDe="Chỉnh sửa ví" moTa={vi ? `Cập nhật thông tin ví “${vi.name}”` : undefined}>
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

        <label className="flex items-center justify-between py-xs cursor-pointer min-h-touch-min">
          <span className="font-label text-label-md text-on-surface">Tính vào tổng tài sản</span>
          <input type="checkbox" className="w-4 h-4 rounded text-primary focus:ring-primary" {...register("includeInTotal")} />
        </label>

        <button type="submit" disabled={submitting} className="the-nut-chinh w-full inline-flex items-center justify-center gap-xs">
          {submitting && <Loader2 className="size-4 animate-spin" />}
          <span>{submitting ? "Đang lưu..." : "Lưu thay đổi"}</span>
        </button>
      </form>
    </HopThoai>
  );
};

export default HopChinhSuaVi;
