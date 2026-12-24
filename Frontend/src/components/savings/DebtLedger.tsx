import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Highlight, HighlightItem } from "@animate-ui/react/primitives/effects/highlight";
import { DebtSummary, OpenDebtList } from "./DebtRows";
import { byDeadline, groupLabels, type DebtGroup } from "./debtHelpers";
import { PlusIcon, ReceiptIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuthStore } from "@/stores/useAuthStore";
import { useDebtStore } from "@/stores/useDebtStore";
import { useReceivableStore } from "@/stores/useReceivableStore";
import { cn } from "@/lib/utils";
import { money } from "./helpers";
import { LoadMessage } from "./shared";
import DebtDetailDialog from "./dialog/DebtDetailDialog";
import NewDebtDialog from "./dialog/NewDebtDialog";
import NewReceivableDialog from "./dialog/NewReceivableDialog";
import ReceivableDetailDialog from "./dialog/ReceivableDetailDialog";
import "./debt-ledger.css";

const PAGE_SIZE = 6;
const tabTriggerClass = "h-10 min-w-0 rounded-lg px-1 text-center leading-tight whitespace-normal data-active:bg-primary data-active:text-primary-foreground sm:px-3 dark:data-active:border-transparent dark:data-active:bg-primary dark:data-active:text-primary-foreground";

export default function DebtLedger() {
  const ownerId = useAuthStore((state) => state.user?.id);
  return <AccountDebtLedger key={ownerId} ownerId={ownerId} />;
}

function AccountDebtLedger({ ownerId }: { ownerId?: string }) {
  const [adding, setAdding] = useState(false);
  const [addingReceivable, setAddingReceivable] = useState(false);
  const [selectedId, setSelectedId] = useState<string>();
  const [selectedReceivableId, setSelectedReceivableId] = useState<string>();
  const [receivableSearch, setReceivableSearch] = useState("");
  const [receivableStatus, setReceivableStatus] = useState("ALL");
  const [receivablePage, setReceivablePage] = useState(1);
  const [activeTab, setActiveTab] = useState("payable");
  const [completedFilter, setCompletedFilter] = useState<"all" | "debt" | "receivable">("all");
  const [completedSearch, setCompletedSearch] = useState("");
  const [completedPage, setCompletedPage] = useState(1);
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
  const loadReceivables = useReceivableStore((state) => state.load);
  const receivables = useReceivableStore((state) => state.ownerId === ownerId ? state.items : undefined);
  const receivableError = useReceivableStore((state) => state.ownerId === ownerId ? state.error : undefined);
  const debts = useDebtStore((state) => state.ownerId === ownerId ? state.debts : undefined);
  const loadError = useDebtStore((state) => state.ownerId === ownerId ? state.error : undefined);

  useEffect(() => {
    if (ownerId) void loadDebts(ownerId);
  }, [ownerId, loadDebts]);
  useEffect(() => {
    if (ownerId && (activeTab === "receivable" || activeTab === "paid")) void loadReceivables(ownerId);
  }, [ownerId, activeTab, loadReceivables]);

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
  const [order, setOrder] = useState("date");
  const keyword = search.trim().toLocaleLowerCase("vi");
  const filteredDebts = unpaidDebts?.filter((debt) =>
    (typeFilter === "ALL" || (groups[debt.id] ?? (debt.type === "CREDIT_LINE" ? "CREDIT" : "OTHER")) === typeFilter)
    && (debt.name.toLocaleLowerCase("vi").includes(keyword) || debt.lenderName.toLocaleLowerCase("vi").includes(keyword))
  ).sort((a, b) => order === "amount" ? b.remainingAmount - a.remainingAmount : byDeadline(a,b));
  const pageCount = Math.max(1, Math.ceil((filteredDebts?.length ?? 0) / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visibleDebts = filteredDebts?.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const receivableKeyword = receivableSearch.trim().toLocaleLowerCase("vi");
  const filteredReceivables = receivables?.filter((item) =>
    (receivableStatus === "ALL" ? item.status !== "PAID" : item.status === receivableStatus)
    && (item.name.toLocaleLowerCase("vi").includes(receivableKeyword) || item.borrowerName.toLocaleLowerCase("vi").includes(receivableKeyword))
  ).sort(byDeadline);
  const receivablePageCount = Math.max(1, Math.ceil((filteredReceivables?.length ?? 0) / PAGE_SIZE));
  const currentReceivablePage = Math.min(receivablePage, receivablePageCount);
  const visibleReceivables = filteredReceivables?.slice((currentReceivablePage - 1) * PAGE_SIZE, currentReceivablePage * PAGE_SIZE);
  const showingReceivables = activeTab === "receivable";
  const summaryError = showingReceivables ? receivableError : loadError;
  const completedKeyword = completedSearch.trim().toLocaleLowerCase("vi");
  const completedItems = [
    ...(completedFilter !== "receivable" ? (paidDebts ?? []).map((item) => ({ kind: "debt" as const, id: item.id, name: item.name, person: item.lenderName, amount: item.principalAmount })) : []),
    ...(completedFilter !== "debt" ? (receivables ?? []).filter((item) => item.status === "PAID").map((item) => ({ kind: "receivable" as const, id: item.id, name: item.name, person: item.borrowerName, amount: item.principalAmount })) : []),
  ].filter((item) => item.name.toLocaleLowerCase("vi").includes(completedKeyword) || item.person.toLocaleLowerCase("vi").includes(completedKeyword));
  const completedPageCount = Math.max(1, Math.ceil(completedItems.length / PAGE_SIZE));
  const currentCompletedPage = Math.min(completedPage, completedPageCount);
  const visibleCompleted = completedItems.slice((currentCompletedPage - 1) * PAGE_SIZE, currentCompletedPage * PAGE_SIZE);

  return (
    <section className="ledger min-w-0" aria-labelledby="debt-ledger-heading">
      <Tabs value={activeTab} onValueChange={(value) => { setActiveTab(value); setPage(1); }} className="dash-enter min-w-0 gap-3 md:gap-4">
        <header className="flex items-center justify-between gap-2">
          <div><h1 id="debt-ledger-heading" className="text-2xl font-bold tracking-tight text-foreground">Sổ nợ</h1>
          <p className="mt-1 hidden text-sm text-muted-foreground sm:block">{showingReceivables ? "Theo dõi các khoản cho vay và tiến độ thu hồi." : activeTab === "paid" ? "Các khoản đã trả hết hoặc thu hồi đủ." : "Theo dõi dư nợ và các khoản sắp đến hạn."}</p></div>
          {activeTab === "payable" && (
            <Button type="button" data-tour="debt-add" className="h-10 shrink-0 rounded-lg px-3" onClick={() => setAdding(true)}>
              <PlusIcon data-icon="inline-start" aria-hidden="true" /> Thêm khoản nợ
            </Button>
          )}
          {activeTab === "receivable" && (
            <Button type="button" data-tour="debt-add" className="h-10 shrink-0 rounded-lg px-3" onClick={() => setAddingReceivable(true)}>
              <PlusIcon data-icon="inline-start" aria-hidden="true" /> Thêm khoản cho vay
            </Button>
          )}
        </header>
        <TabsList data-tour="debt-tabs" aria-label="Loại khoản nợ" className="w-full min-w-0 gap-1 rounded-xl border border-border bg-muted p-0.5 group-data-horizontal/tabs:h-12 md:w-fit">
          <TabsTrigger value="payable" className={tabTriggerClass}>Bạn cần trả</TabsTrigger>
          <TabsTrigger value="paid" className={tabTriggerClass}>Đã tất toán</TabsTrigger>
          <TabsTrigger value="receivable" className={tabTriggerClass}>Người khác cần trả</TabsTrigger>
        </TabsList>
        {activeTab !== "paid" && (
          <DebtSummary receiving={showingReceivables} error={summaryError}
            items={showingReceivables ? receivables?.filter(item => item.status !== "PAID") : unpaidDebts} />
        )}
        <TabsContent value="payable" className="ledger-panel dash-enter">
          <div data-tour="debt-filters" className="ledger-tools">
            <div className="ledger-chips" role="group" aria-label="Lọc theo loại khoản nợ">
              {([
                { value: "ALL", label: "Tất cả" },
                { value: "FRIENDS", label: "Bạn bè" },
                { value: "BANK", label: "Ngân hàng" },
                { value: "CREDIT", label: "Tín dụng" },
                { value: "OTHER", label: "Khác" },
              ] as const).map(({ value, label }) => (
                <Button key={value} type="button" size="sm" className="h-9 min-w-0 rounded-md px-0.5 text-center leading-tight whitespace-normal lg:px-3" variant="ghost"
                  aria-pressed={typeFilter === value} onClick={() => { setTypeFilter(value); setPage(1); }}>
                  {label}
                </Button>
              ))}
            </div>
            <div className="flex min-w-0 flex-wrap items-center gap-2"><div className="relative min-w-0 flex-1">
              <MagnifyingGlassIcon aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input aria-label="Tìm khoản nợ hoặc bên cho vay" placeholder="Tìm tên, khoản nợ…" value={search}
                onChange={(event) => { setSearch(event.target.value); setPage(1); }} className="h-9 rounded-lg bg-muted/30 pl-9" />
            </div>
            <NativeSelect aria-label="Sắp xếp khoản nợ" className="debt-group-select [&>select]:h-9" value={order}
                onChange={event => { setOrder(event.target.value); setPage(1); }}>
                <NativeSelectOption value="date">Hạn gần nhất</NativeSelectOption>
                <NativeSelectOption value="amount">Dư nợ cao nhất</NativeSelectOption>
              </NativeSelect>
            </div>
          </div>
          <div>
            <div className="sr-only">
              <h2 className="text-sm font-semibold text-foreground">Khoản cần trả</h2>
              {filteredDebts && <span className="text-xs text-muted-foreground">{filteredDebts.length} khoản</span>}
            </div>
            {!filteredDebts ? (
              <div className="p-4"><LoadMessage error={loadError} retry={refresh} /></div>
            ) : filteredDebts.length ? (
              <>
                <OpenDebtList receiving={false} items={visibleDebts ?? []} groups={groups} changeGroup={changeGroup} onOpen={setSelectedId} />
                {pageCount > 1 && (
                  <nav aria-label="Phân trang khoản nợ" className="mt-4 flex flex-wrap items-center justify-between gap-3">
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
                <EmptyTitle>{search.trim() || typeFilter !== "ALL" ? "Không tìm thấy khoản nợ phù hợp." : "Chưa có khoản cần trả."}</EmptyTitle>
              </EmptyHeader></Empty>
            )}
          </div>
        </TabsContent>
        <TabsContent value="receivable" className="ledger-panel">
          {receivableError && receivables && <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"><span>{receivableError} Dữ liệu đang hiển thị có thể chưa được cập nhật.</span><Button variant="outline" size="sm" onClick={() => { if (ownerId) void loadReceivables(ownerId); }}>Thử lại</Button></div>}
          <div data-tour="debt-filters" className="ledger-tools">
            <div className="flex flex-wrap gap-1 rounded-lg bg-muted/60 p-1" role="group" aria-label="Lọc trạng thái khoản cho vay">
              <Highlight value={receivableStatus} controlledItems click={false} className="inset-0 rounded-md bg-primary">
                {([{ value: "ALL", label: "Tất cả" }, { value: "ACTIVE", label: "Đang thu" }, { value: "OVERDUE", label: "Quá hạn" }] as const).map((filter) => <HighlightItem key={filter.value} value={filter.value}><Button size="sm" variant="ghost" className={cn(receivableStatus === filter.value && "text-primary-foreground hover:bg-transparent hover:text-primary-foreground")} aria-pressed={receivableStatus === filter.value} onClick={() => { setReceivableStatus(filter.value); setReceivablePage(1); }}>{filter.label}</Button></HighlightItem>)}
              </Highlight>
            </div>
            <div className="relative w-full sm:w-72"><MagnifyingGlassIcon aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" /><Input aria-label="Tìm khoản cho vay hoặc người vay" placeholder="Tìm khoản cho vay, người vay…" value={receivableSearch} onChange={(event) => { setReceivableSearch(event.target.value); setReceivablePage(1); }} className="rounded-lg bg-muted/30 pl-9" /></div>
          </div>
          <div>
            <div className="sr-only"><h2 className="text-base font-bold">Khoản cho vay</h2>{filteredReceivables && <span className="text-xs text-muted-foreground">{filteredReceivables.length} khoản</span>}</div>
            {!filteredReceivables ? <div className="p-4"><LoadMessage error={receivableError} retry={() => { if (ownerId) void loadReceivables(ownerId); }} /></div> : filteredReceivables.length ? <>
              <OpenDebtList receiving items={visibleReceivables ?? []} onOpen={setSelectedReceivableId} />
              {receivablePageCount > 1 && <nav aria-label="Phân trang khoản cho vay" className="mt-4 flex items-center justify-between gap-2"><span className="text-xs text-muted-foreground">Trang {currentReceivablePage} / {receivablePageCount}</span><div className="flex gap-2"><Button variant="outline" disabled={currentReceivablePage === 1} onClick={() => setReceivablePage(currentReceivablePage - 1)}>Trước</Button><Button variant="outline" disabled={currentReceivablePage === receivablePageCount} onClick={() => setReceivablePage(currentReceivablePage + 1)}>Sau</Button></div></nav>}
            </> : <Empty><EmptyHeader><ReceiptIcon aria-hidden="true" className="mx-auto size-6 text-muted-foreground" /><EmptyTitle>{receivableSearch || receivableStatus !== "ALL" ? "Không tìm thấy khoản cho vay phù hợp." : "Chưa có khoản cho vay."}</EmptyTitle></EmptyHeader></Empty>}
          </div>
        </TabsContent>
        <TabsContent value="paid">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 shadow-xs">
            <div className="flex flex-wrap gap-1 rounded-lg bg-muted/60 p-1" role="group" aria-label="Lọc khoản đã hoàn tất">
              <Highlight value={completedFilter} controlledItems click={false} className="inset-0 rounded-lg bg-primary">
                {([{ value: "all", label: "Tất cả" }, { value: "debt", label: "Đã trả" }, { value: "receivable", label: "Đã thu đủ" }] as const).map((filter) => <HighlightItem key={filter.value} value={filter.value}><Button size="sm" variant="ghost" className={cn("rounded-lg", completedFilter === filter.value && "text-primary-foreground hover:bg-transparent hover:text-primary-foreground")} aria-pressed={completedFilter === filter.value} onClick={() => { setCompletedFilter(filter.value); setCompletedPage(1); }}>{filter.label}</Button></HighlightItem>)}
              </Highlight>
            </div>
            <div className="relative w-full sm:w-72"><MagnifyingGlassIcon aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" /><Input aria-label="Tìm khoản đã hoàn tất" placeholder="Tìm khoản nợ, người liên quan…" value={completedSearch} onChange={(event) => { setCompletedSearch(event.target.value); setCompletedPage(1); }} className="rounded-lg bg-muted/30 pl-9" /></div>
          </div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-base font-bold">Khoản đã hoàn tất</h2></div><span className="text-xs text-muted-foreground">{completedItems.length} khoản</span></div>
          {((completedFilter !== "receivable" && !debts) || (completedFilter !== "debt" && !receivables)) ? <LoadMessage error={(completedFilter !== "receivable" ? loadError : undefined) || (completedFilter !== "debt" ? receivableError : undefined)} retry={() => { if (ownerId) { if (completedFilter !== "receivable") void loadDebts(ownerId); if (completedFilter !== "debt") void loadReceivables(ownerId); } }} loadingText="Đang tải khoản đã hoàn tất…" /> : completedItems.length ? <>
            <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
              {visibleCompleted.map((item) => <li key={item.kind + item.id}><button type="button" onClick={() => item.kind === "debt" ? setSelectedId(item.id) : setSelectedReceivableId(item.id)} aria-label={`Xem chi tiết ${item.name}`} className="flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-muted/40 focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none">
                <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", item.kind === "debt" ? "bg-primary/10 text-primary" : "bg-success/10 text-success")}><ReceiptIcon className="size-5" aria-hidden="true" /></span>
                <span className="min-w-0 flex-1"><strong className="block break-words text-sm">{item.name}</strong><span className="mt-1 block break-words text-xs text-muted-foreground">{item.person}</span></span>
                <span className="grid shrink-0 justify-items-end gap-1 text-right"><span className="text-xs text-muted-foreground">{item.kind === "debt" ? "Tiền gốc / hạn mức" : "Tổng cho vay"}</span><strong className="text-sm tabular-nums">{money(item.amount)}</strong><Badge className="rounded-full" variant="outline">{item.kind === "debt" ? "Đã trả" : "Đã thu đủ"}</Badge></span>
              </button></li>)}
            </ul>
            {completedPageCount > 1 && <nav aria-label="Phân trang khoản đã hoàn tất" className="mt-4 flex items-center justify-between gap-2"><span className="text-xs text-muted-foreground">Trang {currentCompletedPage} / {completedPageCount}</span><div className="flex gap-2"><Button variant="outline" disabled={currentCompletedPage === 1} onClick={() => setCompletedPage(currentCompletedPage - 1)}>Trước</Button><Button variant="outline" disabled={currentCompletedPage === completedPageCount} onClick={() => setCompletedPage(currentCompletedPage + 1)}>Sau</Button></div></nav>}
          </> : <Empty><EmptyHeader><ReceiptIcon aria-hidden="true" className="mx-auto size-6 text-muted-foreground" /><EmptyTitle>{completedSearch ? "Không tìm thấy khoản phù hợp." : "Chưa có khoản đã hoàn tất."}</EmptyTitle></EmptyHeader></Empty>}
        </TabsContent>
      </Tabs>
      {adding && ownerId && <NewDebtDialog ownerId={ownerId} close={() => setAdding(false)} />}
      {addingReceivable && ownerId && <NewReceivableDialog ownerId={ownerId} close={() => setAddingReceivable(false)} />}
      {selectedReceivableId && ownerId && <ReceivableDetailDialog key={selectedReceivableId} ownerId={ownerId} id={selectedReceivableId} close={() => setSelectedReceivableId(undefined)} />}
      {selectedId && ownerId && <DebtDetailDialog key={selectedId} ownerId={ownerId} id={selectedId} close={() => setSelectedId(undefined)} />}
    </section>
  );
}
