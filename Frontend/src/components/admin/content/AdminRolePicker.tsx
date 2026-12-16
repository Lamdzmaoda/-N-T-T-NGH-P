import type { AdminRoleOption } from "@/types/User";

interface AdminRolePickerProps {
  value: string[];
  onChange: (next: string[]) => void;
  options: AdminRoleOption[];
  error?: string;
}

const FALLBACK: AdminRoleOption[] = [{ name: "USER" }, { name: "ADMIN" }];

export const AdminRolePicker = ({
  value,
  onChange,
  options,
  error,
}: AdminRolePickerProps) => {
  const choices = options.length > 0 ? options : FALLBACK;

  return (
    <div className="flex flex-col gap-1">
      <label className="font-semibold text-foreground">
        Vai trò <span className="text-destructive">*</span>
      </label>
      <div className="flex flex-wrap items-center gap-3 border border-input bg-transparent px-2.5 py-2">
        {choices.map((role) => (
          <label
            key={role.name}
            className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-foreground"
          >
            <input
              type="checkbox"
              className="size-3.5 cursor-pointer accent-primary"
              checked={value.includes(role.name)}
              onChange={(e) =>
                onChange(
                  e.target.checked
                    ? [...value, role.name]
                    : value.filter((name) => name !== role.name),
                )
              }
            />
            {role.name}
          </label>
        ))}
      </div>
      {error && (
        <span className="text-[11px] font-medium text-destructive">{error}</span>
      )}
    </div>
  );
};