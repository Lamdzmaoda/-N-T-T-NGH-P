import { useEffect, useState } from "react";
import { Plus, Repeat2, Search, ArrowDownLeft, ArrowUpRight, ArrowLeftRight, CalendarClock, Wallet } from "lucide-react";
import { toast } from "sonner";
import { AppSidebar } from "@/components/app-sidebar";
import DashboardHeader from "@/components/layout/DashboardHeader";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Highlight, HighlightItem } from "@animate-ui/react/primitives/effects/highlight";
import { CountingNumber } from "@animate-ui/react/primitives/texts/counting-number";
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
type ScheduleStatus = "active" | "paused" | "ended";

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
  const [selectedId, setSelectedId] = useState<string>();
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
  return <SidebarProvider><AppSidebar /><SidebarInset className="savings-theme flex h-dvh min-w-0 flex-col overflow-hidden bg-background"><DashboardHeader /><main className="min-h-0 flex-1 overflow-y-auto p-4 md:p-6"><div className="mx-auto grid max-w-7xl gap-5">
    <header className="flex flex-wrap items-center gap-4 lg:flex-nowrap">
      <div className="w-full lg:w-1/4 lg:shrink-0"><h1 className="text-2xl font-bold tracking-tight">Giao dịch định kỳ</h1><p className="mt-1 text-sm text-muted-foreground">Theo dõi những khoản thu, chi và chuyển tiền lặp lại.</p>{activeItems && <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary"><CalendarClock className="size-3.5" aria-hidden="true" />{upcomingCount} lịch sắp đến hạn trong 7 ngày</span>}</div>
      <section aria-label="Tổng hợp giao dịch định kỳ" className="w-full min-w-0 rounded-xl border border-border bg-card p-4 shadow-xs lg:flex-1">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {([{ type: "INCOME", label: "Thu nhập", icon: ArrowDownLeft, tone: "bg-success/10 text-success" }, { type: "EXPENSE", label: "Chi tiêu", icon: ArrowUpRight, tone: "bg-destructive/10 text-destructive" }, { type: "TRANSFER", label: "Chuyển tiền", icon: ArrowLeftRight, tone: "bg-primary/10 text-primary" }] as const).map(({ type, label, icon: Icon, tone }) => <div key={type} className="flex min-w-0 items-center gap-3 rounded-lg bg-muted/40 p-3"><span className={cn("grid size-10 shrink-0 place-items-center rounded-lg", tone)}><Icon className="size-5" aria-hidden="true" /></span><div className="min-w-0"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 break-words text-base font-bold tabular-nums">{totals ? <span aria-label={money(totals[type])}><span aria-hidden="true"><CountingNumber number={totals[type]} thousandSeparator="." /> ₫</span></span> : error ? "Chưa tải được" : "Đang tải…"}</p></div></div>)}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">Tổng một kỳ của mỗi lịch đang hoạt động, chưa quy đổi theo tháng.{activeItems && <> · {activeItems.length} lịch hoạt động</>}</p>
      </section>
      <div className="ml-auto shrink-0 lg:ml-0"><Button size="lg" className="rounded-xl" onClick={() => setCreating(true)}><Plus data-icon="inline-start" /> Tạo lịch định kỳ</Button></div>
    </header>
    {items && items.length > 0 && <section aria-label="Bộ lọc giao dịch định kỳ" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 lg:flex-nowrap">
      <div className="flex flex-wrap gap-1 rounded-lg bg-muted p-1" aria-label="Loại giao dịch">
        <Highlight value={typeFilter} controlledItems click={false} className="inset-0 rounded-md bg-primary">
          {([{ value: "ALL", label: "Tất cả" }, { value: "INCOME", label: "Thu nhập" }, { value: "EXPENSE", label: "Chi tiêu" }, { value: "TRANSFER", label: "Chuyển tiền" }] as const).map((filter) =>
            <HighlightItem key={filter.value} value={filter.value} asChild><Button size="sm" variant="ghost" className={cn(typeFilter === filter.value && "text-primary-foreground hover:bg-transparent hover:text-primary-foreground")} aria-pressed={typeFilter === filter.value} onClick={() => setTypeFilter(filter.value)}>{filter.label}</Button></HighlightItem>)}
        </Highlight>
      </div>
      <div className="flex w-full min-w-0 items-center gap-2 lg:w-auto lg:shrink-0">
        <NativeSelect aria-label="Lọc theo trạng thái" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><NativeSelectOption value="all">Mọi trạng thái</NativeSelectOption><NativeSelectOption value="active">Đang hoạt động</NativeSelectOption><NativeSelectOption value="paused">Tạm dừng</NativeSelectOption><NativeSelectOption value="ended">Đã kết thúc</NativeSelectOption></NativeSelect>
          <div className="relative min-w-0 flex-1 lg:w-72 lg:flex-none"><Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" /><Input aria-label="Tìm lịch định kỳ" className="rounded-lg bg-muted/30 pl-9" placeholder="Tìm tên, ví, danh mục..." value={search} onChange={(event) => setSearch(event.target.value)} /></div>
      </div>
    </section>}
    {!items ? <LoadMessage error={error} retry={() => { if (ownerId) void state.load(ownerId); }} loadingText="Đang tải giao dịch định kỳ…" /> : items.length === 0 ? <div className="flex flex-col items-center rounded-xl border border-dashed border-border bg-card p-10 text-center"><Repeat2 className="size-8 text-muted-foreground" /><h2 className="mt-3 font-semibold">Chưa có giao dịch định kỳ</h2><p className="mt-1 text-sm text-muted-foreground">Tạo lịch để theo dõi những khoản thu chi lặp lại.</p><Button className="mt-4" onClick={() => setCreating(true)}><Plus data-icon="inline-start" /> Tạo lịch đầu tiên</Button></div> : <section>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2"><div><h2 className="font-semibold">Danh sách lịch định kỳ</h2><p className="mt-1 text-xs text-muted-foreground">Chọn một lịch để xem chi tiết và quản lý.</p></div><span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">{visibleItems?.length} lịch</span></div>
      {visibleItems?.length === 0 ? <div className="rounded-xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">Không tìm thấy lịch phù hợp. Hãy thử đổi bộ lọc hoặc từ khóa.</div> : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{visibleItems?.map((item) => {
        const Icon = item.type === "INCOME" ? ArrowDownLeft : item.type === "EXPENSE" ? ArrowUpRight : ArrowLeftRight;
        const category = item.type === "TRANSFER" ? undefined : categoryResult?.data?.find((entry) => entry.id === item.categoryId);
        const name = item.note || item.categoryName || types[item.type];
        const status = getScheduleStatus(item, todayKey);
        return <article key={item.id} className="min-w-0 rounded-xl border border-border bg-card shadow-xs">
          <button type="button" onClick={() => setSelectedId(item.id)} aria-label={`Xem chi tiết lịch ${name}`} className="grid h-full w-full min-w-0 gap-4 rounded-xl p-4 text-left transition-colors hover:bg-muted/30 focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none">
          <span className="flex min-w-0 items-center gap-3"><span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", category ? "bg-primary text-primary-foreground" : item.type === "INCOME" ? "bg-success/10 text-success" : item.type === "EXPENSE" ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary")} style={category?.color ? { backgroundColor: category.color } : undefined} aria-hidden="true">{category ? renderCategoryIcon(category.icon, "size-5") : <Icon className="size-5" />}</span>
            <span className="min-w-0 flex-1"><strong className="block break-words text-sm">{name}</strong><span className="mt-1 block text-xs text-muted-foreground">{types[item.type]}</span></span>
            <Badge className="rounded-full" variant={status === "active" ? "secondary" : "outline"}>{status === "active" ? "Đang hoạt động" : status === "ended" ? "Đã kết thúc" : "Tạm dừng"}</Badge>
          </span>
          <span className="grid grid-cols-2 overflow-hidden rounded-lg border border-border text-xs"><span className="bg-muted/60 p-2 text-muted-foreground">Số tiền mỗi kỳ</span><span className="bg-muted/60 p-2 text-right text-muted-foreground">Tần suất</span><strong className="break-words p-2 tabular-nums">{money(item.amount)}</strong><strong className="p-2 text-right">{frequencies[item.frequency]}</strong></span>
          <span className="grid gap-2 text-xs text-muted-foreground"><span className="flex min-w-0 items-start gap-2"><Wallet className="size-4 shrink-0 text-primary" aria-hidden="true" /><span className="break-words">{item.walletName}{item.destinationWalletName ? ` → ${item.destinationWalletName}` : item.categoryName ? ` · ${item.categoryName}` : ""}</span></span><span className="flex flex-wrap justify-between gap-2 border-t border-border pt-3"><span className={cn(status === "active" && "font-medium text-primary")}>{status !== "ended" ? "Kỳ tới: " + shortDate(item.nextRunDate) : "Lịch đã kết thúc"}</span><span>{item.endDate ? "Kết thúc: " + shortDate(item.endDate) : "Không thời hạn"}</span></span></span>
          </button>
        </article>;
      })}</div>}
    </section>}
  </div></main></SidebarInset>
    {selected && !confirm && <RecurringDetailDialog item={selected} name={selected.note || selected.categoryName || types[selected.type]} typeLabel={types[selected.type]} frequencyLabel={frequencies[selected.frequency]} statusLabel={getScheduleStatus(selected, todayKey) === "active" ? "Đang hoạt động" : getScheduleStatus(selected, todayKey) === "ended" ? "Đã kết thúc" : "Tạm dừng"} close={() => setSelectedId(undefined)} edit={() => { setSelectedId(undefined); setEditing(selected); }} pending={pendingId === selected.id} toggle={() => { void action(selected, "toggle").catch(() => {}); }} skip={() => setConfirm({ item: selected, action: "skip" })} remove={() => setConfirm({ item: selected, action: "remove" })} />}
    {ownerId && (creating || editing) && <RecurringDialog key={editing?.id ?? "new"} ownerId={ownerId} item={editing} close={() => { setCreating(false); setEditing(undefined); }} />}
    {confirm && <ActionDialog title={confirm.action === "remove" ? "Xóa lịch định kỳ?" : "Bỏ qua kỳ tiếp theo?"} description={confirm.action === "remove" ? "Lịch sẽ ngừng tạo các giao dịch trong tương lai. Các giao dịch đã tạo vẫn được giữ lại." : "Kỳ sắp tới gần nhất sẽ không được thực hiện."} onClose={() => setConfirm(undefined)} pending={pendingId === confirm.item.id} action={confirm.action === "remove" ? "Xóa lịch" : "Bỏ qua kỳ"} destructive={confirm.action === "remove"} onSubmit={async () => { await action(confirm.item, confirm.action); if (confirm.action === "remove") setSelectedId(undefined); setConfirm(undefined); }}><p className="text-sm font-medium">{confirm.item.note || confirm.item.categoryName || types[confirm.item.type]} · {money(confirm.item.amount)}</p></ActionDialog>}
  </SidebarProvider>;
}
