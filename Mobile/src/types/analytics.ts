export interface DashboardSummaryResponse {
  totalIncome: number;          // Tổng thu nhập tháng này
  totalExpense: number;         // Tổng chi tiêu tháng này
  totalSavings: number;         // Tiền tiết kiệm (Thu - Chi)
  incomeGrowthRate: number;     // % biến động thu nhập so với tháng trước
  expenseGrowthRate: number;    // % biến động chi tiêu so với tháng trước
  netWorthGrowthRate: number;
}
export interface CashFlowResponse {
  month: string;          // "T1", "T2", ..., "T12"
  monthValue: number;    // 1 đến 12
  income: number;        // Tổng thu nhập VND
  expense: number;       // Tổng chi tiêu VND
}
export interface CategoryExpenseResponse {
  categoryId: string;
  categoryName: string;
  categoryColor?: string;
  categoryIcon?: string;
  amount: number;       // Số tiền đã chi
  percentage: number;   // Tỉ lệ % (ví dụ: 35.5)
}

export interface ForecastResponse {
  start: string;
  end: string;
  opening: number;
  dailyLiving: number;
  historyDays: number;
  outflows: {
    living: number;
    recurring: number;
    loans: number;
    savings: number;
    simulation: number;
  };
  projected: {
    income: number;
    expense: number;
    closing: number;
    dailyAllowance: number;
    limitingDay: number;
    spendingPool: number;
    firstShortfall?: string | null;
    maxShortfall?: number | null;
  };
  days: {
    date: string;
    baseline: number;
    balance: number;
    living: number;
    savings: number;
  }[];
  loans: {
    id: string;
    name: string;
    dueDate: string;
    remaining: number;
    credit: boolean;
  }[];
  notices: string[];
}

export interface HealthResponse {
  asOf: string;
  score: number | null;
  level: string;
  earned: number;
  available: number;
  noOpenLoans: boolean;
  criteria: {
    name: string;
    earned: number;
    available: number;
    weight: number;
    detail: string;
    rule: string;
  }[];
}

export interface MonthlyReportResponse {
  months: string[];
  report: {
    month: string;
    income: number;
    expense: number;
    net: number;
    previousIncome: number;
    previousExpense: number;
    previousNet: number;
    largestIncrease?: {
      name: string;
      current: number;
      previous: number;
      increase: number;
    } | null;
    anomalies: {
      name: string;
      current: number;
      average: number;
      growthPercent: number;
      comparisonMonths: number;
    }[];
    largestExpenses: {
      description: string;
      amount: number;
      date: string;
    }[];
  } | null;
}