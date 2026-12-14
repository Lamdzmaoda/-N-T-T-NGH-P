import { Button } from "@/components/ui/button";

export function HistoryFooter({
  data, disabled, onChange,
}: {
  data: { page: number; size: number; totalElements: number };
  disabled: boolean;
  onChange: (page: number, size: number) => void;
}) {
  const { page, size, totalElements } = data;
  const pages = Math.max(1, Math.ceil(totalElements / size));
  const first = totalElements ? page * size + 1 : 0;
  const last = Math.min((page + 1) * size, totalElements);
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border bg-card py-2 text-xs">
      <div className="flex items-center gap-2">
        <select
          aria-label="Số bản ghi mỗi trang"
          className="h-8 rounded-md border border-input bg-background px-2 text-foreground"
          disabled={disabled}
          value={size}
          onChange={(event) => onChange(0, Number(event.target.value))}
        >
          {[10, 20, 50].map((n) => (
            <option key={n} value={n}>{n} dòng</option>
          ))}
        </select>
        <span className="text-muted-foreground" aria-live="polite">
          {first}–{last} / {totalElements}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <Button type="button" variant="outline" size="sm"
          disabled={disabled || page === 0}
          onClick={() => onChange(page - 1, size)}>
          Trước
        </Button>
        <span className="tabular-nums">Trang {page + 1} / {pages}</span>
        <Button type="button" variant="outline" size="sm"
          disabled={disabled || page + 1 >= pages}
          onClick={() => onChange(page + 1, size)}>
          Sau
        </Button>
      </div>
    </div>
  );
}
