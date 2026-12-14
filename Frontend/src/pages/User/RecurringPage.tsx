import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { Plus, Repeat2, Search, ArrowDownLeft, ArrowUpRight, ArrowLeftRight } from "lucide-react";
import { toast } from "sonner";
import { AppSidebar } from "@/components/app-sidebar";
import DashboardHeader from "@/components/layout/DashboardHeader";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { ActionDialog, LoadMessage } from "@/components/savings/shared";
import { money, shortDate, useRequest } from "@/components/savings/helpers";
import { renderCategoryIcon } from "@/components/admin/content/CategoryTable";
import { categoryService } from "@/services/categoryService";
import RecurringDialog from "@/components/recurring/dialog/RecurringDialog";
import RecurringDetailDialog from "@/components/recurring/dialog/RecurringDetailDialog";
import { useAuthStore } from "@/stores/useAuthStore";
import { useRecurringStore } from "@/stores/useRecurringStore";
import { getErrorMessage } from "@/lib/errorHandler";
import type { RecurringFrequency, RecurringTransaction } from "@/types/recurring";
import "@/styles/budget/budget-theme.css";

const frequencies: Record<RecurringFrequency, string> = { DAILY: "Hàng ngày", WEEKLY: "Hàng tuần", BIWEEKLY: "Mỗi 2 tuần", MONTHLY: "Hàng tháng", QUARTERLY: "Hàng quý", YEARLY: "Hàng năm" };
const types = { EXPENSE: "Chi tiêu", INCOME: "Thu nhập", TRANSFER: "Chuyển tiền" };
const loadCategories = () => categoryService.getAllCategories();
const typeFilters = [
  { value: "ALL", label: "Tất cả" },
  { value: "INCOME", label: types.INCOME },
  { value: "EXPENSE", label: types.EXPENSE },
  { value: "TRANSFER", label: types.TRANSFER },
] as const;
type ScheduleStatus = "active" | "paused" | "ended";
const scheduleStatusLabels: Record<ScheduleStatus, string> = {
  active: "Đang hoạt động",
  paused: "Tạm dừng",
  ended: "Đã kết thúc",
};

function getScheduleStatus(item: RecurringTransaction, today: string): ScheduleStatus {
  if (item.isActive) return "active";
  if (item.endDate && (item.nextRunDate > item.endDate || item.endDate < today)) return "ended";
  return "paused";
}

export default function RecurringPage() {
  const ownerId = useAuthStore((s) => s.user?.id);
  const state = useRecurringStore();
  const { result: categoryResult } = useRequest(loadCategories, "Không thể tải danh mục.");
  const load = state.load;
  const items = state.ownerId === ownerId ? state.items : undefined;
  const error = state.ownerId === ownerId ? state.error : undefined;
  const [editing, setEditing] = useState<RecurringTransaction>();
  const [searchParams] = useSearchParams();
  const [selectedId, setSelectedId] = useState<string | undefined>(() => searchParams.get("schedule") ?? undefined);
  const [creating, setCreating] = useState(false);
  const [pendingId, setPendingId] = useState<string>();
  const [typeFilter, setTypeFilter] = useState<"ALL" | RecurringTransaction["type"]>("ALL");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [confirm, setConfirm] = useState<{ item: RecurringTransaction; action: "skip" | "remove" }>();
  const [today] = useState(() => new Date());
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const upcoming = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7);
  const upcomingKey = `${upcoming.getFullYear()}-${String(upcoming.getMonth() + 1).padStart(2, "0")}-${String(upcoming.getDate()).padStart(2, "0")}`;
  const upcomingCount = items?.filter((item) => item.isActive && item.nextRunDate >= todayKey && item.nextRunDate <= upcomingKey).length ?? 0;
  const activeItems = items?.filter((item) => item.isActive);
  const totals = activeItems?.reduce((sum, item) => {
    sum[item.type] += item.amount;
    return sum;
  }, { INCOME: 0, EXPENSE: 0, TRANSFER: 0 });
  const selected = items?.find((item) => item.id === selectedId);
  const visibleItems = items?.filter((item) => {
    const matchesType = typeFilter === "ALL" || item.type === typeFilter;
    const matchesStatus = statusFilter === "all" || getScheduleStatus(item, todayKey) === statusFilter;
    const query = search.trim().toLocaleLowerCase("vi");
    const matchesSearch = [item.note, item.categoryName, item.walletName, item.destinationWalletName].some((value) => value?.toLocaleLowerCase("vi").includes(query));
    return matchesType && matchesStatus && (!query || matchesSearch);
  }).sort((a, b) => Number(b.isActive) - Number(a.isActive) || a.nextRunDate.localeCompare(b.nextRunDate));
  useEffect(() => { if (ownerId) void load(ownerId); }, [ownerId, load]);
  async function action(item: RecurringTransaction, kind: "toggle" | "skip" | "remove") {
    if (!ownerId) return;
    setPendingId(item.id);
    try { await state.change(ownerId, item.id, kind); toast.success(kind === "toggle" ? (item.isActive ? "Đã tạm dừng lịch." : "Đã tiếp tục lịch.") : kind === "skip" ? "Đã bỏ qua kỳ tiếp theo." : "Đã xóa lịch định kỳ."); }
    catch (err) { toast.error(getErrorMessage(err, "Không thể cập nhật lịch định kỳ.")); throw err; }
    finally { setPendingId(undefined); }
  }
  return <SidebarProvider><AppSidebar /><SidebarInset className="savings-theme flex h-dvh min-w-0 flex-col overflow-hidden bg-background"><DashboardHeader /><main className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain p-3 md:p-6"><div className="mx-auto grid min-w-0 max-w-7xl gap-3 md:gap-4">
    <header className="flex items-center justify-between gap-2">
      <div className="min-w-0">
        <h1 className="text-xl font-bold tracking-tight md:text-2xl">Giao dịch định kỳ</h1>
        <p className="mt-1 hidden text-sm text-muted-foreground md:block">Quản lý các khoản thu, chi và chuyển tiền lặp lại.</p>
      </div>
      <Button type="button" aria-label="Tạo lịch định kỳ" onClick={() => setCreating(true)} className="h-10 shrink-0 rounded-lg px-3">
        <Plus data-icon="inline-start" aria-hidden="true" /> Tạo lịch<span className="hidden md:contents"> định kỳ</span>
      </Button>
    </header>
    {items && items.length > 0 && <>
      <dl aria-label="Tổng quan lịch định kỳ" className="grid grid-cols-2 divide-x divide-border overflow-hidden rounded-xl border border-border bg-card">
        <div className="min-w-0 px-3 py-2">
          <dt className="text-xs text-muted-foreground">Đang hoạt động</dt>
          <dd className="text-lg font-bold text-foreground tabular-nums">{items.filter((item) => item.isActive).length}</dd>
        </div>
        <div className={cn("min-w-0 px-3 py-2", upcomingCount > 0 && "bg-primary/10")}>
          <dt className="text-xs text-muted-foreground">Đến hạn trong 7 ngày</dt>
          <dd className={cn("text-lg font-bold tabular-nums", upcomingCount > 0 ? "text-primary" : "text-foreground")}>{upcomingCount}</dd>
        </div>
      </dl>
      <section aria-label="Bộ lọc giao dịch định kỳ" className="flex min-w-0 flex-col justify-between gap-2 rounded-xl border border-border bg-card p-2 lg:flex-row lg:items-center">
        <div role="group" aria-label="Loại giao dịch" className="grid grid-cols-4 gap-0.5 rounded-lg bg-muted p-0.5 lg:flex lg:p-1">
          {typeFilters.map((filter) => (
            <Button
              key={filter.value}
              type="button"
              size="sm"
              variant={typeFilter === filter.value ? "default" : "ghost"}
              aria-pressed={typeFilter === filter.value}
              onClick={() => setTypeFilter(filter.value)}
              className="h-9 min-w-0 rounded-md px-0.5 text-center leading-tight whitespace-normal lg:px-3"
            >
              {filter.label}
            </Button>
          ))}
        </div>
        <div className="flex w-full min-w-0 items-center gap-2 lg:w-auto lg:shrink-0">
          <NativeSelect className="max-w-1/2 [&>select]:h-9 [&>select]:rounded-lg" aria-label="Lọc theo trạng thái" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <NativeSelectOption value="all">Mọi trạng thái</NativeSelectOption>
            <NativeSelectOption value="active">Đang hoạt động</NativeSelectOption>
            <NativeSelectOption value="paused">Tạm dừng</NativeSelectOption>
            <NativeSelectOption value="ended">Đã kết thúc</NativeSelectOption>
          </NativeSelect>
          <div className="relative min-w-0 flex-1 lg:w-72 lg:flex-none">
            <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input aria-label="Tìm lịch định kỳ" className="h-9 rounded-lg bg-muted/30 pl-9" placeholder="Tìm lịch…" value={search} onChange={(event) => setSearch(event.target.value)} />
          </div>
        </div>
      </section>
    </>}
    {!items ? <LoadMessage error={error} retry={() => { if (ownerId) void state.load(ownerId); }} loadingText="Đang tải giao dịch định kỳ…" /> : items.length === 0 ? <div className="flex flex-col items-center rounded-xl border border-dashed border-border bg-card p-10 text-center"><Repeat2 className="size-8 text-muted-foreground" /><h2 className="mt-3 font-semibold">Chưa có giao dịch định kỳ</h2><p className="mt-1 text-sm text-muted-foreground">Tạo lịch để theo dõi những khoản thu chi lặp lại.</p><Button className="mt-4" onClick={() => setCreating(true)}><Plus data-icon="inline-start" /> Tạo lịch đầu tiên</Button></div> : <section className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2.5 md:px-4"><h2 className="text-sm font-semibold">Danh sách lịch định kỳ</h2><span aria-live="polite" className="shrink-0 text-xs text-muted-foreground">{visibleItems?.length} lịch</span></div>
      {visibleItems?.length === 0 ? <div className="p-10 text-center text-sm text-muted-foreground">Không tìm thấy lịch phù hợp. Hãy thử đổi bộ lọc hoặc từ khóa.</div> : <div className="divide-y divide-border">{visibleItems?.map((item) => {
        const Icon = item.type === "INCOME" ? ArrowDownLeft : item.type === "EXPENSE" ? ArrowUpRight : ArrowLeftRight;
        const category = item.type === "TRANSFER" ? undefined : categoryResult?.data?.find((entry) => entry.id === item.categoryId);
        const name = item.note || item.categoryName || types[item.type];
        const status = getScheduleStatus(item, todayKey);
        return <article key={item.id} className="min-w-0">
          <button type="button" onClick={() => setSelectedId(item.id)} aria-label={`Xem chi tiết lịch ${name}`} className="grid w-full min-w-0 grid-cols-5 items-start gap-x-2 gap-y-2 px-3 py-3 text-left hover:bg-muted/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring md:px-4 lg:grid-cols-12 lg:items-center">
            <span className="col-span-3 flex min-w-0 items-start gap-2 lg:col-span-5 lg:items-center">
              <span
                className={cn(
                  "grid size-8 shrink-0 place-items-center rounded-lg md:size-10",
                  category ? "bg-primary text-primary-foreground"
                    : item.type === "INCOME" ? "bg-success/10 text-success"
                      : item.type === "EXPENSE" ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary",
                )}
                style={category?.color ? { backgroundColor: category.color } : undefined}
                aria-hidden="true"
              >
                {category ? renderCategoryIcon(category.icon, "size-4") : <Icon className="size-4" />}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold wrap-anywhere">{name}</span>
                <span className="mt-0.5 block text-xs wrap-anywhere text-muted-foreground">{types[item.type]} · {item.walletName}{item.destinationWalletName ? ` → ${item.destinationWalletName}` : item.categoryName ? ` · ${item.categoryName}` : ""}</span>
              </span>
            </span>
            <span className="col-span-2 flex min-w-0 flex-col items-end gap-1 text-right lg:col-span-3 lg:col-start-10 lg:row-start-1">
              <span className="text-sm font-bold wrap-anywhere tabular-nums">{money(item.amount)}</span>
              <Badge variant={status === "active" ? "secondary" : "outline"} className="h-auto max-w-full rounded-full text-right whitespace-normal">{scheduleStatusLabels[status]}</Badge>
            </span>
            <span className="col-span-full flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xs text-muted-foreground lg:col-span-4 lg:col-start-6 lg:row-start-1">
              {status !== "ended" && <span className="font-medium text-foreground">Kỳ tới {shortDate(item.nextRunDate)}</span>}
              <span>{frequencies[item.frequency]}</span>
              {item.endDate && <span>Kết thúc {shortDate(item.endDate)}</span>}
            </span>
          </button>
        </article>;
      })}</div>}
    </section>}
  </div></main></SidebarInset>
    {selected && !confirm && <RecurringDetailDialog item={selected} name={selected.note || selected.categoryName || types[selected.type]} typeLabel={types[selected.type]} frequencyLabel={frequencies[selected.frequency]} statusLabel={scheduleStatusLabels[getScheduleStatus(selected, todayKey)]} close={() => setSelectedId(undefined)} edit={() => { setSelectedId(undefined); setEditing(selected); }} pending={pendingId === selected.id} toggle={() => { void action(selected, "toggle").catch(() => {}); }} skip={() => setConfirm({ item: selected, action: "skip" })} remove={() => setConfirm({ item: selected, action: "remove" })} />}
    {ownerId && (creating || editing) && <RecurringDialog key={editing?.id ?? "new"} ownerId={ownerId} item={editing} close={() => { setCreating(false); setEditing(undefined); }} />}
    {confirm && <ActionDialog title={confirm.action === "remove" ? "Xóa lịch định kỳ?" : "Bỏ qua kỳ tiếp theo?"} description={confirm.action === "remove" ? "Lịch sẽ ngừng tạo các giao dịch trong tương lai. Các giao dịch đã tạo vẫn được giữ lại." : "Kỳ sắp tới gần nhất sẽ không được thực hiện."} onClose={() => setConfirm(undefined)} pending={pendingId === confirm.item.id} action={confirm.action === "remove" ? "Xóa lịch" : "Bỏ qua kỳ"} destructive={confirm.action === "remove"} onSubmit={async () => { await action(confirm.item, confirm.action); if (confirm.action === "remove") setSelectedId(undefined); setConfirm(undefined); }}><p className="text-sm font-medium">{confirm.item.note || confirm.item.categoryName || types[confirm.item.type]} · {money(confirm.item.amount)}</p></ActionDialog>}
  </SidebarProvider>;
}
