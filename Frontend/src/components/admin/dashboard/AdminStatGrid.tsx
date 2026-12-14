import {
  Banknote,
  FolderTree,
  LockKeyhole,
  MailX,
  TrendingDown,
  TrendingUp,
  UserCheck,
  Users,
  UsersRound,
  Wallet,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminDashboardStore } from "@/stores/useAdminDashboardStore";

const formatNumber = (value?: number | null) =>
  value === undefined || value === null
    ? "0"
    : new Intl.NumberFormat("vi-VN").format(value);

const formatCurrency = (value?: number | null) =>
  value === undefined || value === null
    ? "0 đ"
    : `${new Intl.NumberFormat("vi-VN").format(value)} đ`;

export function AdminStatGrid() {
  const { summary, loading } = useAdminDashboardStore();

  if (loading && !summary) {
    return (
      <div className="grid grid-cols-2 gap-2 sm:gap-4 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <Skeleton key={index} className="h-28 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  const cards = [
    {
      label: "Tổng tài khoản",
      value: formatNumber(summary?.totalUsers),
      hint: `${formatNumber(summary?.newUsersThisMonth)} mới trong tháng`,
      icon: Users,
    },
    {
      label: "Đang hoạt động",
      value: formatNumber(summary?.activeUsers),
      hint: `${formatNumber(summary?.lockedUsers)} tài khoản bị khóa`,
      icon: UserCheck,
    },
    {
      label: "Chưa xác thực email",
      value: formatNumber(summary?.unverifiedUsers),
      hint: "Tài khoản cần xác thực OTP",
      icon: MailX,
    },
    {
      label: "Ví đang hoạt động",
      value: formatNumber(summary?.activeWallets),
      hint: `Tổng ${formatNumber(summary?.totalWallets)} ví`,
      icon: Wallet,
    },
    {
      label: "Tổng số dư toàn hệ thống",
      value: formatCurrency(summary?.totalWalletBalance),
      hint: "Chỉ tính ví được tính vào tổng",
      icon: Banknote,
    },
    {
      label: "Giao dịch trong tháng",
      value: formatNumber(summary?.transactionsThisMonth),
      hint: `Tổng ${formatNumber(summary?.totalTransactions)} giao dịch`,
      icon: UsersRound,
    },
    {
      label: "Thu nhập tháng này",
      value: formatCurrency(summary?.incomeThisMonth),
      hint: "Toàn bộ tài khoản",
      icon: TrendingUp,
    },
    {
      label: "Chi tiêu tháng này",
      value: formatCurrency(summary?.expenseThisMonth),
      hint: "Toàn bộ tài khoản",
      icon: TrendingDown,
    },
    {
      label: "Danh mục mặc định",
      value: formatNumber(summary?.defaultCategories),
      hint: `${formatNumber(summary?.activeDefaultCategories)} đang hiển thị`,
      icon: FolderTree,
    },
    {
      label: "Nhóm chi tiêu",
      value: formatNumber(summary?.totalGroups),
      hint: "Nhóm chưa bị xóa",
      icon: LockKeyhole,
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-2 sm:gap-4 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <Card key={card.label} className="min-w-0 rounded-xl border border-border p-0 shadow-xs ring-0">
            <CardContent className="flex items-start justify-between gap-2 p-2.5 sm:p-4">
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted-foreground">
                  {card.label}
                </p>
                <p className="mt-1 text-base font-bold wrap-anywhere text-foreground tabular-nums sm:text-xl">
                  {card.value}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {card.hint}
                </p>
              </div>
              <span className="hidden size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary md:flex">
                <Icon className="size-4" aria-hidden="true" />
              </span>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
