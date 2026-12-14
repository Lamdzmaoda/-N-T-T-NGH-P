import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useRbacStore } from "@/stores/useRbacStore";
import { getErrorMessage } from "@/lib/errorHandler";
import { toast } from "sonner";
import type { PermissionItem, RoleDetail } from "@/types/rbac";

const roleSchema = z.object({
  name: z
    .string()
    .min(2, "Tên vai trò phải có ít nhất 2 ký tự")
    .max(50, "Tên vai trò tối đa 50 ký tự")
    .regex(
      /^[A-Za-z][A-Za-z0-9_]*$/,
      "Chỉ gồm chữ cái, số và dấu gạch dưới, bắt đầu bằng chữ",
    ),
  description: z.string().max(255, "Mô tả tối đa 255 ký tự").optional(),
  permissions: z.array(z.string()),
});

type RoleFormValues = z.infer<typeof roleSchema>;

interface RoleFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  role?: RoleDetail | null;
  permissions: PermissionItem[];
}

const RoleFormDialog = ({
  open,
  onOpenChange,
  role,
  permissions,
}: RoleFormDialogProps) => {
  const { createRole, updateRole, submitting } = useRbacStore();
  const [keyword, setKeyword] = useState("");
  const isEdit = Boolean(role);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<RoleFormValues>({
    resolver: zodResolver(roleSchema),
    defaultValues: { name: "", description: "", permissions: [] },
  });

  const selected = watch("permissions");

  useEffect(() => {
    if (!open) return;
    setKeyword("");
    reset({
      name: role?.name ?? "",
      description: role?.description ?? "",
      permissions: role?.permissions?.map((item) => item.name) ?? [],
    });
  }, [open, role, reset]);

  const visiblePermissions = useMemo(() => {
    const key = keyword.trim().toUpperCase();
    if (!key) return permissions;
    return permissions.filter(
      (permission) =>
        permission.name.toUpperCase().includes(key) ||
        (permission.description ?? "").toUpperCase().includes(key),
    );
  }, [permissions, keyword]);

  const togglePermission = (name: string, checked: boolean) => {
    setValue(
      "permissions",
      checked ? [...selected, name] : selected.filter((item) => item !== name),
      { shouldValidate: true },
    );
  };

  const onSubmit = async (values: RoleFormValues) => {
    try {
      if (isEdit && role) {
        await updateRole(role.name, {
          description: values.description,
          permissions: values.permissions,
        });
        toast.success(`Đã cập nhật vai trò ${role.name}`);
      } else {
        await createRole({
          name: values.name,
          description: values.description,
          permissions: values.permissions,
        });
        toast.success(`Đã tạo vai trò ${values.name.toUpperCase()}`);
      }
      onOpenChange(false);
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể lưu vai trò"));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base font-bold">
            {isEdit ? `Phân quyền vai trò ${role?.name}` : "Thêm vai trò mới"}
          </DialogTitle>
          <DialogDescription className="text-xs">
            Quyền được gán sẽ nằm trong JWT của người dùng thuộc vai trò này (áp
            dụng từ lần đăng nhập kế tiếp).
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex flex-col gap-3 py-2 text-xs"
        >
          <div className="flex flex-col gap-1">
            <label className="font-semibold text-foreground">
              Tên vai trò <span className="text-destructive">*</span>
            </label>
            <Input
              placeholder="vd: ACCOUNTANT"
              disabled={isEdit}
              {...register("name")}
              className="h-8 text-xs uppercase"
            />
            {errors.name && (
              <span className="text-[11px] font-medium text-destructive">
                {errors.name.message}
              </span>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-semibold text-foreground">Mô tả</label>
            <Input
              placeholder="Mô tả ngắn về vai trò"
              {...register("description")}
              className="h-8 text-xs"
            />
            {errors.description && (
              <span className="text-[11px] font-medium text-destructive">
                {errors.description.message}
              </span>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <label className="font-semibold text-foreground">
                Quyền ({selected.length}/{permissions.length})
              </label>
              <Input
                placeholder="Tìm quyền..."
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                className="h-7 w-40 text-xs"
              />
            </div>
            <div className="grid max-h-56 grid-cols-1 gap-1.5 overflow-y-auto border border-border bg-muted/20 p-2 sm:grid-cols-2">
              {visiblePermissions.length === 0 ? (
                <p className="col-span-full py-4 text-center text-[11px] text-muted-foreground">
                  Không có quyền phù hợp
                </p>
              ) : (
                visiblePermissions.map((permission) => (
                  <label
                    key={permission.name}
                    className="flex cursor-pointer items-start gap-1.5 text-[11px] font-medium text-foreground"
                  >
                    <input
                      type="checkbox"
                      className="mt-0.5 size-3.5 cursor-pointer accent-primary"
                      checked={selected.includes(permission.name)}
                      onChange={(event) =>
                        togglePermission(permission.name, event.target.checked)
                      }
                    />
                    <span className="min-w-0">
                      <span className="block truncate font-mono text-[11px]">
                        {permission.name}
                      </span>
                      {permission.description && (
                        <span className="block truncate text-[10px] text-muted-foreground">
                          {permission.description}
                        </span>
                      )}
                    </span>
                  </label>
                ))
              )}
            </div>
            <div className="flex flex-wrap gap-1">
              {selected.slice(0, 6).map((name) => (
                <Badge key={name} variant="secondary" className="text-[10px]">
                  {name}
                </Badge>
              ))}
              {selected.length > 6 && (
                <Badge variant="outline" className="text-[10px]">
                  +{selected.length - 6}
                </Badge>
              )}
            </div>
          </div>

          <DialogFooter className="mt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Hủy
            </Button>
            <Button type="submit" size="sm" disabled={submitting}>
              {submitting
                ? "Đang lưu..."
                : isEdit
                  ? "Lưu phân quyền"
                  : "Tạo vai trò"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default RoleFormDialog;
