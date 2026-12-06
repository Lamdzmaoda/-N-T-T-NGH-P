import {
  Banknote,
  Bot,
  Car,
  Coins,
  CreditCard,
  FileText,
  Gamepad2,
  Gift,
  GraduationCap,
  HeartPulse,
  ShoppingBag,
  Smartphone,
  Shield,
  Tag,
  TrendingUp,
  Utensils,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { Transaction, TransactionType } from "@/types/transaction";
import type { WalletType } from "@/types/wallet";

/* ---------- Tiền tệ ---------- */
export const formatTien = (soTien: number): string =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(soTien);

export const formatTienGon = (soTien: number): string => {
  const tuyetDoi = Math.abs(soTien);
  if (tuyetDoi >= 1_000_000_000)
    return `${(soTien / 1_000_000_000).toFixed(1).replace(".", ",")} tỷ ₫`;
  if (tuyetDoi >= 1_000_000)
    return `${(soTien / 1_000_000).toFixed(1).replace(".", ",")}M ₫`;
  return `${soTien.toLocaleString("vi-VN")} ₫`;
};

/* ---------- Ngày giờ ---------- */
export const chaoTheoGio = (): string => {
  const gio = new Date().getHours();
  if (gio < 11) return "Chào buổi sáng";
  if (gio < 14) return "Chào buổi trưa";
  if (gio < 18) return "Chào buổi chiều";
  return "Chào buổi tối";
};

export const ngayHomNay = (): string =>
  new Date().toLocaleDateString("vi-VN", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

export const gioPhut = (chuoiNgay?: string): string => {
  if (!chuoiNgay) return "--:--";
  const d = new Date(chuoiNgay);
  if (Number.isNaN(d.getTime())) return "--:--";
  return d.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const dauNgay = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

export const nhanNgay = (chuoiNgay: string): string => {
  const d = new Date(chuoiNgay);
  const homNay = dauNgay(new Date());
  const chenh = Math.round((homNay - dauNgay(d)) / 86_400_000);
  if (chenh === 0) return "Hôm nay";
  if (chenh === 1) return "Hôm qua";
  return d.toLocaleDateString("vi-VN", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

/* Nhóm giao dịch theo ngày (giữ nguyên thứ tự) */
export const nhomTheoNgay = (
  danhSach: Transaction[],
): { nhan: string; cacGiaoDich: Transaction[] }[] => {
  const nhom: { nhan: string; cacGiaoDich: Transaction[] }[] = [];
  for (const gd of danhSach) {
    const nhan = nhanNgay(gd.transactionDate);
    const nhomCuoi = nhom[nhom.length - 1];
    if (nhomCuoi && nhomCuoi.nhan === nhan) {
      nhomCuoi.cacGiaoDich.push(gd);
    } else {
      nhom.push({ nhan, cacGiaoDich: [gd] });
    }
  }
  return nhom;
};

/* ---------- Icon danh mục (đồng bộ preset lucide của backend) ---------- */
export const iconDanhMuc = (tenIcon?: string, className = "size-4") => {
  switch (tenIcon?.toLowerCase()) {
    case "utensils": return <Utensils className={className} />;
    case "shopping-bag": return <ShoppingBag className={className} />;
    case "car": return <Car className={className} />;
    case "file-invoice":
    case "file-text": return <FileText className={className} />;
    case "gamepad": return <Gamepad2 className={className} />;
    case "heart-pulse": return <HeartPulse className={className} />;
    case "graduation-cap": return <GraduationCap className={className} />;
    case "wallet": return <Wallet className={className} />;
    case "gift": return <Gift className={className} />;
    case "chart-line":
    case "trending-up": return <TrendingUp className={className} />;
    case "coins": return <Coins className={className} />;
    case "bot": return <Bot className={className} />;
    default: return <Tag className={className} />;
  }
};

/* ---------- Thông tin loại giao dịch ---------- */
export const thongTinLoaiGiaoDich = (loai: TransactionType) => {
  switch (loai) {
    case "INCOME":
      return {
        mauChu: "text-success",
        dau: "+",
        mauNen: "bg-success-container text-on-success-container",
      };
    case "EXPENSE":
      return {
        mauChu: "text-error",
        dau: "−",
        mauNen: "bg-error-container text-on-error-container",
      };
    default:
      return {
        mauChu: "text-secondary",
        dau: "",
        mauNen: "bg-secondary-container text-on-secondary-container",
      };
  }
};

/* ---------- Thông tin loại ví ---------- */
export const thongTinLoaiVi = (
  loai: WalletType,
): { icon: LucideIcon; lop: string; nhan: string } => {
  switch (loai) {
    case "BANK":
      return { icon: CreditCard, lop: "bg-secondary-container text-on-secondary-container", nhan: "BANK" };
    case "CASH":
      return { icon: Banknote, lop: "bg-success-container text-on-success-container", nhan: "CASH" };
    case "E_WALLET":
      return { icon: Smartphone, lop: "bg-tertiary-container text-on-tertiary-container", nhan: "E_WALLET" };
    case "SAVING":
      return { icon: Shield, lop: "bg-secondary-container text-on-secondary-container", nhan: "SAVING" };
    default:
      return { icon: CreditCard, lop: "bg-secondary-container text-on-secondary-container", nhan: "CREDIT" };
  }
};

export const chuCaiDau = (hoTen?: string | null): string =>
  (hoTen?.trim().charAt(0) || "U").toUpperCase();
