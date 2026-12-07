import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ClockIcon, PlusIcon, ReceiptIcon, WarningCircleIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuthStore } from "@/stores/useAuthStore";
import { useDebtStore } from "@/stores/useDebtStore";
import { money, shortDate } from "./helpers";
import { LoadMessage } from "./shared";
import DebtDetailDialog from "./dialog/DebtDetailDialog";
import NewDebtDialog from "./dialog/NewDebtDialog";
import NewReceivableDialog from "./dialog/NewReceivableDialog";
import "./debt-ledger.css";

const statusLabel = { ACTIVE: "Đang trả", PAID: "Đã tất toán", OVERDUE: "Quá hạn" };
const statusVariant = { ACTIVE: "outline", PAID: "secondary", OVERDUE: "destructive" } as const;
const PAGE_SIZE = 6;
type DebtGroup = "FRIENDS" | "BANK" | "CREDIT" | "OTHER";
const groupLabels: Record<DebtGroup, string> = {
  FRIENDS: "Bạn bè",
  BANK: "Ngân hàng",
  CREDIT: "Tín dụng",
  OTHER: "Khác",
};

export default function DebtLedger() {
  const ownerId = useAuthStore((state) => state.user?.id);
  return <AccountDebtLedger key={ownerId} ownerId={ownerId} />;
}

function AccountDebtLedger({ ownerId }: { ownerId?: string }) {
  const [adding, setAdding] = useState(false);
  const [addingReceivable, setAddingReceivable] = useState(false);
  const [selectedId, setSelectedId] = useState<string>();
  const [activeTab, setActiveTab] = useState("payable");
  const [page, setPage] = useState(1);
  const [typeFilter, setTypeFilter] = useState<"ALL" | DebtGroup>("ALL");
  const [search, setSearch] = useState("");
  const [groups, setGroups] = useState<Record<string, DebtGroup>>(() => {
    if (!ownerId) return {};
    try {
      const value: unknown = JSON.parse(localStorage.getItem("debt-groups:" + ownerId) || "{}");
      if (!value || typeof value !== "object" || Array.isArray(value)) return {};
      return Object.fromEntries(Object.entries(value).filter(([, group]) =>
        typeof group === "string" && Object.hasOwn(groupLabels, group)
      )) as Record<string, DebtGroup>;
    } catch {
      return {};
    }
  });
  const loadDebts = useDebtStore((state) => state.loadDebts);
  const debts = useDebtStore((state) => state.ownerId === ownerId ? state.debts : undefined);
  const loadError = useDebtStore((state) => state.ownerId === ownerId ? state.error : undefined);

  useEffect(() => {
    if (ownerId) void loadDebts(ownerId);
  }, [ownerId, loadDebts]);

  const refresh = () => { if (ownerId) void loadDebts(ownerId); };
  const changeGroup = (id: string, group: DebtGroup) => {
    const updated = { ...groups, [id]: group };
    try {
      localStorage.setItem("debt-groups:" + ownerId, JSON.stringify(updated));
      setGroups(updated);
    } catch {
      toast.error("Không thể lưu nhóm khoản nợ trên thiết bị này.");
    }
  };
  const unpaidDebts = debts?.filter((debt) => debt.status !== "PAID");
  const paidDebts = debts?.filter((debt) => debt.status === "PAID");
  const overdueCount = debts?.filter((debt) => debt.status === "OVERDUE").length;
  const remaining = debts?.reduce((sum, debt) => sum + debt.remainingAmount, 0);
  const tabDebts = activeTab === "paid" ? paidDebts : unpaidDebts;
  const keyword = search.trim().toLocaleLowerCase("vi");
  const filteredDebts = tabDebts?.filter((debt) =>
    (typeFilter === "ALL" || (groups[debt.id] ?? (debt.type === "CREDIT_LINE" ? "CREDIT" : "OTHER")) === typeFilter)
    && (debt.name.toLocaleLowerCase("vi").includes(keyword) || debt.lenderName.toLocaleLowerCase("vi").includes(keyword))
  );
  const pageCount = Math.max(1, Math.ceil((filteredDebts?.length ?? 0) / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visibleDebts = filteredDebts?.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <section className="grid gap-4" aria-label="Quản lý khoản nợ">
      <Tabs value={activeTab} onValueChange={(value) => { setActiveTab(value); setPage(1); }} className="gap-4">
      <header className="flex flex-wrap items-center gap-4 lg:flex-nowrap">
        <div className="grid w-full gap-5 lg:w-1/3 lg:shrink-0">
          <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Sổ nợ</h1>
          <p className="mt-1 text-sm text-muted-foreground">Theo dõi các khoản phải trả.</p>
          </div>
          <TabsList aria-label="Loại khoản nợ" className="h-auto w-full flex-wrap justify-start gap-1 rounded-xl border border-border bg-card p-1 group-data-horizontal/tabs:h-auto sm:w-fit">
            <TabsTrigger value="payable" className="h-8 flex-none rounded-lg px-3 data-active:bg-blue-50 data-active:text-blue-700">Bạn cần trả</TabsTrigger>
            <TabsTrigger value="paid" className="h-8 flex-none rounded-lg px-3 data-active:bg-blue-50 data-active:text-blue-700">Đã tất toán</TabsTrigger>
            <TabsTrigger value="receivable" className="h-8 flex-none rounded-lg px-3 data-active:bg-blue-50 data-active:text-blue-700">Người khác cần trả</TabsTrigger>
          </TabsList>
        </div>
          <dl className="grid min-h-36 w-full min-w-0 grid-cols-2 items-center gap-x-6 gap-y-4 rounded-xl bg-muted/60 px-6 py-6 sm:grid-cols-3 lg:w-auto lg:flex-1">
            <div className="col-span-2 min-w-0 sm:col-span-1">
              <dt className="text-sm font-medium text-muted-foreground">Tổng dư nợ</dt>
              <dd className="mt-2 break-words text-2xl font-bold text-foreground tabular-nums">{remaining === undefined ? (loadError ? "Chưa tải được" : "Đang tải…") : money(remaining)}</dd>
            </div>
            <div>
              <dt className="flex items-center gap-1 text-sm text-muted-foreground"><ClockIcon className="size-4 text-primary" aria-hidden="true" /> Đang trả</dt>
              <dd className="mt-2 text-2xl font-bold text-foreground tabular-nums">{unpaidDebts?.filter((debt) => debt.status === "ACTIVE").length ?? "—"}</dd>
            </div>
            <div>
              <dt className="flex items-center gap-1 text-sm text-muted-foreground"><WarningCircleIcon className="size-4 text-destructive" aria-hidden="true" /> Quá hạn</dt>
              <dd className="mt-2 text-2xl font-bold text-foreground tabular-nums">{overdueCount ?? "—"}</dd>
            </div>
          </dl>
          <div className="ml-auto flex justify-end lg:ml-0 lg:w-36 lg:shrink-0 lg:self-end lg:pb-3">
          {activeTab === "payable" && (
            <Button type="button" size="lg" className="shrink-0 rounded-xl shadow-sm shadow-primary/20 sm:ml-auto lg:ml-0" onClick={() => setAdding(true)}>
              <PlusIcon data-icon="inline-start" /> Thêm khoản nợ
            </Button>
          )}
          {activeTab === "receivable" && (
            <Button type="button" size="lg" className="shrink-0 rounded-xl shadow-sm shadow-primary/20" onClick={() => setAddingReceivable(true)}>
              <PlusIcon data-icon="inline-start" /> Thêm khoản cho vay
            </Button>
          )}
          </div>
      </header>
        <TabsContent value={activeTab === "paid" ? "paid" : "payable"}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 shadow-xs">
            <div className="flex flex-wrap gap-1 rounded-lg bg-muted/60 p-1" role="group" aria-label="Lọc theo loại khoản nợ">
              {([
                { value: "ALL", label: "Tất cả" },
                { value: "FRIENDS", label: "Bạn bè" },
                { value: "BANK", label: "Ngân hàng" },
                { value: "CREDIT", label: "Tín dụng" },
                { value: "OTHER", label: "Khác" },
              ] as const).map(({ value, label }) => (
                <Button key={value} type="button" size="sm" className="rounded-md" variant={typeFilter === value ? "default" : "ghost"}
                  aria-pressed={typeFilter === value} onClick={() => { setTypeFilter(value); setPage(1); }}>
                  {label}
                </Button>
              ))}
            </div>
            <div className="relative w-full sm:w-72">
              <MagnifyingGlassIcon aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input aria-label="Tìm khoản nợ hoặc bên cho vay" placeholder="Tìm khoản nợ, bên cho vay…" value={search}
                onChange={(event) => { setSearch(event.target.value); setPage(1); }} className="rounded-lg bg-muted/30 pl-9" />
            </div>
          </div>
          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border p-4">
              <h2 className="text-base font-bold text-foreground">{activeTab === "paid" ? "Khoản nợ đã tất toán" : "Khoản cần trả"}</h2>
              {filteredDebts && <span className="text-xs text-muted-foreground">{filteredDebts.length} khoản</span>}
            </div>
            {!filteredDebts ? (
              <div className="p-4"><LoadMessage error={loadError} retry={refresh} /></div>
            ) : filteredDebts.length ? (
              <>
                <ul className="divide-y divide-border">
                  {visibleDebts?.map((debt) => (
                    <li key={debt.id} className="flex flex-wrap items-center gap-2 p-4 sm:flex-nowrap">
                      <button type="button" onClick={() => setSelectedId(debt.id)}
                        className="group flex min-w-0 flex-1 flex-wrap items-center gap-3 rounded-lg text-left transition-colors hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-ring sm:flex-nowrap">
                        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary" aria-hidden="true"><ReceiptIcon className="size-5" /></span>
                        <span className="min-w-0 flex-1">
                          <strong className="block break-words text-sm text-foreground">{debt.name}</strong>
                          <span className="mt-1 block break-words text-xs text-muted-foreground">{debt.lenderName}</span>
                        </span>
                        <span className="w-full pl-13 text-xs text-muted-foreground sm:w-32 sm:pl-0">
                          {debt.dueDate ? "Hạn " + shortDate(debt.dueDate) : "Không thời hạn"}
                        </span>
                        <span className="ml-auto grid justify-items-end gap-1 text-right">
                          <strong className="text-sm text-foreground tabular-nums">{money(debt.remainingAmount)}</strong>
                          <Badge className="rounded-full" variant={statusVariant[debt.status]}>{statusLabel[debt.status]}</Badge>
                        </span>
                      </button>
                      <NativeSelect className="debt-group-select" aria-label={"Nhóm khoản nợ " + debt.name} value={groups[debt.id] ?? (debt.type === "CREDIT_LINE" ? "CREDIT" : "OTHER")}
                        onChange={(event) => changeGroup(debt.id, event.target.value as DebtGroup)}>
                        {Object.entries(groupLabels).map(([value, label]) => <NativeSelectOption key={value} value={value}>{label}</NativeSelectOption>)}
                      </NativeSelect>
                    </li>
                  ))}
                </ul>
                {pageCount > 1 && (
                  <nav aria-label="Phân trang khoản nợ" className="flex flex-wrap items-center justify-between gap-3 border-t border-border p-4">
                    <span className="text-xs text-muted-foreground" aria-live="polite">Trang {currentPage} / {pageCount}</span>
                    <div className="flex gap-2">
                      <Button variant="outline" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Trước</Button>
                      <Button variant="outline" disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)}>Sau</Button>
                    </div>
                  </nav>
                )}
              </>
            ) : (
              <Empty><EmptyHeader><ReceiptIcon aria-hidden="true" className="mx-auto size-6 text-muted-foreground" />
                <EmptyTitle>{search.trim() || typeFilter !== "ALL" ? "Không tìm thấy khoản nợ phù hợp." : activeTab === "paid" ? "Chưa có khoản nợ đã tất toán." : "Chưa có khoản cần trả."}</EmptyTitle>
              </EmptyHeader></Empty>
            )}
          </div>
        </TabsContent>
        <TabsContent value="receivable">
          <div className="rounded-xl border border-border bg-card p-6 shadow-xs">
            <h2 className="mt-3 text-base font-bold text-foreground">Người khác cần trả</h2>
            <p className="mt-1 text-sm text-muted-foreground">MoniQ chưa hỗ trợ theo dõi khoản cho vay.</p>
          </div>
        </TabsContent>
      </Tabs>
      {adding && ownerId && <NewDebtDialog ownerId={ownerId} close={() => setAdding(false)} />}
      {addingReceivable && <NewReceivableDialog close={() => setAddingReceivable(false)} />}
      {selectedId && ownerId && <DebtDetailDialog key={selectedId} ownerId={ownerId} id={selectedId} close={() => setSelectedId(undefined)} />}
    </section>
  );
}
