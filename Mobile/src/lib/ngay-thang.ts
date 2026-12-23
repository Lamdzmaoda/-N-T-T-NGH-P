/** Các hàm hiển thị ngày giờ tiếng Việt dùng chung. */

const THU = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

export function loiChao(gio: number): string {
  if (gio < 11) return 'Chào buổi sáng';
  if (gio < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
}

/** 03/12/2026 → "Thứ Năm, 03/12/2026" */
export function nhanNgayDayDu(date: Date): string {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  return `${THU[date.getDay()]}, ${dd}/${mm}/${date.getFullYear()}`;
}

function dauNgay(date: Date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** "Hôm nay" / "Hôm qua" / "05/12" */
export function nhanNgay(dateStr: string): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'Khác';
  const diff = Math.round((dauNgay(new Date()).getTime() - dauNgay(d).getTime()) / 86_400_000);
  if (diff === 0) return 'Hôm nay';
  if (diff === 1) return 'Hôm qua';
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/** "08:45" */
export function nhanGio(dateStr: string): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** "10 phút trước" hoặc "09:00 · Hôm nay" */
export function thoiGianTuongDoi(dateStr: string): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  const diff = Date.now() - d.getTime();
  if (diff >= 0 && diff < 60 * 60_000) {
    return `${Math.max(1, Math.round(diff / 60_000))} phút trước`;
  }
  return `${nhanGio(dateStr)} · ${nhanNgay(dateStr)}`;
}

/** 12 → "T12" */
export function nhanThang(month: number): string {
  return `T${month}`;
}
