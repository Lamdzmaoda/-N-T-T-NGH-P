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
  groupType: z.enum(["BILL_SPLIT", "FAMILY_FINANCE"]),
});

export function CreateGroupDialog({
  open,
  onOpenChange,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (name: string, groupType: z.infer<typeof createGroupSchema>["groupType"]) => Promise<boolean>;
}) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof createGroupSchema>>({
    resolver: zodResolver(createGroupSchema),
    defaultValues: { name: "", groupType: "BILL_SPLIT" },
  });

  const handleSave = async (values: z.infer<typeof createGroupSchema>) => {
    const ok = await onSubmit(values.name, values.groupType);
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
          <DialogDescription>Chọn cách theo dõi chi tiêu. Loại nhóm được cố định sau khi tạo.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(handleSave)} className="flex flex-col gap-4">
          <div className="grid gap-2">
            <Label htmlFor="group-type">Loại nhóm</Label>
            <select id="group-type" className="h-9 rounded-md border border-input bg-background px-3 text-sm" {...register("groupType")}>
              <option value="BILL_SPLIT">Chia tiền và hoàn trả</option>
              <option value="FAMILY_FINANCE">Gia đình · Theo dõi ngân sách</option>
            </select>
            {errors.groupType && <p className="text-xs text-destructive">{errors.groupType.message}</p>}
            <p className="text-xs text-muted-foreground">Nhóm gia đình chỉ tổng hợp các khoản chi được chia sẻ từ ví cá nhân. Không giữ tiền hay tạo công nợ.</p>
          </div>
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