import { createContext, useContext } from "react";
import { createStore, useStore } from "zustand";
import { getErrorMessage } from "@/lib/errorHandler";
import { analyticsService, type HealthReport, type MonthlyReportResponse } from "@/services/analyticsService";
import { transactionService } from "@/services/transactionService";
import type { CategoryExpenseResponse, DashboardSummaryResponse, ReportInsightsResponse } from "@/types/analytics";
import type { FinancialCalendar } from "@/types/financialCalendar";
import type { Forecast, ForecastOptions } from "@/types/forecast";
import { useAiStore } from "./useAiStore";
import { useAuthStore } from "./useAuthStore";

type Result<T> = { loading: boolean; data?: T; error?: string };
type PeriodData = {
  summary: Result<DashboardSummaryResponse>;
  categories: Result<CategoryExpenseResponse[]>;
  calendar: Result<FinancialCalendar>;
};
type Cleanup = () => void;
type ReportState = {
  periods: Record<string, PeriodData>;
  forecast: Result<Forecast> & { days: number; options: ForecastOptions | null; refresh: number };
  monthly: Result<MonthlyReportResponse> & { month?: string };
  health: Result<HealthReport> & { confirmed: boolean; revision: number };
  insights: Result<ReportInsightsResponse>;
  exporting: boolean;
  loadPeriod: (period: string) => Cleanup;
  loadForecast: (days: number, options: ForecastOptions | null, refresh: number) => Cleanup;
  loadMonthly: (month?: string) => Cleanup;
  loadHealth: (confirmed: boolean, revision: number) => Cleanup;
  analyze: (current: string, previous: string) => Promise<void>;
  clearInsights: Cleanup;
  exportExcel: (month: number, year: number) => Promise<void>;
};

export const pendingPeriod: PeriodData = {
  summary: { loading: true }, categories: { loading: true }, calendar: { loading: true },
};

// Each effect owns a request. Ignore late responses even for services without cancellation.
async function request<T>(signal: AbortSignal, load: () => Promise<T>, publish: (value: Result<T>) => void,
  fallback = "Không thể tải dữ liệu.") {
  try {
    const data = await load();
    if (!signal.aborted) publish({ loading: false, data });
  } catch (error) {
    if (!signal.aborted) publish({ loading: false, error: getErrorMessage(error, fallback) });
  }
}

export function createReportStore(ownerId?: string) {
  return createStore<ReportState>((set, get) => {
    let insightRequest: AbortController | undefined;
    const activePeriods = new Set<string>();
    return {
      periods: {},
      forecast: { loading: true, days: 30, options: null, refresh: 0 },
      monthly: { loading: true },
      health: { loading: true, confirmed: false, revision: 0 },
      insights: { loading: false },
      exporting: false,

      loadPeriod(period) {
        const [year, month] = period.split("-").map(Number);
        const controller = new AbortController();
        const update = (patch: Partial<PeriodData>) => set(state => ({
          periods: { ...state.periods, [period]: { ...state.periods[period], ...patch } },
        }));
        const { periods } = get();
        activePeriods.add(period);
        const entries = Object.entries(periods).filter(([id]) => id !== period);
        // Never evict the other comparison period while the user browses months.
        const recent = entries.filter(([id], index) => activePeriods.has(id) || index >= entries.length - 11);
        set({ periods: { ...Object.fromEntries(recent), [period]: periods[period] ?? pendingPeriod } });
        if (ownerId) {
          void request(controller.signal, () => analyticsService.getDashboardSummary(month, year),
            summary => update({ summary }));
          void request(controller.signal, () => analyticsService.getCategoryExpenses(undefined, month, year),
            categories => update({ categories }));
          void request(controller.signal, () => transactionService.calendar(period, controller.signal),
            calendar => update({ calendar }));
        } else {
          const missing = { loading: false, error: "Chưa đăng nhập." };
          update({ summary: missing, categories: missing, calendar: missing });
        }
        return () => {
          controller.abort();
          activePeriods.delete(period);
        };
      },

      loadForecast(days, options, refresh) {
        const controller = new AbortController();
        const params = { days, options, refresh };
        const cached = get().forecast;
        if (!cached.data || cached.days !== days || cached.options !== options || cached.refresh !== refresh) {
          set({ forecast: { ...params, loading: true } });
        }
        void request(controller.signal, () => analyticsService.forecast(days, options, controller.signal),
          result => set({ forecast: { ...params, ...result } }), "Không thể tính dự báo.");
        return () => controller.abort();
      },

      loadMonthly(month) {
        const controller = new AbortController();
        if (get().monthly.month !== month || !get().monthly.data) set({ monthly: { month, loading: true } });
        void request(controller.signal, () => analyticsService.monthlyReport(month, controller.signal),
          result => set({ monthly: { month, ...result } }));
        return () => controller.abort();
      },

      loadHealth(confirmed, revision) {
        const controller = new AbortController();
        const params = { confirmed, revision };
        // Keep the previous score available to the formula dialog during refresh.
        const previous = get().health.data;
        if (!previous || get().health.confirmed !== confirmed || get().health.revision !== revision) {
          set({ health: { ...params, loading: true, data: previous } });
        }
        void request(controller.signal, () => analyticsService.health(confirmed, controller.signal),
          result => set({ health: { ...params, ...result, data: result.data ?? previous } }));
        return () => controller.abort();
      },

      clearInsights() {
        insightRequest?.abort();
        set({ insights: { loading: false } });
      },

      async analyze(current, previous) {
        if (get().insights.loading || current === previous) return;
        insightRequest = new AbortController();
        set({ insights: { loading: true } });
        await request(insightRequest.signal, () => analyticsService.analyzeReportInsights(current, previous),
          insights => set({ insights }), "Chưa thể phân tích biến động. Vui lòng thử lại.");
        if (ownerId && useAuthStore.getState().user?.id === ownerId) void useAiStore.getState().fetchQuota();
      },

      async exportExcel(month, year) {
        if (get().exporting) return;
        set({ exporting: true });
        const prefix = `${year}-${String(month).padStart(2, "0")}`;
        try {
          await transactionService.exportToExcel({
            startDate: `${prefix}-01`, endDate: `${prefix}-${new Date(year, month, 0).getDate()}`,
          });
        } finally {
          set({ exporting: false });
        }
      },
    };
  });
}

// Retain completed reads across route changes, never across sign-ins.
let cachedReport: { ownerId: string; store: ReturnType<typeof createReportStore> } | undefined;
export function resetReportCache() {
  cachedReport = undefined;
}
export function getReportStore(ownerId?: string) {
  if (!ownerId) return createReportStore();
  if (cachedReport?.ownerId !== ownerId) {
    cachedReport = { ownerId, store: createReportStore(ownerId) };
  }
  return cachedReport.store;
}

export const ReportStoreContext = createContext<ReturnType<typeof createReportStore> | null>(null);

export function useReportStore<T>(selector: (state: ReportState) => T) {
  const store = useContext(ReportStoreContext);
  if (!store) throw new Error("ReportStoreContext is missing");
  return useStore(store, selector);
}
