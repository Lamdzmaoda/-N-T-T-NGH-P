import type { ReactNode } from "react";
import { Link, useNavigate } from "react-router";
import { ArrowLeft } from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore";
import { chuCaiDau } from "@/lib/tienIch";
import NganKeoThongBao from "./NganKeoThongBao";

interface ThanhTieuDeProps {
  tieuDe: string;
  quayLai?: boolean;
  avatar?: boolean;
  phai?: ReactNode;
  coChuong?: boolean;
}

/** Header gốc của Timo: avatar hoặc nút quay lại + tiêu đề + chuông thông báo */
const ThanhTieuDe = ({
  tieuDe,
  quayLai = false,
  avatar = false,
  phai,
  coChuong = true,
}: ThanhTieuDeProps) => {
  const navigate = useNavigate();
  const { user } = useAuthStore();

  return (
    <header className="px-lg pt-xl pb-md flex items-center justify-between gap-md">
      <div className="flex items-center gap-md min-w-0">
        {quayLai && (
          <button
            type="button"
            aria-label="Quay lại"
            onClick={() => navigate(-1)}
            className="inline-flex items-center justify-center w-touch-min h-touch-min rounded-full bg-surface text-on-surface shadow-[0_2px_10px_rgba(29,26,35,0.06)] transition-transform duration-press ease-press active:scale-[0.97] shrink-0"
          >
            <ArrowLeft className="size-5" />
          </button>
        )}
        {avatar && (
          <Link
            to="/profile"
            aria-label="Thông tin cá nhân"
            className="w-10 h-10 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center font-headline text-title-md shrink-0"
          >
            <span>{chuCaiDau(user?.full_name)}</span>
          </Link>
        )}
        <h1 className="font-headline text-headline-md text-on-surface truncate">{tieuDe}</h1>
      </div>
      {phai ?? (coChuong && <NganKeoThongBao />)}
    </header>
  );
};

export default ThanhTieuDe;
