/** Các hàm định dạng số tiền dùng chung cho toàn app (chuẩn Việt Nam). */

/** 72530000 → "72.530.000" */
export function groupDigits(value: number): string {
  const rounded = Math.round(Math.abs(value));
  return rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** 72530000 → "72.530.000 ₫" */
export function formatVnd(value: number): string {
  const sign = value < 0 ? '−' : '';
  return `${sign}${groupDigits(value)} ₫`;
}

/** Dạng gọn cho donut: 9870000 → "9,87M ₫" */
export function formatCompactVnd(value: number): string {
  if (Math.abs(value) >= 1_000_000_000) {
    return `${(value / 1_000_000_000).toFixed(2).replace('.', ',')}B ₫`;
  }
  if (Math.abs(value) >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(2).replace('.', ',')}M ₫`;
  }
  if (Math.abs(value) >= 1_000) {
    return `${(value / 1_000).toFixed(0)}K ₫`;
  }
  return formatVnd(value);
}

/** 18.5 → "+18,5%" */
export function formatPercent(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  const text = rounded.toString().replace('.', ',');
  return `${value >= 0 ? '+' : ''}${text}%`;
}

/** "20000000" → "20.000.000" (dùng cho ô nhập số tiền). */
export function formatMoneyInput(digits: string): string {
  const clean = digits.replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, '');
  if (!clean) return '';
  return clean.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function formatScaledUnit(value: number, divisor: number, unit: string): string {
  const scaled = value / divisor;
  const rounded = Math.round(scaled * 100) / 100;
  const text = rounded.toString().replace('.', ',');
  return `${text} ${unit}`;
}

/** Tự động nhận diện số tiền ra chữ dễ đọc: "20000000" → "20 triệu đồng". */
export function describeVndAmount(digits: string): string {
  const clean = digits.replace(/[^0-9]/g, '');
  if (!clean) return '';
  const value = Number(clean);
  if (!Number.isFinite(value) || value <= 0) return '';

  if (value >= 1_000_000_000) return formatScaledUnit(value, 1_000_000_000, 'tỷ đồng');
  if (value >= 1_000_000) return formatScaledUnit(value, 1_000_000, 'triệu đồng');
  if (value >= 1_000) return formatScaledUnit(value, 1_000, 'nghìn đồng');
  return `${groupDigits(value)} đồng`;
}
