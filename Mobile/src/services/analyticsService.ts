import api from "@/lib/axios";
import type {
  CashFlowResponse,
  CategoryExpenseResponse,
  DashboardSummaryResponse,
  ForecastResponse,
  HealthResponse,
  MonthlyReportResponse,
} from "@/types/analytics";
import type { ApiResponse } from "@/types/api";

export const analyticsService = {
    getDashboardSummary: async(month?: number, year?: number) : Promise<DashboardSummaryResponse> =>{
        const params = new URLSearchParams();
        if(month) params.append("month", month.toString());
        if(year) params.append("year", year.toString());

        const queryString = params.toString() ? `?${params.toString()}` : "";

        const res = await api.get<ApiResponse<DashboardSummaryResponse>>(`/analytics/dashboard-summary${queryString}`);
        return res.data.result!;
    },
    getCashFlow: async(year?: number) : Promise<CashFlowResponse[]> =>{
        const params = new URLSearchParams();
        if(year) params.append("year", year.toString());

        const queryString = params.toString() ? `?${params.toString()}` : "";

        const res = await api.get<ApiResponse<CashFlowResponse[]>>(`/analytics/cash-flow${queryString}`);
        return res.data.result ?? [];
    },
    getCategoryExpenses: async(day?: number, month?: number, year?: number) : Promise<CategoryExpenseResponse[]> =>{
        const params = new URLSearchParams();

        if(day) params.append("day", day.toString());
        if(month) params.append("month", month.toString());
        if(year) params.append("year", year.toString());

        const queryString = params.toString() ? `?${params.toString()}` : "";

        const res = await api.get<ApiResponse<CategoryExpenseResponse[]>>(`/analytics/category-expenses${queryString}`);
        return res.data.result ?? [];
    },
    getForecast: async (days: number = 30): Promise<ForecastResponse> => {
        const res = await api.get<ApiResponse<ForecastResponse>>("/analytics/forecast", {
            params: { days },
        });
        return res.data.result!;
    },
    getHealth: async (confirmNoDebt: boolean = false): Promise<HealthResponse> => {
        const res = await api.get<ApiResponse<HealthResponse>>("/analytics/health", {
            params: { confirmNoDebt },
        });
        return res.data.result!;
    },
    getMonthlyReport: async (month?: string): Promise<MonthlyReportResponse> => {
        const res = await api.get<ApiResponse<MonthlyReportResponse>>("/analytics/monthly-reports", {
            params: month ? { month } : undefined,
        });
        return res.data.result!;
    },
}