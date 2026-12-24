import { createStore } from "zustand";
import { familyService } from "@/services/familyService";
import { webSocketService } from "@/services/WebSocketService";
import { getErrorMessage } from "@/lib/errorHandler";
import type { FamilyBudget, FamilyExpense, FamilySummary } from "@/types/family";
import type { ExpenseGroupPageResponse } from "@/types/group";

export const views = ["Ngân sách", "Lịch sử", "Thành viên"] as const;
interface Ledger {
  month: string;
  view: typeof views[number];
  page: number;
  size: number;
  summary?: FamilySummary;
  history?: ExpenseGroupPageResponse<FamilyExpense>;
  error?: string;
  move: (delta: number) => void;
  setView: (view: Ledger["view"]) => void;
  setPaging: (page: number, size: number) => void;
  refresh: () => Promise<void>;
  subscribeUpdates: () => () => void;
  changeBudget: (row: FamilyBudget, amount?: number) => Promise<void>;
}

function period(date: Date) {
  return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0");
}

// Keep only the last successful monthly summary, never another group's history.
let cached: { groupId: string; month: string; summary: FamilySummary } | undefined;
export function clearFamilyCache(groupId?: string) {
  if (!groupId || cached?.groupId === groupId) cached = undefined;
}

export function createFamilyLedgerStore(groupId: string) {
  const initialMonth = period(new Date());
  let latest = 0;
  return createStore<Ledger>((set, get) => {
    function navigate(patch: Partial<Pick<Ledger, "month" | "view" | "page" | "size">>) {
      set({ ...patch, summary: undefined, history: undefined, error: undefined });
      void get().refresh();
    }
    return {
      month: initialMonth,
      summary: cached?.groupId === groupId && cached.month === initialMonth ? cached.summary : undefined,
      view: "Ngân sách",
      page: 0,
      size: 10,
      move(delta) {
        const [year, month] = get().month.split("-").map(Number);
        navigate({ month: period(new Date(year, month - 1 + delta, 1)), page: 0 });
      },
      setView(view) {
        if ((view === "Lịch sử") === (get().view === "Lịch sử")) set({ view });
        else navigate({ view });
      },
      setPaging: (page, size) => navigate({ page, size }),
      async refresh() {
        const request = ++latest;
        const { month, view, page, size } = get();
        try {
          const [summary, history] = await Promise.all([
            familyService.summary(groupId, month),
            view === "Lịch sử" ? familyService.expenses(groupId, month, page, size) : undefined,
          ]);
          if (request !== latest) return;
          if (history && !history.items.length && page > 0) {
            const last = Math.max(0, Math.ceil(history.totalElements / size) - 1);
            if (last < page) return navigate({ page: last });
          }
          cached = { groupId, month, summary };
          set({ summary, history, error: undefined });
        } catch (error) {
          if (request !== latest) return;
          clearFamilyCache(groupId);
          set({
            summary: undefined, history: undefined,
            error: getErrorMessage(error, "Không tải được sổ gia đình"),
          });
        }
      },
      subscribeUpdates() {
        let timer: number | undefined;
        const { refresh } = get();
        const unsubscribe = webSocketService.subscribeFamily(signal => {
          if (signal.change !== "CONNECTED" && signal.groupId !== groupId) return;
          if (signal.change === "ACCESS_REMOVED" || timer !== undefined) return;
          timer = window.setTimeout(() => {
            timer = undefined;
            void refresh();
          }, 180);
        });
        window.addEventListener("focus", refresh);
        void refresh();
        return () => {
          latest++;
          unsubscribe();
          window.clearTimeout(timer);
          window.removeEventListener("focus", refresh);
        };
      },
      async changeBudget(row, amount) {
        const identity = row.budgetId && row.version != null
          ? { budgetId: row.budgetId, version: row.version } : undefined;
        if (amount !== undefined) return familyService.saveBudget(groupId, row, amount, identity);
        if (!identity) throw new Error("Thiếu thông tin hạn mức.");
        await familyService.removeBudget(groupId, row, identity);
      },
    };
  });
}
