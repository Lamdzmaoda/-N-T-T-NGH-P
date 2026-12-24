/* Lucian UX/UI Prompt #404 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#404 */
import { useEffect, useRef, useState } from "react";
import { useForm, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate } from "react-router";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { BarChart3 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/useAuthStore";
import { strongPasswordSchema } from "@/lib/passwordPolicy";
import OtpVerificationView from "./OtpVerificationView";
import { AuthField } from "./authField";
import { PasswordStrength } from "./passwordStrength";
import "@/styles/auth/auth-fields.css";
import "@/styles/auth/signup-form.css";

const signUpSchema = z
  .object({
    full_name: z.string().min(1, "Họ và tên bắt buộc phải có"),
    username: z
      .string()
      .min(3, "Tên đăng nhập phải có ít nhất 3 ký tự")
      .regex(
        /^[a-zA-Z0-9_]+$/,
        "Tên đăng nhập chỉ gồm chữ, số và dấu gạch dưới",
      ),
    email: z.string().email("Địa chỉ email không hợp lệ"),
    dob: z
      .string()
      .min(1, "Vui lòng chọn ngày sinh")
      .refine((val) => {
        const parsed = new Date(`${val}T00:00:00`);
        if (Number.isNaN(parsed.getTime())) return false;
        const today = new Date();
        let age = today.getFullYear() - parsed.getFullYear();
        const m = today.getMonth() - parsed.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < parsed.getDate())) {
          age -= 1;
        }
        return age >= 18;
      }, "Bạn phải đủ 18 tuổi trở lên"),
    password: strongPasswordSchema,
    confirm_password: z.string().min(1, "Vui lòng xác nhận lại mật khẩu"),
    terms: z.boolean().refine((val) => val === true, {
      message: "Bạn phải đồng ý với điều khoản dịch vụ để tiếp tục",
    }),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "Mật khẩu xác nhận không khớp",
    path: ["confirm_password"],
  });

type SignupFormValues = z.infer<typeof signUpSchema>;

export function SignupForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const { signUp } = useAuthStore();
  const navigate = useNavigate();

  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [shakeTick, setShakeTick] = useState(0);
  const [serverError, setServerError] = useState<string | null>(null);
  const [phase, setPhase] = useState<"idle" | "busy" | "ok">("idle");

  const formRef = useRef<HTMLFormElement>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { terms: true },
  });

  const values = watch();
  const password = values.password ?? "";

  // Rung tất cả field đang lỗi + focus field đầu tiên
  useEffect(() => {
    if (shakeTick === 0) return;
    const fields =
      formRef.current?.querySelectorAll<HTMLElement>(
        '.field[data-invalid="true"]',
      );
    if (!fields || fields.length === 0) return;
    fields.forEach((el) => {
      el.classList.remove("is-shake");
      void el.offsetWidth;
      el.classList.add("is-shake");
    });
    fields[0].querySelector("input")?.focus({ preventScroll: true });
  }, [shakeTick]);

  const onValid = async (data: SignupFormValues) => {
    setServerError(null);
    setPhase("busy");
    try {
      await signUp(data);
      setPhase("ok");
      await new Promise((resolve) => setTimeout(resolve, 520));
      setPendingEmail(data.email);
    } catch (error: unknown) {
      setPhase("idle");
      const res = (error as { response?: { data?: { message?: string } } })
        ?.response?.data;
      setServerError(
        res?.message ||
          "Không thể tạo tài khoản. Vui lòng kiểm tra lại thông tin.",
      );
    }
  };

  const onInvalid = (_errs: FieldErrors<SignupFormValues>) => {
    setShakeTick((t) => t + 1);
  };

  const handleGoogleLogin = () => {
    const clientId =
      "439501246780-4ivum8o87k04h63qciepbec81p12ljn8.apps.googleusercontent.com";
   const redirectUri = `${window.location.origin}/oauth2/callback`;
    const rootUrl = "https://accounts.google.com/o/oauth2/v2/auth";

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "openid email profile",
      access_type: "offline",
      prompt: "consent",
    });
    window.location.href = `${rootUrl}?${params.toString()}`;
  };

  if (pendingEmail) {
    return (
      <div className={cn("w-full max-w-[560px]", className)} {...props}>
        <OtpVerificationView
          email={pendingEmail}
          onSuccess={() => navigate("/")}
          onBack={() => setPendingEmail(null)}
        />
      </div>
    );
  }

  const message = errors.terms?.message ?? serverError;

  return (
    <div className={cn("w-full max-w-[560px]", className)} {...props}>
      <div className="signin-intro">
        <div className="signin-brand"><span className="signin-brand-icon"><BarChart3 aria-hidden="true" /></span><span>MoniQ</span></div>
        <h1>Tạo tài khoản MoniQ</h1>
        <p>Chào mừng bạn! Hãy đăng ký để bắt đầu.</p>
      </div>

      <form
        ref={formRef}
        onSubmit={handleSubmit(onValid, onInvalid)}
        className="auth-fields"
        noValidate
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <AuthField
            id="full_name"
            label="Họ và tên"
            autoComplete="name"
            registerProps={register("full_name")}
            value={values.full_name}
            error={errors.full_name?.message}
          />
          <AuthField
            id="username"
            label="Tên đăng nhập"
            autoComplete="username"
            registerProps={register("username")}
            value={values.username}
            error={errors.username?.message}
          />
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <AuthField
            id="email"
            label="Email"
            type="email"
            autoComplete="email"
            registerProps={register("email")}
            value={values.email}
            error={errors.email?.message}
          />
          <AuthField
            id="dob"
            label="Ngày sinh"
            type="date"
            autoComplete="bday"
            registerProps={register("dob")}
            value={values.dob}
            error={errors.dob?.message}
          />
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <AuthField
            id="password"
            label="Mật khẩu"
            type="password"
            autoComplete="new-password"
            registerProps={register("password")}
            value={values.password}
            error={errors.password?.message}
          />
          <AuthField
            id="confirm_password"
            label="Xác nhận mật khẩu"
            type="password"
            autoComplete="new-password"
            registerProps={register("confirm_password")}
            value={values.confirm_password}
            error={errors.confirm_password?.message}
          />
        </div>

        <PasswordStrength password={password} />

        <div className="mt-4 flex items-start gap-2">
          <input
            type="checkbox"
            id="terms"
            {...register("terms")}
            className="mt-0.5 size-4 cursor-pointer rounded border-border accent-primary"
          />
          <label
            htmlFor="terms"
            className="cursor-pointer select-none text-xs leading-relaxed text-muted-foreground"
          >
            Tôi đồng ý với{" "}
            <span className="font-medium text-foreground">
              Điều khoản dịch vụ
            </span>{" "}
            và{" "}
            <span className="font-medium text-foreground">
              Chính sách bảo mật
            </span>{" "}
            của MoniQ
          </label>
        </div>

        <p
          id="signup-error"
          className="msg"
          data-on={Boolean(message)}
          aria-live="polite"
        >
          {message ?? ""}
        </p>

        <button
          type="submit"
          className="go"
          data-phase={phase}
          disabled={phase !== "idle"}
          aria-busy={phase === "busy"}
        >
          <span className="label">Tạo tài khoản</span>
          <i className="spinner" aria-hidden="true" />
          <svg className="check" viewBox="0 0 22 22" aria-hidden="true">
            <path d="M5.5 11.5l4 4L17 7.5" />
          </svg>
        </button>
      </form>

      <div className="my-4 flex items-center gap-3 text-xs text-muted-foreground before:flex-1 before:border-t before:border-border after:flex-1 after:border-t after:border-border">
        hoặc
      </div>

      <Button
        type="button"
        variant="outline"
        onClick={handleGoogleLogin}
        className="h-11 w-full gap-2 rounded-lg border-border bg-card text-sm font-medium text-foreground dark:border-border dark:bg-card"
      >
        <svg className="size-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
          />
        </svg>
        <span>Tiếp tục với Google</span>
      </Button>

      <p className="mt-4 text-center text-sm text-muted-foreground">
        Đã có tài khoản?{" "}
        <Link
          to="/signin"
          className="inline-flex min-h-8 items-center rounded-sm font-semibold text-foreground underline underline-offset-4 hover:decoration-primary focus-visible:outline-2 focus-visible:outline-ring"
        >
          Đăng nhập
        </Link>
      </p>

      <p className="sr-only" role="status" aria-live="polite">
        {phase === "busy"
          ? "Đang tạo tài khoản"
          : phase === "ok"
            ? "Tạo tài khoản thành công"
            : ""}
      </p>
    </div>
  );
}
