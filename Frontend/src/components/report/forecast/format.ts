const formatter = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 4 });
export const money = (amount: number) => formatter.format(amount) + " ₫";
export const dateLabel = (value: string) => value.split("-").reverse().join("/");
export const shortDate = (value: string) => dateLabel(value).slice(0, 5);
export const entryLabel = {
  RECURRING: "Định kỳ", SIMULATION: "Mô phỏng", LOAN: "Trả nợ", RECEIVABLE: "Dự kiến thu hồi",
};
