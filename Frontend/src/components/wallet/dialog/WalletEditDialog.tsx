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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useWalletStore } from "@/stores/useWalletStore";
import type { Wallet, WalletType } from "@/types/wallet";
import { WalletIncludeInTotalField, WalletTypePicker } from "./WalletDialogFields";

const walletUpdateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Tên ví không được để trống")
    .max(100, "Tên ví tối đa 100 ký tự"),
  type: z.enum(["CASH", "BANK", "E_WALLET", "CREDIT", "SAVING"], {
    message: "Vui lòng chọn loại ví",
  }),
  includeInTotal: z.boolean(),
});

type WalletUpdateFormValues = z.infer<typeof walletUpdateSchema>;

interface WalletEditDialogProps {
  wallet: Wallet | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const WalletEditDialog = ({ wallet, open, onOpenChange }: WalletEditDialogProps) => {
  const { updateWallet, submitting } = useWalletStore();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<WalletUpdateFormValues>({
    resolver: zodResolver(walletUpdateSchema),
    defaultValues: {
      name: "",
      type: "CASH",
      includeInTotal: true,
    },
  });

  useEffect(() => {
    if (wallet) {
      reset({
        name: wallet.name,
        type: wallet.type,
        includeInTotal: wallet.includeInTotal,
      });
    }
  }, [wallet, reset]);

  const selectedType = watch("type");
  const includeInTotal = watch("includeInTotal");

  const handleClose = () => {
    reset();
    onOpenChange(false);
  };

  const onSubmit = async (values: WalletUpdateFormValues) => {
    if (!wallet) return;
    const success = await updateWallet(wallet.id, values);
    if (success) {
      handleClose();
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-h-dvh overflow-y-auto overscroll-contain rounded-xl border-border bg-card sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-foreground">Cập nhật ví</DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Chỉnh sửa tên hiển thị hoặc trạng thái tính vào tổng tài sản.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4 py-2">
          {/* Tên ví */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="edit-name" className="text-xs font-semibold text-foreground">
              Tên ví <span className="text-destructive">*</span>
            </Label>
            <Input
              id="edit-name"
              placeholder="VD: Ví chính, MB Bank..."
              className="h-10 rounded-lg"
              {...register("name")}
              aria-invalid={!!errors.name}
            />
            {errors.name && (
              <span className="text-xs text-destructive font-medium">{errors.name.message}</span>
            )}
          </div>

          <WalletTypePicker
            value={selectedType}
            onChange={(value) => setValue("type", value, { shouldValidate: true })}
            error={errors.type?.message}
          />

          <WalletIncludeInTotalField
            checked={includeInTotal}
            onChange={(checked) => setValue("includeInTotal", checked)}
          />

          <DialogFooter className="mt-2 justify-between border-t border-border pt-3 md:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={submitting}
              className="rounded-lg px-4"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              className="rounded-lg px-4"
            >
              {submitting ? "Đang lưu..." : "Lưu thay đổi"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
