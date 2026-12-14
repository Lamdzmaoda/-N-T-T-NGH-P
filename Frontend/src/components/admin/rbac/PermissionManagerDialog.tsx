import { useEffect, useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Trash2, Plus, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useRbacStore } from "@/stores/useRbacStore";
import { getErrorMessage } from "@/lib/errorHandler";
import { toast } from "sonner";

const permissionSchema = z.object({
  name: z
    .string()
    .min(3, "Tên quyền phải có ít nhất 3 ký tự")
    .max(100, "Tên quyền tối đa 100 ký tự")
    .regex(
      /^[A-Za-z][A-Za-z0-9_]*$/,
      "Chỉ gồm chữ cái, số và dấu gạch dưới, bắt đầu bằng chữ",
    ),
  description: z.string().max(255, "Mô tả tối đa 255 ký tự").optional(),
});

type PermissionFormValues = z.infer<typeof permissionSchema>;

interface PermissionManagerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const PermissionManagerDialog = ({
  open,
  onOpenChange,
}: PermissionManagerDialogProps) => {
  const {
    permissions,
    loading,
    submitting,
    createPermission,
    deletePermission,
  } = useRbacStore();
  const [deleting, setDeleting] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PermissionFormValues>({
    resolver: zodResolver(permissionSchema),
    defaultValues: { name: "", description: "" },
  });

  useEffect(() => {
    if (open) reset({ name: "", description: "" });
  }, [open, reset]);

  const onSubmit = async (values: PermissionFormValues) => {
    try {
      await createPermission(values);
      toast.success(`Đã tạo quyền ${values.name.toUpperCase()}`);
      reset({ name: "", description: "" });
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể tạo quyền"));
    }
  };

  const handleDelete = async (name: string) => {
    try {
      setDeleting(name);
      await deletePermission(name);
      toast.success(`Đã xóa quyền ${name}`);
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể xóa quyền"));
    } finally {
      setDeleting(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base font-bold">
            Danh mục quyền
          </DialogTitle>
          <DialogDescription className="text-xs">
            Quyền chỉ xóa được khi chưa được gán cho vai trò nào.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex items-end gap-2 border-b border-border pb-3"
        >
          <div className="flex flex-1 flex-col gap-1">
            <label className="text-[11px] font-semibold text-foreground">
              Tên quyền <span className="text-destructive">*</span>
            </label>
            <Input
              placeholder="vd: REPORT_EXPORT"
              {...register("name")}
              className="h-8 text-xs uppercase"
            />
            {errors.name && (
              <span className="text-[11px] font-medium text-destructive">
                {errors.name.message}
              </span>
            )}
          </div>
          <div className="flex flex-1 flex-col gap-1">
            <label className="text-[11px] font-semibold text-foreground">
              Mô tả
            </label>
            <Input
              placeholder="Mô tả quyền"
              {...register("description")}
              className="h-8 text-xs"
            />
            {errors.description && (
              <span className="text-[11px] font-medium text-destructive">
                {errors.description.message}
              </span>
            )}
          </div>
          <Button type="submit" size="sm" disabled={submitting}>
            <Plus className="size-3.5" />
            Thêm
          </Button>
        </form>

        <div className="max-h-72 divide-y divide-border overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-xs text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              Đang tải quyền...
            </div>
          ) : permissions.length === 0 ? (
            <p className="py-8 text-center text-xs text-muted-foreground">
              Chưa có quyền nào
            </p>
          ) : (
            permissions.map((permission) => (
              <div
                key={permission.name}
                className="flex items-center justify-between gap-2 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate font-mono text-[11px] font-semibold text-foreground">
                    {permission.name}
                  </p>
                  <p className="truncate text-[10px] text-muted-foreground">
                    {permission.description || "Không có mô tả"}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <Badge variant="outline" className="text-[10px]">
                    {permission.roleCount ?? 0} vai trò
                  </Badge>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    disabled={
                      (permission.roleCount ?? 0) > 0 ||
                      deleting === permission.name
                    }
                    onClick={() => handleDelete(permission.name)}
                    title={
                      (permission.roleCount ?? 0) > 0
                        ? "Đang được vai trò sử dụng, không thể xóa"
                        : "Xóa quyền"
                    }
                  >
                    <Trash2 className="size-3.5 text-destructive" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PermissionManagerDialog;
