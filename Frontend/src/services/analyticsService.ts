import api from "@/lib/axios";
import type { Forecast, ForecastOptions } from "@/types/forecast";
import type { CashFlowResponse, CategoryExpenseResponse, DashboardSummaryResponse, ReportInsightsResponse } from "@/types/analytics";
import type { ApiResponse } from "@/types/api";

export interface HealthReport {
    asOf: string;
    score: number | null;
    level: string;
    earned: number;
    available: number;
    noOpenLoans: boolean;
    criteria: { name: string; earned: number; available: number; weight: number; detail: string; rule: string }[];
}

export interface MonthlyReportResponse {
    months: string[];
    report?: {
        month: string;
        income: number;
        expense: number;
        net: number;
        previousIncome: number | null;
        previousExpense: number | null;
        previousNet: number | null;
        largestIncrease?: { name: string; current: number; previous: number; increase: number } | null;
        anomalies: { name: string; current: number; average: number; growthPercent: number; comparisonMonths: number }[];
        largestExpenses: { description: string; amount: number; date: string }[];
    } | null;
}

export const analyticsService = {
    analyzeReportInsights: async (current: string, previous: string): Promise<ReportInsightsResponse> => {
        const { data } = await api.post<ApiResponse<ReportInsightsResponse>>("/analytics/report-insights", { current, previous });
        if (!data.result) throw new Error("Thiếu kết quả phân tích.");
        return data.result;
    },
    monthlyReport: async (month: string | undefined, signal: AbortSignal) => {
        const { data } = await api.get<ApiResponse<MonthlyReportResponse>>("/analytics/monthly-reports", { params: { month }, signal });
        if (!data.result) throw new Error("Thiếu dữ liệu tổng kết tháng");
        return data.result;
    },
    health: async (confirmNoDebt: boolean, signal: AbortSignal) => {
        const { data } = await api.get<ApiResponse<HealthReport>>("/analytics/health", { params: { confirmNoDebt }, signal });
        if (!data.result) throw new Error("Thiếu dữ liệu báo cáo");
        return data.result;
    },
    forecast: async (days: number, options: ForecastOptions | null, signal: AbortSignal) => {
        const response = options
            ? await api.post<ApiResponse<Forecast>>("/analytics/forecast/simulate", { ...options, days }, { signal })
            : await api.get<ApiResponse<Forecast>>("/analytics/forecast", { params: { days }, signal });
        if (!response.data.result) throw new Error("Thiếu dữ liệu dự báo");
        if (!response.data.result.livingHistory || !response.data.result.outflows) {
            throw new Error("Máy chủ chưa hỗ trợ phân tích chi phí. Vui lòng cập nhật backend.");
        }
        return response.data.result;
    },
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
    }
}
