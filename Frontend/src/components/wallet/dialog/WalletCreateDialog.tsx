import { z } from "zod";
import { Controller, useForm } from "react-hook-form";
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
import { MoneyInput } from "@/components/ui/money-input";
import { Label } from "@/components/ui/label";
import { useWalletStore } from "@/stores/useWalletStore";
import type { WalletType } from "@/types/wallet";
import { WalletIncludeInTotalField, WalletTypePicker } from "./WalletDialogFields";

const walletCreateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Tên ví không được để trống")
    .max(100, "Tên ví tối đa 100 ký tự"),
  type: z.enum(["CASH", "BANK", "E_WALLET", "CREDIT", "SAVING"], {
    message: "Vui lòng chọn loại ví",
  }),
  initialBalance: z
    .number({ message: "Số dư phải là một số hợp lệ" })
    .min(0, "Số dư ban đầu không được âm"),
  includeInTotal: z.boolean(),
});

type WalletCreateFormValues = z.infer<typeof walletCreateSchema>;

interface WalletCreateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const WalletCreateDialog = ({ open, onOpenChange }: WalletCreateDialogProps) => {
  const { createWallet, submitting } = useWalletStore();

  const {
    control,
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<WalletCreateFormValues>({
    resolver: zodResolver(walletCreateSchema),
    defaultValues: {
      name: "",
      type: "CASH",
      initialBalance: 0,
      includeInTotal: true,
    },
  });

  const selectedType = watch("type");
  const includeInTotal = watch("includeInTotal");

  const handleClose = () => {
    reset();
    onOpenChange(false);
  };

  const onSubmit = async (values: WalletCreateFormValues) => {
    const success = await createWallet(values);
    if (success) {
      handleClose();
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-h-dvh overflow-y-auto overscroll-contain rounded-xl border-border bg-card sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-foreground">Thêm ví tài chính mới</DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Tạo tài khoản hoặc ví thanh toán để theo dõi biến động dòng tiền.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4 py-2">
          {/* Tên ví */}
          <div data-tour="wallet-field-name" className="flex flex-col gap-1.5">
            <Label htmlFor="name" className="text-xs font-semibold text-foreground">
              Tên ví <span className="text-destructive">*</span>
            </Label>
            <Input
              id="name"
              placeholder="VD: Ví chính, MB Bank, MoMo..."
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

          {/* Số dư ban đầu */}
          <div data-tour="wallet-field-balance" className="flex flex-col gap-1.5">
            <Label htmlFor="initialBalance" className="text-xs font-semibold text-foreground">
              Số dư ban đầu (VNĐ)
            </Label>
            <Controller
              control={control}
              name="initialBalance"
              render={({ field }) => (
                <MoneyInput
                  asNumber
                  name={field.name}
                  ref={field.ref}
                  value={field.value}
                  onBlur={field.onBlur}
                  onValueChange={field.onChange}
                              id="initialBalance"
                              placeholder="0"
                              className="h-10 rounded-lg"
                              aria-invalid={!!errors.initialBalance}
                />
              )}
            />
            {errors.initialBalance && (
              <span className="text-xs text-destructive font-medium">{errors.initialBalance.message}</span>
            )}
          </div>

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
              data-tour="wallet-field-submit"
              disabled={submitting}
              className="rounded-lg px-4"
            >
              {submitting ? "Đang tạo..." : "Tạo ví"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
