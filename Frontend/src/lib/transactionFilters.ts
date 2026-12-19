import type { TransactionFilterParams } from "@/types/transaction";

export function filterError({ startDate, endDate, minAmount, maxAmount }: TransactionFilterParams) {
  if (startDate && endDate && startDate > endDate) {
    return "Ngày bắt đầu phải trước hoặc trùng ngày kết thúc.";
  }
  if (minAmount && maxAmount && Number(minAmount) > Number(maxAmount)) {
    return "Số tiền tối thiểu không được lớn hơn số tiền tối đa.";
  }
}
