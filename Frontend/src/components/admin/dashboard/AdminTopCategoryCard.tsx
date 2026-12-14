import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminDashboardStore } from "@/stores/useAdminDashboardStore";

const formatNumber = (value: number) =>
  new Intl.NumberFormat("vi-VN").format(value);

const formatCurrency = (value: number) =>
  `${new Intl.NumberFormat("vi-VN").format(value)} đ`;

export function AdminTopCategoryCard() {
  const { topCategories, loading } = useAdminDashboardStore();
  const maxAmount = Math.max(...topCategories.map((item) => item.amount), 1);

  return (
    <Card className="border-border shadow-xs">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-semibold text-foreground">
          Top danh mục chi tiêu
        </CardTitle>
        <CardDescription className="text-xs text-muted-foreground">
          Xếp hạng theo tổng chi tiêu 30 ngày gần nhất
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-2">
        {loading && topCategories.length === 0 ? (
          <div className="flex flex-col gap-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-10 w-full rounded-lg" />
            ))}
          </div>
        ) : topCategories.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            Chưa có giao dịch chi tiêu nào trong 30 ngày gần nhất.
          </p>
        ) : (
          <div className="flex flex-col gap-4">
            {topCategories.map((item, index) => (
              <div key={item.categoryId} className="space-y-1.5">
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] font-bold text-muted-foreground">
                      {index + 1}
                    </span>
                    <span className="truncate font-medium text-foreground">
                      {item.categoryName}
                    </span>
                  </span>
                  <span className="shrink-0 font-semibold text-foreground">
                    {formatCurrency(item.amount)}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{
                      width: `${Math.max(
                        (item.amount / maxAmount) * 100,
                        4,
                      )}%`,
                    }}
                  />
                </div>
                <p className="text-[11px] text-muted-foreground">
                  {formatNumber(item.transactionCount)} giao dịch
                </p>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}