import { z } from "zod";
import {  useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";


const createGroupSchema = z.object({
  name: z.string().trim().min(1, "Vui lòng nhập tên nhóm").max(100, "Tối đa 100 ký tự"),
});

export function CreateGroupDialog({
  open,
  onOpenChange,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (name: string) => Promise<boolean>;
}) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof createGroupSchema>>({
    resolver: zodResolver(createGroupSchema),
    defaultValues: { name: "" },
  });

  const handleSave = async (values: z.infer<typeof createGroupSchema>) => {
    const ok = await onSubmit(values.name);
    if (ok) {
      reset();
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Tạo nhóm chi tiêu mới</DialogTitle>
          <DialogDescription>Tạo sổ chung cho chuyến đi, ăn uống hoặc phòng trọ.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(handleSave)} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label>Tên nhóm</Label>
            <Input {...register("name")} placeholder="Ví dụ: Đà Lạt 3N2Đ" />
            {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Hủy
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
              Tạo nhóm
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}