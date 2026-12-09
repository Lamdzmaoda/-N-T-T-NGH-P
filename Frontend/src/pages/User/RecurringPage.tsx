import { useEffect, useState } from "react";
import { CalendarClock, Plus, Repeat2, Search, ArrowDownLeft, ArrowUpRight, ArrowLeftRight } from "lucide-react";
import { toast } from "sonner";
import { AppSidebar } from "@/components/app-sidebar";
import DashboardHeader from "@/components/layout/DashboardHeader";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Highlight, HighlightItem } from "@animate-ui/react/primitives/effects/highlight";
import { cn } from "@/lib/utils";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { ActionDialog, LoadMessage } from "@/components/savings/shared";
import { money, shortDate } from "@/components/savings/helpers";
import RecurringDialog from "@/components/recurring/dialog/RecurringDialog";
import RecurringDetailDialog from "@/components/recurring/dialog/RecurringDetailDialog";
import { useAuthStore } from "@/stores/useAuthStore";
import { useRecurringStore } from "@/stores/useRecurringStore";
import { getErrorMessage } from "@/lib/errorHandler";
import type { RecurringFrequency, RecurringTransaction } from "@/types/recurring";
import "@/styles/budget/budget-theme.css";

const frequencies: Record<RecurringFrequency, string> = { DAILY: "Hàng ngày", WEEKLY: "Hàng tuần", BIWEEKLY: "Mỗi 2 tuần", MONTHLY: "Hàng tháng", QUARTERLY: "Hàng quý", YEARLY: "Hàng năm" };
const types = { EXPENSE: "Chi tiêu", INCOME: "Thu nhập", TRANSFER: "Chuyển tiền" };
type ScheduleStatus = "active" | "paused" | "ended";

function getScheduleStatus(item: RecurringTransaction, today: string): ScheduleStatus {
  if (item.isActive) return "active";
  if (item.endDate && (item.nextRunDate > item.endDate || item.endDate < today)) return "ended";
  return "paused";
}

export default function RecurringPage() {
  const ownerId = useAuthStore((s) => s.user?.id);
  const state = useRecurringStore();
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
    <header className="flex flex-wrap items-center justify-between gap-4"><div><h1 className="text-2xl font-bold tracking-tight">Giao dịch định kỳ</h1><p className="mt-1 text-sm text-muted-foreground">Quản lý các khoản thu, chi và chuyển tiền lặp lại.</p></div><Button onClick={() => setCreating(true)}><Plus data-icon="inline-start" /> Tạo lịch định kỳ</Button></header>
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-muted/60 p-4">
      <div className="flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><CalendarClock className="size-5" /></span>
        <div><h2 className="font-semibold">Lịch giao dịch của bạn</h2><p className="text-sm text-muted-foreground">Theo dõi những khoản thu chi lặp lại.</p></div>
      </div>
      {items && <p className="text-sm text-muted-foreground"><span className="font-semibold text-foreground">{items.filter((item) => item.isActive).length}</span> đang hoạt động <span aria-hidden="true"> · </span><span className="font-semibold text-foreground">{upcomingCount}</span> sắp đến hạn trong 7 ngày</p>}
    </section>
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
    {!items ? <LoadMessage error={error} retry={() => { if (ownerId) void state.load(ownerId); }} loadingText="Đang tải giao dịch định kỳ…" /> : items.length === 0 ? <div className="flex flex-col items-center rounded-xl border border-dashed border-border bg-card p-10 text-center"><Repeat2 className="size-8 text-muted-foreground" /><h2 className="mt-3 font-semibold">Chưa có giao dịch định kỳ</h2><p className="mt-1 text-sm text-muted-foreground">Tạo lịch để theo dõi những khoản thu chi lặp lại.</p><Button className="mt-4" onClick={() => setCreating(true)}><Plus data-icon="inline-start" /> Tạo lịch đầu tiên</Button></div> : <section className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-4 py-4"><h2 className="font-semibold">Danh sách lịch định kỳ</h2><span className="text-sm text-muted-foreground">{visibleItems?.length} lịch</span></div>
      {visibleItems?.length === 0 ? <div className="p-10 text-center text-sm text-muted-foreground">Không tìm thấy lịch phù hợp. Hãy thử đổi bộ lọc hoặc từ khóa.</div> : <div className="divide-y divide-border">{visibleItems?.map((item) => {
        const Icon = item.type === "INCOME" ? ArrowDownLeft : item.type === "EXPENSE" ? ArrowUpRight : ArrowLeftRight;
        const name = item.note || item.categoryName || types[item.type];
        const status = getScheduleStatus(item, todayKey);
        return <article key={item.id} className="flex flex-wrap items-center gap-3 px-4 py-4 transition-colors hover:bg-muted/40 motion-reduce:transition-none">
          <button type="button" onClick={() => setSelectedId(item.id)} aria-label={`Xem chi tiết lịch ${name}`} className="flex min-w-0 flex-1 flex-wrap items-center gap-3 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-ring">
          <div className="flex min-w-0 flex-1 basis-60 items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="size-5" aria-hidden="true" /></span>
            <div className="min-w-0"><h3 className="break-words font-semibold">{name}</h3><p className="mt-1 break-words text-sm text-muted-foreground">{types[item.type]} · {item.walletName}{item.destinationWalletName ? ` → ${item.destinationWalletName}` : item.categoryName ? ` · ${item.categoryName}` : ""}</p></div>
          </div>
          <div className="order-last flex basis-full flex-wrap gap-x-6 gap-y-1 text-sm text-muted-foreground lg:order-none lg:flex-1 lg:basis-60"><span>{frequencies[item.frequency]}</span>{status !== "ended" && <span>Kỳ tới: {shortDate(item.nextRunDate)}</span>}{item.endDate && <span>Kết thúc: {shortDate(item.endDate)}</span>}</div>
          <div className="shrink-0 text-right"><p className="font-semibold tabular-nums">{money(item.amount)}</p><Badge variant={status === "active" ? "secondary" : "outline"}>{status === "active" ? "Đang hoạt động" : status === "ended" ? "Đã kết thúc" : "Tạm dừng"}</Badge></div>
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
