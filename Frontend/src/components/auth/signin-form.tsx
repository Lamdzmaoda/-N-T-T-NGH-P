/* Lucian UX/UI Prompt #403 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#403 */
import { useEffect, useRef, useState, type RefObject } from "react";
import { useForm, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate } from "react-router";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { BarChart3 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/useAuthStore";
import OtpVerificationView from "./OtpVerificationView";
import "@/styles/auth/auth-fields.css";

const signInSchema = z.object({
  username_or_email: z
    .string()
    .min(1, "Vui lòng nhập email hoặc tên đăng nhập"),
  password: z.string().min(1, "Vui lòng nhập mật khẩu"),
});

type SignInFormValues = z.infer<typeof signInSchema>;

/** Rung field đúng như Lucian #403 khi validate thất bại. */
function useShakeOnError(ref: RefObject<HTMLDivElement | null>, tick: number) {
  useEffect(() => {
    const el = ref.current;
    if (!el || tick === 0) return;
    el.classList.remove("is-shake");
    void el.offsetWidth; // ép reflow để animation chạy lại
    el.classList.add("is-shake");
    el.querySelector("input")?.focus({ preventScroll: true });
  }, [tick, ref]);
}

export function SigninForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const { signIn } = useAuthStore();
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const [focused, setFocused] = useState<"id" | "pw" | null>(null);
  const [shakeTick, setShakeTick] = useState({ id: 0, pw: 0 });
  const [serverError, setServerError] = useState<string | null>(null);
  const [phase, setPhase] = useState<"idle" | "busy" | "ok">("idle");

  const idField = useRef<HTMLDivElement>(null);
  const pwField = useRef<HTMLDivElement>(null);
  useShakeOnError(idField, shakeTick.id);
  useShakeOnError(pwField, shakeTick.pw);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<SignInFormValues>({
    resolver: zodResolver(signInSchema),
  });

  const idValue = watch("username_or_email") ?? "";
  const pwValue = watch("password") ?? "";
  const idReg = register("username_or_email");
  const pwReg = register("password");

  const onValid = async (data: SignInFormValues) => {
    setServerError(null);
    setPhase("busy");
    try {
      await signIn(data.username_or_email, data.password);
      setPhase("ok");
      await new Promise((resolve) => setTimeout(resolve, 520));
      navigate("/");
    } catch (error: unknown) {
      setPhase("idle");
      const res = (
        error as {
          response?: {
            data?: { code?: number; result?: string; message?: string };
          };
        }
      )?.response?.data;

      // Chưa xác thực email → chuyển sang OTP như logic cũ
      if (res?.code === 1034) {
        const target =
          res.result ||
          (data.username_or_email.includes("@")
            ? data.username_or_email
            : "");
        if (target) setUnverifiedEmail(target);
        return;
      }

      setServerError(
        res?.message || "Email hoặc mật khẩu không đúng. Vui lòng thử lại.",
      );
      setShakeTick((s) => ({ ...s, pw: s.pw + 1 }));
    }
  };

  const onInvalid = (errs: FieldErrors<SignInFormValues>) => {
    setShakeTick((s) => ({
      id: errs.username_or_email ? s.id + 1 : s.id,
      pw: errs.password ? s.pw + 1 : s.pw,
    }));
  };

  const handleGoogleLogin = () => {
    const clientId =
      "439501246780-4ivum8o87k04h63qciepbec81p12ljn8.apps.googleusercontent.com";
    const redirectUri = "http://localhost:5173/oauth2/callback";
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

  if (unverifiedEmail) {
    return (
      <div className={cn("w-full max-w-[400px]", className)} {...props}>
        <OtpVerificationView
          email={unverifiedEmail}
          onSuccess={() => navigate("/")}
          onBack={() => setUnverifiedEmail(null)}
        />
      </div>
    );
  }

  const message =
    errors.username_or_email?.message ??
    errors.password?.message ??
    serverError;
  const invalidId = Boolean(errors.username_or_email);
  const invalidPw = Boolean(errors.password) || Boolean(serverError);

  return (
    <div className={cn("w-full max-w-[400px]", className)} {...props}>
      <div className="signin-intro">
        <div className="signin-brand"><span className="signin-brand-icon"><BarChart3 aria-hidden="true" /></span><span>MoniQ</span></div>
        <h1>Chào mừng quay lại</h1>
        <p>Đăng nhập để tiếp tục quản lý tài chính của bạn.</p>
      </div>

      <form
        onSubmit={handleSubmit(onValid, onInvalid)}
        className="auth-fields"
        noValidate
      >
        <div
          ref={idField}
          className="field"
          data-focused={focused === "id"}
          data-up={focused === "id" || idValue.length > 0}
          data-invalid={invalidId}
        >
          <input
            id="username_or_email"
            type="text"
            autoComplete="username"
            spellCheck={false}
            aria-invalid={invalidId}
            aria-describedby="signin-error"
            {...idReg}
            onFocus={() => setFocused("id")}
            onBlur={(e) => {
              idReg.onBlur(e);
              setFocused(null);
            }}
          />
          <label htmlFor="username_or_email">
            Email hoặc tên đăng nhập
          </label>
        </div>

        <div
          ref={pwField}
          className="field"
          data-has-eye="true"
          data-focused={focused === "pw"}
          data-up={focused === "pw" || pwValue.length > 0}
          data-invalid={invalidPw}
        >
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            aria-invalid={invalidPw}
            aria-describedby="signin-error"
            {...pwReg}
            onFocus={() => setFocused("pw")}
            onBlur={(e) => {
              pwReg.onBlur(e);
              setFocused(null);
            }}
          />
          <label htmlFor="password">Mật khẩu</label>
          <button
            type="button"
            className="eye"
            aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
            aria-pressed={showPassword}
            onClick={() => setShowPassword((v) => !v)}
          >
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <g className="lid">
                <path d="M2 10s3-5.2 8-5.2S18 10 18 10s-3 5.2-8 5.2S2 10 2 10z" />
                <circle cx="10" cy="10" r="2.4" />
              </g>
              <g className="lash">
                <path d="M3 10.4c2 2.4 4.4 3.4 7 3.4s5-1 7-3.4M6 13l-1 1.6M10 14v1.8M14 13l1 1.6" />
              </g>
            </svg>
          </button>
        </div>

        <div className="flex justify-end">
          <Link
            to="/forgot-password"
            className="text-xs font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
          >
            Quên mật khẩu?
          </Link>
        </div>

        <p
          id="signin-error"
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
          <span className="label">Đăng nhập</span>
          <i className="spinner" aria-hidden="true" />
          <svg className="check" viewBox="0 0 22 22" aria-hidden="true">
            <path d="M5.5 11.5l4 4L17 7.5" />
          </svg>
        </button>
      </form>

      <div className="relative my-6 text-center">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-border" />
        </div>
        <span className="relative bg-background px-3 text-xs text-muted-foreground">
          hoặc
        </span>
      </div>

      <Button
        type="button"
        variant="outline"
        onClick={handleGoogleLogin}
        className="h-11 w-full gap-2 rounded-lg text-sm font-medium"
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

      <p className="mt-8 text-center text-sm text-muted-foreground">
        Chưa có tài khoản?{" "}
        <a
          href="/signup"
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          Đăng ký
        </a>
      </p>

      <p className="sr-only" role="status" aria-live="polite">
        {phase === "busy"
          ? "Đang kiểm tra thông tin đăng nhập"
          : phase === "ok"
            ? "Đăng nhập thành công"
            : ""}
      </p>
    </div>
  );
}
