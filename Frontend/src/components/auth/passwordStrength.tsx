import "@/styles/auth/signup-form.css";

const LEVEL_LABEL = ["", "Yếu", "Trung bình", "Mạnh", "Rất mạnh"];

type PasswordStrengthProps = {
  password: string;
};

export function PasswordStrength({ password }: PasswordStrengthProps) {
  if (password.length === 0) return null;

  const level = Math.min(
    4,
    Math.max(
      1,
      Number(password.length >= 8) +
        Number(/\d/.test(password)) +
        Number(/[^A-Za-z0-9\s]/.test(password)) +
        Number(
          password.length >= 12 ||
            (/[a-z]/.test(password) && /[A-Z]/.test(password)),
        ),
    ),
  );

  const rules = [
    { label: "Ít nhất 8 ký tự", ok: password.length >= 8 },
    { label: "Có ít nhất 1 chữ số", ok: /\d/.test(password) },
    { label: "Có ký tự đặc biệt", ok: /[^A-Za-z0-9\s]/.test(password) },
  ];

  return (
    <div className="auth404" data-lv={level}>
      <div className="st">
        <div
          className="bars"
          role="meter"
          aria-label="Độ mạnh mật khẩu"
          aria-valuemin={0}
          aria-valuemax={4}
          aria-valuenow={level}
          aria-valuetext={LEVEL_LABEL[level]}
        >
          {[0, 1, 2, 3].map((i) => (
            <i key={i} data-on={i < level} />
          ))}
        </div>
        <em>{LEVEL_LABEL[level]}</em>
      </div>
      <ul className="rules">
        {rules.map((rule) => (
          <li key={rule.label} data-ok={rule.ok}>
            <svg viewBox="0 0 18 18" aria-hidden="true">
              <circle cx="9" cy="9" r="8" />
              <path d="M5.6 9.3l2.3 2.3 4.6-4.8" />
            </svg>
            <span>{rule.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}