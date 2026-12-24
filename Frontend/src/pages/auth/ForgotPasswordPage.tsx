import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate } from "react-router";
import { z } from "zod";
import { ArrowLeft, BarChart3, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { AuthField } from "@/components/auth/authField";
import { PasswordStrength } from "@/components/auth/passwordStrength";
import { OtpVerificationCard } from "@/components/auth/OtpVerificationCard";
import { Button } from "@/components/ui/button";
import { authService } from "@/services/authService";
import { strongPasswordSchema } from "@/lib/passwordPolicy";
import { getErrorMessage } from "@/lib/errorHandler";
import "@/styles/auth/signin-page.css";

const emailSchema = z.object({
  email: z.string().min(1, "Vui lòng nhập email").email("Email không hợp lệ"),
});
type EmailValues = z.infer<typeof emailSchema>;

const resetSchema = z
  .object({
    password: strongPasswordSchema,
    confirmPassword: z.string().min(1, "Vui lòng xác nhận lại mật khẩu"),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "Mật khẩu xác nhận không khớp",
    path: ["confirmPassword"],
  });
type ResetValues = z.infer<typeof resetSchema>;

const ForgotPasswordPage = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState<"email" | "verify" | "reset">("email");
  const [email, setEmail] = useState("");
  const [verifiedOtp, setVerifiedOtp] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const emailForm = useForm<EmailValues>({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: "" },
  });
  const resetForm = useForm<ResetValues>({
    resolver: zodResolver(resetSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  const emailValue = emailForm.watch("email");
  const password = resetForm.watch("password") ?? "";
  const confirmPassword = resetForm.watch("confirmPassword") ?? "";

  const onSendOtp = emailForm.handleSubmit(async (values) => {
    setSubmitting(true);
    try {
      await authService.forgotPassword(values.email);
      setEmail(values.email);
      setStep("verify");
      toast.success("Mã OTP đã được gửi tới email của bạn");
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể gửi mã OTP"));
    } finally {
      setSubmitting(false);
    }
  });

  const handleVerifyOtp = async (otp: string) => {
    try {
      await authService.verifyResetOtp(email, otp);
      setVerifiedOtp(otp);
      setStep("reset");
      toast.success("Xác thực OTP thành công, hãy đặt mật khẩu mới");
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Mã OTP không chính xác hoặc đã hết hạn"),
      );
      throw error;
    }
  };

  const handleResendOtp = async () => {
    try {
      await authService.forgotPassword(email);
      toast.success("Đã gửi lại mã OTP mới");
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể gửi lại mã OTP"));
      throw error;
    }
  };

  const onReset = resetForm.handleSubmit(async (values) => {
    setSubmitting(true);
    try {
      await authService.resetPassword({
        email,
        otp: verifiedOtp,
        newPassword: values.password,
      });
      toast.success("Đặt lại mật khẩu thành công, hãy đăng nhập lại");
      navigate("/signin");
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể đặt lại mật khẩu"));
    } finally {
      setSubmitting(false);
    }
  });

  const changeEmail = () => {
    emailForm.setValue("email", email);
    setStep("email");
  };

  return (
    <main className="signin-page app-page-surface">
      <section className="recovery-card" aria-label="Khôi phục mật khẩu">
      <div className="w-full max-w-md">
        <div className="recovery-brand"><span className="signin-brand-icon"><BarChart3 aria-hidden="true" /></span><span>MoniQ</span></div>

        {step === "email" && (
          <>
            <h1 className="recovery-heading">
              Quên mật khẩu
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Nhập email đã đăng ký, chúng tôi sẽ gửi mã OTP 6 chữ số để đặt lại
              mật khẩu.
            </p>

            <form
              onSubmit={onSendOtp}
              className="auth-fields mt-6 space-y-3"
              noValidate
            >
              <AuthField
                id="email"
                label="Email"
                type="email"
                autoComplete="email"
                registerProps={emailForm.register("email")}
                value={emailValue}
                error={emailForm.formState.errors.email?.message}
              />
              <Button type="submit" className="recovery-submit w-full" disabled={submitting}>
                {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Gửi mã OTP
              </Button>
            </form>
          </>
        )}

        {step === "verify" && (
          <OtpVerificationCard
            email={email}
            title="Xác thực OTP"
            description={
              <>
                Mã OTP đã gửi tới{" "}
                <span className="font-medium text-foreground">{email}</span>.
                Mã có hiệu lực 10 phút.
              </>
            }
            verifyLabel="Xác nhận"
            onVerify={handleVerifyOtp}
            onResend={handleResendOtp}
            onBack={changeEmail}
            backLabel="Đổi email"
          />
        )}

        {step === "reset" && (
          <>
            <h1 className="recovery-heading">
              Đặt mật khẩu mới
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              OTP đã được xác thực. Nhập mật khẩu mới cho tài khoản{" "}
              <span className="font-medium text-foreground">{email}</span>.
            </p>

            <form
              onSubmit={onReset}
              className="auth-fields mt-6 space-y-3"
              noValidate
            >
              <AuthField
                id="password"
                label="Mật khẩu mới"
                type="password"
                autoComplete="new-password"
                registerProps={resetForm.register("password")}
                value={password}
                error={resetForm.formState.errors.password?.message}
              />
              <PasswordStrength password={password} />
              <AuthField
                id="confirmPassword"
                label="Nhập lại mật khẩu mới"
                type="password"
                autoComplete="new-password"
                registerProps={resetForm.register("confirmPassword")}
                value={confirmPassword}
                error={resetForm.formState.errors.confirmPassword?.message}
              />
              <Button type="submit" className="recovery-submit w-full" disabled={submitting}>
                {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Đặt lại mật khẩu
              </Button>
            </form>
          </>
        )}
        <Link to="/signin" className="recovery-back inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Quay lại đăng nhập
        </Link>
      </div>
      </section>
      <p className="signin-footer">MoniQ · Đồng hành cùng bạn trong mỗi kế hoạch tài chính</p>
    </main>
  );
};

export default ForgotPasswordPage;
