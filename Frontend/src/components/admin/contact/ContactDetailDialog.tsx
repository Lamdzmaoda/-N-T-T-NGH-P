import { useEffect } from "react";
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
import { Badge } from "@/components/ui/badge";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import type { ContactMessage } from "@/types/contact";
import { useContactAdminStore } from "@/stores/useContactAdminStore";
import { getErrorMessage } from "@/lib/errorHandler";
import { toast } from "sonner";
import { contactStatusLabel } from "./ContactFilterBar";

const schema = z.object({
  status: z.enum(["NEW", "READ", "REPLIED", "ARCHIVED"]),
  adminNote: z.string().max(5000, "Ghi chú tối đa 5000 ký tự").optional(),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  contact: ContactMessage | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const formatDateTime = (value?: string) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString("vi-VN");
};

const ContactDetailDialog = ({ contact, open, onOpenChange }: Props) => {
  const { updateContact, submitting } = useContactAdminStore();
  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { status: "NEW", adminNote: "" },
  });

  useEffect(() => {
    if (!open || !contact) return;
    reset({ status: contact.status, adminNote: contact.adminNote ?? "" });
  }, [open, contact, reset]);

  const onSubmit = async (values: FormValues) => {
    if (!contact) return;
    try {
      await updateContact(contact.id, {
        status: values.status,
        adminNote: values.adminNote,
      });
      toast.success("Đã cập nhật liên hệ");
      onOpenChange(false);
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể cập nhật liên hệ"));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-base font-bold">Chi tiết liên hệ</DialogTitle>
          <DialogDescription className="text-xs">
            {contact ? `Nhận lúc ${formatDateTime(contact.create_at)}` : "—"}
          </DialogDescription>
        </DialogHeader>

        {contact && (
          <div className="flex flex-col gap-3 text-xs">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="text-[10px] font-semibold uppercase text-muted-foreground">Người gửi</p>
                <p className="font-medium text-foreground">{contact.name}</p>
                <p className="text-muted-foreground">{contact.email}</p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase text-muted-foreground">Trạng thái hiện tại</p>
                <Badge variant="secondary" className="mt-1 text-[10px]">{contactStatusLabel(contact.status)}</Badge>
                <p className="mt-1 text-[10px] text-muted-foreground">IP: {contact.ipAddress || "—"}</p>
              </div>
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase text-muted-foreground">Chủ đề</p>
              <p className="text-foreground">{contact.subject || "—"}</p>
            </div>

            {contact.rating != null && (
              <p className="text-foreground">Đánh giá của người dùng · {contact.rating}/5 sao</p>
            )}

            <div>
              <p className="text-[10px] font-semibold uppercase text-muted-foreground">Nội dung</p>
              <p className="whitespace-pre-wrap border border-border bg-muted/20 p-2 text-foreground">
                {contact.message}
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-3 border-t border-border pt-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1">
                  <label className="font-semibold text-foreground">Cập nhật trạng thái</label>
                  <NativeSelect {...register("status")} className="h-8 text-xs">
                    <NativeSelectOption value="NEW">Mới</NativeSelectOption>
                    <NativeSelectOption value="READ">Đã đọc</NativeSelectOption>
                    <NativeSelectOption value="REPLIED">Đã phản hồi</NativeSelectOption>
                    <NativeSelectOption value="ARCHIVED">Lưu trữ</NativeSelectOption>
                  </NativeSelect>
                </div>
                <div className="flex flex-col gap-1 sm:col-span-2">
                  <label className="font-semibold text-foreground">Ghi chú nội bộ</label>
                  <textarea
                    {...register("adminNote")}
                    rows={3}
                    placeholder="Ghi chú cho admin..."
                    className="w-full resize-y border border-input bg-background px-3 py-2 text-xs text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50"
                  />
                  {errors.adminNote && (
                    <span className="text-[11px] text-destructive">{errors.adminNote.message}</span>
                  )}
                </div>
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)} disabled={submitting}>
                  Đóng
                </Button>
                <Button type="submit" size="sm" disabled={submitting}>
                  {submitting ? "Đang lưu..." : "Lưu cập nhật"}
                </Button>
              </DialogFooter>
            </form>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ContactDetailDialog;
