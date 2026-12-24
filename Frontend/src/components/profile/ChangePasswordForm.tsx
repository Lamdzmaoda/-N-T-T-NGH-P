import { getErrorMessage } from "@/lib/errorHandler";
import { authService } from "@/services/authService";
import { strongPasswordSchema } from "@/lib/passwordPolicy";
import { zodResolver } from "@hookform/resolvers/zod";
import { EyeGlyph } from "../auth/authField";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import z from "zod";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { Label } from "../ui/label";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { Loader2 } from "lucide-react";
import { LockIcon } from "@phosphor-icons/react";

const changePasswordSchema = z
  .object({
    oldPassword: z.string().min(1, "Vui lòng nhập mật khẩu hiện tại"),
    newPassword: strongPasswordSchema,
    confirmPassword: z.string().min(1, "Vui lòng xác nhận lại mật khẩu mới"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Mật khẩu xác nhận không khớp",
    path: ["confirmPassword"],
  })
  .refine((data) => data.oldPassword !== data.newPassword, {
    message: "Mật khẩu mới không được trùng với mật khẩu cũ",
    path: ["newPassword"],
  });
type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;

const passwordFields = [
  { name: "oldPassword", label: "Mật khẩu hiện tại", placeholder: "••••••••" },
  { name: "newPassword", label: "Mật khẩu mới", placeholder: "Ít nhất 8 ký tự, gồm số và ký tự đặc biệt" },
  { name: "confirmPassword", label: "Xác nhận mật khẩu mới", placeholder: "Nhập lại mật khẩu mới" },
] as const;

const ChangePasswordForm = () => {
  const [visible, setVisible] = useState<Partial<Record<keyof ChangePasswordFormValues, boolean>>>({});

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting: isChanging },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      oldPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });
  const onSubmit = async (data: ChangePasswordFormValues) => {
    try {
      await authService.changePassword({
        oldPassword: data.oldPassword,
        newPassword: data.newPassword,
        confirmPassword: data.confirmPassword,
      });
      toast.success("Đổi mật khẩu thành công!");
      setVisible({});
      reset();
    } catch (error) {
      toast.error(getErrorMessage(error, "Đổi mật khẩu thất bại!"));
    }
  };
  return (
    <Card className="border-border bg-card">
      <CardHeader>
        <CardTitle className="text-lg text-foreground">Đổi mật khẩu</CardTitle>
        <CardDescription className="text-muted-foreground">
          Để bảo vệ tài khoản, không nên sử dụng mật khẩu đã từng dùng ở nơi
          khác.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {passwordFields.map(({ name, label, placeholder }) => {
              const shown = visible[name] ?? false;
              const error = errors[name];
              return (
                <div key={name} className={name === "oldPassword" ? "space-y-1.5 sm:col-span-2" : "space-y-1.5"}>
                  <Label htmlFor={name} className="text-xs font-medium text-foreground">
                    {label}
                  </Label>
                  <div className="auth-fields relative">
                    <Input
                      id={name}
                      type={shown ? "text" : "password"}
                      autoComplete={name === "oldPassword" ? "current-password" : "new-password"}
                      placeholder={placeholder}
                      {...register(name)}
                      aria-invalid={!!error}
                      aria-describedby={error ? name + "-error" : undefined}
                      className="bg-background pr-10"
                    />
                    <button
                      type="button"
                      className="eye top-0! right-1!"
                      aria-label={(shown ? "Ẩn " : "Hiện ") + label.toLowerCase()}
                      aria-pressed={shown}
                      aria-controls={name}
                      onClick={() => setVisible((prev) => ({ ...prev, [name]: !prev[name] }))}
                    >
                      <EyeGlyph />
                    </button>
                  </div>
                  {error && <p id={name + "-error"} className="text-xs text-destructive">{error.message}</p>}
                </div>
              );
            })}
          </div>
          <div className="pt-2 flex justify-end">
            <Button
              type="submit"
              variant="outline"
              disabled={isChanging}
              className="gap-2 cursor-pointer"
            >
              {isChanging ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LockIcon className="h-4 w-4" />
              )}
              Đổi mật khẩu
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};

export default ChangePasswordForm;
