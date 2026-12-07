import { Car, Check, Gift, GraduationCap, HeartPulse, House, Laptop, PiggyBank, Plane, Target, Wallet } from "lucide-react";

const icons = [
  { key: "piggy-bank", label: "Heo đất", Icon: PiggyBank },
  { key: "target", label: "Mục tiêu", Icon: Target },
  { key: "house", label: "Nhà ở", Icon: House },
  { key: "car", label: "Xe", Icon: Car },
  { key: "plane", label: "Du lịch", Icon: Plane },
  { key: "graduation-cap", label: "Học tập", Icon: GraduationCap },
  { key: "laptop", label: "Công nghệ", Icon: Laptop },
  { key: "heart-pulse", label: "Sức khỏe", Icon: HeartPulse },
  { key: "gift", label: "Quà tặng", Icon: Gift },
  { key: "wallet", label: "Ví", Icon: Wallet },
];

const colors = [
  ["#2563EB", "Xanh dương"], ["#10B981", "Xanh ngọc"], ["#F43F5E", "Hồng đỏ"],
  ["#F59E0B", "Hổ phách"], ["#8B5CF6", "Tím"], ["#06B6D4", "Xanh lam"],
  ["#EC4899", "Hồng"], ["#6366F1", "Chàm"], ["#14B8A6", "Xanh mòng két"], ["#64748B", "Xám"],
];

export function GoalIcon({ icon, color }: { icon?: string | null; color?: string | null }) {
  const Icon = icons.find((item) => item.key === icon)?.Icon ?? PiggyBank;
  return (
    <span aria-hidden="true" style={{ backgroundColor: color || "#10B981" }}
      className="grid size-10 shrink-0 place-items-center rounded-xl text-white shadow-xs">
      <Icon className="size-5" />
    </span>
  );
}

export function GoalAppearancePicker({ icon, color, onIconChange, onColorChange }: {
  icon: string; color: string; onIconChange: (value: string) => void; onColorChange: (value: string) => void;
}) {
  return (
    <>
      <fieldset className="min-w-0">
        <legend className="mb-2 text-sm font-medium">Biểu tượng</legend>
        <div className="flex flex-wrap gap-2">
          {icons.map(({ key, label, Icon }) => (
            <button key={key} type="button" aria-label={label} title={label} aria-pressed={icon === key}
              onClick={() => onIconChange(key)}
              className="grid size-9 place-items-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 aria-pressed:border-blue-600 aria-pressed:bg-blue-50 aria-pressed:text-blue-700">
              <Icon className="size-4" aria-hidden="true" />
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="min-w-0">
        <legend className="mb-2 text-sm font-medium">Màu sắc</legend>
        <div className="flex flex-wrap items-center gap-2">
          {colors.map(([hex, label]) => (
            <button key={hex} type="button" aria-label={label} title={label} aria-pressed={color.toUpperCase() === hex}
              onClick={() => onColorChange(hex)} style={{ backgroundColor: hex }}
              className="grid size-7 place-items-center rounded-full text-white aria-pressed:ring-2 aria-pressed:ring-slate-700 aria-pressed:ring-offset-2">
              {color.toUpperCase() === hex && <Check className="size-4" aria-hidden="true" />}
            </button>
          ))}
          <input type="color" aria-label="Chọn màu tùy chỉnh" value={color} onChange={(event) => onColorChange(event.target.value)}
            className="h-7 w-9 cursor-pointer rounded border border-slate-200 bg-white" />
        </div>
      </fieldset>
    </>
  );
}
