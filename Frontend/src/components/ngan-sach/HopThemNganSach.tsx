import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import HopThoai from "@/components/chung/HopThoai";
import { Truong, lopNhap } from "@/components/chung/TruongNhap";
import { useCategoryStore } from "@/stores/useCategoryStore";
import { useBudgetStore } from "@/stores/useBudgetStore";

const schema = z.object({
  categoryId: z.string().min(1, "Vui lòng chọn danh mục"),
  amount: z.number({ message: "Vui lòng nhập hạn mức hợp lệ" }).gt(0, "Hạn mức phải lớn hơn 0"),
  month: z.number(),
  year: z.number(),
});

type GiaTri = z.infer<typeof schema>;

interface Props {
  mo: boolean;
  dong: () => void;
}

const HopThemNganSach = ({ mo, dong }: Props) => {
  const { categories, fetchAllCategories } = useCategoryStore();
  const { createBudget, loading } = useBudgetStore();

  const homNay = new Date();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<GiaTri>({
    resolver: zodResolver(schema),
    defaultValues: {
      categoryId: "",
      amount: 0,
      month: homNay.getMonth() + 1,
      year: homNay.getFullYear(),
    },
  });

  useEffect(() => {
    if (mo) {
      fetchAllCategories();
      reset({ categoryId: "", amount: 0, month: homNay.getMonth() + 1, year: homNay.getFullYear() });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mo]);

  const danhMucChi = categories.filter((c) => c.type === "EXPENSE");

  const gui = async (giaTri: GiaTri) => {
    await createBudget(giaTri);
    dong();
  };

  return (
    <HopThoai mo={mo} dong={dong} tieuDe="Thêm hạn mức chi tiêu" moTa="Đặt giới hạn chi tiêu cho từng danh mục">
      <form onSubmit={handleSubmit(gui)} className="flex flex-col gap-md">
        <Truong nhan="Danh mục chi tiêu" batBuoc loi={errors.categoryId?.message}>
          <select className={lopNhap} {...register("categoryId")}>
            <option value="">-- Chọn danh mục --</option>
            {danhMucChi.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Truong>

        <Truong nhan="Hạn mức (VNĐ)" batBuoc loi={errors.amount?.message}>
          <input type="number" placeholder="VD: 5.000.000" className={lopNhap} {...register("amount", { valueAsNumber: true })} />
        </Truong>

        <div className="grid grid-cols-2 gap-sm">
          <Truong nhan="Tháng">
            <select className={lopNhap} {...register("month", { valueAsNumber: true })}>
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i + 1} value={i + 1}>
                  Tháng {i + 1}
                </option>
              ))}
            </select>
          </Truong>
          <Truong nhan="Năm">
            <select className={lopNhap} {...register("year", { valueAsNumber: true })}>
              {[homNay.getFullYear() - 1, homNay.getFullYear(), homNay.getFullYear() + 1].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </Truong>
        </div>

        <button type="submit" disabled={loading} className="the-nut-chinh w-full inline-flex items-center justify-center gap-xs">
          {loading && <Loader2 className="size-4 animate-spin" />}
          <span>{loading ? "Đang tạo..." : "Tạo hạn mức"}</span>
        </button>
      </form>
    </HopThoai>
  );
};

export default HopThemNganSach;
