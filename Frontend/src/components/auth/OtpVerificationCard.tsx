import { useEffect, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { OtpCodeInput } from "./OtpCodeInput";

const OTP_TTL_SECONDS = 300;
const RESEND_COOLDOWN_SECONDS = 60;

type OtpVerificationCardProps = {
  email: string;
  title?: string;
  description?: ReactNode;
  verifyLabel?: string;
  backLabel?: string;
  onVerify: (otp: string) => Promise<void>;
  onResend: () => Promise<void>;
  onBack?: () => void;
};

export function OtpVerificationCard({
  email,
  title = "Xác thực email",
  description,
  verifyLabel = "Xác nhận",
  backLabel = "Quay lại đổi email",
  onVerify,
  onResend,
  onBack,
}: OtpVerificationCardProps) {
  const [otp, setOtp] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [countDown, setCountDown] = useState(OTP_TTL_SECONDS);
  const [resendCooldown, setResendCooldown] = useState(RESEND_COOLDOWN_SECONDS);

  useEffect(() => {
    const timer = setInterval(() => {
      setCountDown((prev) => (prev > 0 ? prev - 1 : 0));
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (otp.length !== 6 || submitting) return;
    setSubmitting(true);
    try {
      await onVerify(otp);
    } catch {
      // Caller đã hiển thị lỗi; giữ nguyên trạng thái form
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0 || submitting) return;
    setSubmitting(true);
    try {
      await onResend();
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      setCountDown(OTP_TTL_SECONDS);
      setOtp("");
    } catch {
      // Caller đã hiển thị lỗi
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full">
      <div className="mb-8">
        <h1 className="text-3xl font-medium leading-tight text-foreground">
          {title}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {description ?? (
            <>
              Nhập mã 6 chữ số đã gửi tới{" "}
              <span className="font-medium text-foreground">{email}</span>
            </>
          )}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <OtpCodeInput value={otp} onChange={setOtp} disabled={submitting} />

        <div className="flex items-center justify-between gap-4 text-xs text-muted-foreground">
          <span>
            Mã hết hạn sau{" "}
            <span className="font-mono font-medium tabular-nums text-foreground">
              {formatTime(countDown)}
            </span>
          </span>
          <button
            type="button"
            onClick={handleResend}
            disabled={resendCooldown > 0 || submitting}
            className="cursor-pointer font-medium text-foreground underline-offset-4 transition-colors hover:underline disabled:cursor-default disabled:text-muted-foreground disabled:no-underline"
          >
            {resendCooldown > 0
              ? `Gửi lại sau ${resendCooldown}s`
              : "Gửi lại mã OTP"}
          </button>
        </div>

        <div className="flex flex-col gap-2">
          <Button
            type="submit"
            disabled={submitting || otp.length !== 6}
            className="h-11 w-full gap-2 rounded-lg text-sm font-medium"
          >
            {submitting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                <span>Đang xác thực</span>
              </>
            ) : (
              <span>{verifyLabel}</span>
            )}
          </Button>
          {onBack && (
            <Button
              type="button"
              variant="ghost"
              onClick={onBack}
              className="h-9 w-full gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="size-4" />
              {backLabel}
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}