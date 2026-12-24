import { z } from "zod";
import { useForm, useWatch } from "react-hook-form";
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
import { useState } from "react";
import type { ExpenseGroupInvitationPreview } from "@/types/group";
import { useGroupStore } from "@/stores/useGroupStore";
import { getErrorMessage } from "@/lib/errorHandler";


const joinGroupSchema = z.object({
  token: z.string().trim().min(8, "Vui lòng dán mã mời hợp lệ"),
});

export function JoinGroupDialog({
  open,
  onOpenChange,
  onJoin,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onJoin: (token: string) => Promise<boolean>;
}) {
  const previewInvitation = useGroupStore(state => state.previewInvitation);
  const [preview, setPreview] = useState<ExpenseGroupInvitationPreview | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof joinGroupSchema>>({
    resolver: zodResolver(joinGroupSchema),
    defaultValues: { token: "" },
  });

  const token = useWatch({ control, name: "token" });

  const handlePreview = async () => {
    setPreviewError(null);
    setPreview(null);
    try {
      const info = await previewInvitation(token.trim());
      setPreview(info);
    } catch (error) {
      setPreviewError(getErrorMessage(error, "Mã mời không hợp lệ hoặc đã hết hạn."));
    }
  };

  const handleJoin = async (values: z.infer<typeof joinGroupSchema>) => {
    const ok = await onJoin(values.token);
    if (ok) {
      reset();
      setPreview(null);
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Tham gia nhóm bằng mã mời</DialogTitle>
          <DialogDescription>Dán mã mời để xem trước thông tin nhóm và gửi yêu cầu tham gia.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(handleJoin)} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label>Mã mời</Label>
            <div className="flex gap-2">
              <Input {...register("token")} placeholder="Dán token mời..." className="flex-1" />
              <Button type="button" variant="outline" onClick={handlePreview} disabled={!token.trim()}>
                Kiểm tra
              </Button>
            </div>
            {errors.token && <p className="text-xs text-destructive">{errors.token.message}</p>}
            {previewError && <p className="text-xs text-destructive">{previewError}</p>}
            {preview && (
              <div className="rounded-lg border border-border bg-muted/40 p-3 text-xs">
                <p className="font-semibold text-foreground">Nhóm: {preview.name}</p>
                <p className="text-muted-foreground">Chủ nhóm: {preview.ownerDisplayName}</p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Đóng
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
              Gửi yêu cầu tham gia
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}