import { useState } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";
import "@/styles/auth/auth-fields.css";

export function EyeGlyph() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <g className="lid">
        <path d="M2 10s3-5.2 8-5.2S18 10 18 10s-3 5.2-8 5.2S2 10 2 10z" />
        <circle cx="10" cy="10" r="2.4" />
      </g>
      <g className="lash">
        <path d="M3 10.4c2 2.4 4.4 3.4 7 3.4s5-1 7-3.4M6 13l-1 1.6M10 14v1.8M14 13l1 1.6" />
      </g>
    </svg>
  );
}

type AuthFieldProps = {
  id: string;
  label: string;
  registerProps: UseFormRegisterReturn;
  type?: string;
  autoComplete?: string;
  value?: string;
  error?: string;
};

export function AuthField({
  id,
  label,
  registerProps,
  type = "text",
  autoComplete,
  value,
  error,
}: AuthFieldProps) {
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const isPassword = type === "password";
  const invalid = Boolean(error);
  const up = type === "date" || focused || (value?.length ?? 0) > 0;

  return (
    <div>
      <div
        className="field"
        data-focused={focused}
        data-up={up}
        data-invalid={invalid}
        data-has-eye={isPassword}
      >
        <input
          id={id}
          type={isPassword && revealed ? "text" : type}
          autoComplete={autoComplete}
          spellCheck={false}
          aria-invalid={invalid}
          aria-describedby={error ? `${id}-error` : undefined}
          {...registerProps}
          onFocus={() => setFocused(true)}
          onBlur={(event) => {
            registerProps.onBlur(event);
            setFocused(false);
          }}
        />
        <label htmlFor={id}>{label}</label>
        {isPassword && (
          <button
            type="button"
            className="eye"
            aria-label={revealed ? `Ẩn ${label}` : `Hiện ${label}`}
            aria-pressed={revealed}
            onClick={() => setRevealed((current) => !current)}
          >
            <EyeGlyph />
          </button>
        )}
      </div>
      {error && (
        <p
          id={`${id}-error`}
          className="mt-1 px-1 text-xs font-medium text-destructive"
          role="alert"
        >
          {error}
        </p>
      )}
    </div>
  );
}