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
const tabTriggerClass = "h-10 min-w-0 rounded-lg px-1 text-center leading-tight whitespace-normal data-active:bg-primary data-active:text-primary-foreground sm:px-3 dark:data-active:border-transparent dark:data-active:bg-primary dark:data-active:text-primary-foreground";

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
  const activeCount = unpaidDebts?.filter((debt) => debt.status === "ACTIVE").length;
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
    <section className="min-w-0" aria-labelledby="debt-ledger-heading">
      <Tabs value={activeTab} onValueChange={(value) => { setActiveTab(value); setPage(1); }} className="min-w-0 gap-3 md:gap-4">
        <header className="flex items-center justify-between gap-2">
          <h1 id="debt-ledger-heading" className="text-2xl font-bold tracking-tight text-foreground">Sổ nợ</h1>
          {activeTab === "payable" && (
            <Button type="button" className="h-10 shrink-0 rounded-lg px-3" onClick={() => setAdding(true)}>
              <PlusIcon data-icon="inline-start" aria-hidden="true" /> Thêm khoản nợ
            </Button>
          )}
          {activeTab === "receivable" && (
            <Button type="button" className="h-10 shrink-0 rounded-lg px-3" onClick={() => setAddingReceivable(true)}>
              <PlusIcon data-icon="inline-start" aria-hidden="true" /> Thêm khoản cho vay
            </Button>
          )}
        </header>
        <TabsList aria-label="Loại khoản nợ" className="w-full min-w-0 gap-1 rounded-xl border border-border bg-muted p-0.5 group-data-horizontal/tabs:h-12 md:w-fit">
          <TabsTrigger value="payable" className={tabTriggerClass}>Bạn cần trả</TabsTrigger>
          <TabsTrigger value="paid" className={tabTriggerClass}>Đã tất toán</TabsTrigger>
          <TabsTrigger value="receivable" className={tabTriggerClass}>Người khác cần trả</TabsTrigger>
        </TabsList>
        <TabsContent value={activeTab === "paid" ? "paid" : "payable"} className="min-w-0 space-y-2 md:space-y-4">
          {activeTab === "payable" && (
            <dl aria-label="Tổng quan dư nợ" className="grid min-w-0 grid-cols-4 overflow-hidden rounded-xl border border-border bg-card md:grid-cols-3">
              <div className="col-span-2 min-w-0 border-r border-border bg-muted/50 px-2.5 py-2.5 md:col-span-1 md:px-3">
                <dt className="text-xs font-medium text-muted-foreground">Tổng dư nợ</dt>
                <dd className="mt-0.5 text-xl font-bold wrap-anywhere text-foreground tabular-nums">
                  {remaining === undefined ? (loadError ? "Chưa tải được" : "Đang tải…") : money(remaining)}
                </dd>
              </div>
              <div className="min-w-0 border-r border-border px-1.5 py-2.5 text-center md:px-3 md:text-left">
                <dt className="text-xs text-muted-foreground md:flex md:items-center md:gap-1"><ClockIcon className="hidden size-4 shrink-0 text-primary md:block" aria-hidden="true" /> Đang trả</dt>
                <dd className="mt-0.5 text-lg font-bold text-foreground tabular-nums">{activeCount ?? "—"}</dd>
              </div>
              <div className="min-w-0 px-1.5 py-2.5 text-center md:px-3 md:text-left">
                <dt className="text-xs text-muted-foreground md:flex md:items-center md:gap-1"><WarningCircleIcon className="hidden size-4 shrink-0 text-destructive md:block" aria-hidden="true" /> Quá hạn</dt>
                <dd className={`mt-0.5 text-lg font-bold tabular-nums ${overdueCount ? "text-destructive" : "text-foreground"}`}>{overdueCount ?? "—"}</dd>
              </div>
            </dl>
          )}
          <div className="flex min-w-0 flex-col justify-between gap-2 rounded-xl border border-border bg-card p-2 lg:flex-row lg:items-center">
            <div className="grid grid-cols-5 gap-0.5 rounded-lg bg-muted p-0.5 lg:flex lg:p-1" role="group" aria-label="Lọc theo loại khoản nợ">
              {([
                { value: "ALL", label: "Tất cả" },
                { value: "FRIENDS", label: "Bạn bè" },
                { value: "BANK", label: "Ngân hàng" },
                { value: "CREDIT", label: "Tín dụng" },
                { value: "OTHER", label: "Khác" },
              ] as const).map(({ value, label }) => (
                <Button key={value} type="button" size="sm" className="h-9 min-w-0 rounded-md px-0.5 text-center leading-tight whitespace-normal lg:px-3" variant={typeFilter === value ? "default" : "ghost"}
                  aria-pressed={typeFilter === value} onClick={() => { setTypeFilter(value); setPage(1); }}>
                  {label}
                </Button>
              ))}
            </div>
            <div className="relative w-full min-w-0 lg:w-72">
              <MagnifyingGlassIcon aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input aria-label="Tìm khoản nợ hoặc bên cho vay" placeholder="Tìm khoản nợ, bên cho vay…" value={search}
                onChange={(event) => { setSearch(event.target.value); setPage(1); }} className="h-9 rounded-lg bg-muted/30 pl-9" />
            </div>
          </div>
          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
            <div className="debt-list-heading flex items-center justify-between gap-2 border-b border-border px-3 py-2.5 md:px-4">
              <h2 className="text-sm font-semibold text-foreground">{activeTab === "paid" ? "Khoản nợ đã tất toán" : "Khoản cần trả"}</h2>
              {filteredDebts && <span className="text-xs text-muted-foreground">{filteredDebts.length} khoản</span>}
            </div>
            {!filteredDebts ? (
              <div className="p-4"><LoadMessage error={loadError} retry={refresh} /></div>
            ) : filteredDebts.length ? (
              <>
                <ul className="divide-y divide-border">
                  {visibleDebts?.map((debt) => (
                    <li key={debt.id} className="grid min-w-0 gap-2 px-3 py-3 md:px-4 lg:grid-cols-5 lg:items-center lg:gap-4">
                      <button type="button" onClick={() => setSelectedId(debt.id)}
                        aria-label={`Xem chi tiết khoản nợ ${debt.name}`}
                        className="grid w-full min-w-0 grid-cols-5 items-start gap-2 rounded-lg text-left hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-ring lg:col-span-3">
                        <span className="col-span-3 flex min-w-0 items-start gap-2">
                          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary" aria-hidden="true"><ReceiptIcon className="size-4" /></span>
                          <span className="min-w-0">
                            <strong className="block text-sm wrap-anywhere text-foreground">{debt.name}</strong>
                            <span className="mt-0.5 block text-xs wrap-anywhere text-muted-foreground">{debt.lenderName}</span>
                          </span>
                        </span>
                        <span className="col-span-2 grid min-w-0 justify-items-end gap-1 text-right">
                          <strong className="text-sm wrap-anywhere text-foreground tabular-nums">{money(debt.remainingAmount)}</strong>
                          <Badge className="h-auto max-w-full rounded-full text-right whitespace-normal" variant={statusVariant[debt.status]}>{statusLabel[debt.status]}</Badge>
                        </span>
                      </button>
                      <div className="flex min-w-0 items-center justify-between gap-2 lg:col-span-2">
                        <span className="min-w-0 text-xs wrap-anywhere text-muted-foreground">
                          {debt.dueDate ? "Hạn " + shortDate(debt.dueDate) : "Không thời hạn"}
                          {debt.remainingAmount > 0 && debt.monthlyPayment != null && (
                            <span className="block font-medium text-foreground tabular-nums">{money(debt.monthlyPayment)}/tháng</span>
                          )}
                        </span>
                        <NativeSelect className="debt-group-select shrink-0 [&>select]:h-9" aria-label={"Nhóm khoản nợ " + debt.name} value={groups[debt.id] ?? (debt.type === "CREDIT_LINE" ? "CREDIT" : "OTHER")}
                          onChange={(event) => changeGroup(debt.id, event.target.value as DebtGroup)}>
                          {Object.entries(groupLabels).map(([value, label]) => <NativeSelectOption key={value} value={value}>{label}</NativeSelectOption>)}
                        </NativeSelect>
                      </div>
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
