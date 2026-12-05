import { cn } from "@/lib/utils";

const FEATURES = [
  "Quản lý thu chi",
  "Ngân sách theo danh mục",
  "Báo cáo trực quan",
] as const;

type AuthShellProps = {
  children: React.ReactNode;
  className?: string;
};

/**
 * Khung chung cho trang đăng nhập / đăng ký.
 *
 * Chỉ ba phần: wordmark MoniQ (chữ Q là điểm nhấn duy nhất), nội dung form,
 * một dòng tính năng thật ở chân trang. Không gradient, không ảnh minh hoạ,
 * không số liệu marketing.
 */
export function AuthShell({ children, className }: AuthShellProps) {
  return (
    <div className="flex min-h-[100dvh] flex-col bg-background">
      <header className="shrink-0 px-6 py-5">
        <div className="inline-flex flex-col gap-1.5">
          <span className="text-lg font-semibold leading-none text-foreground">
            Moni<span className="text-primary">Q</span>
          </span>
          {/* Dòng kẻ dài đúng bằng wordmark, như dòng kẻ đầu trang sổ cái */}
          <span className="h-px w-full bg-border" aria-hidden="true" />
        </div>
      </header>

      <main
        className={cn(
          "flex flex-1 items-center justify-center px-6 pb-16 pt-2",
          className,
        )}
      >
        {children}
      </main>

      <footer className="hidden shrink-0 border-t border-border md:block">
        <p className="mx-auto w-full max-w-2xl px-6 py-4 text-center text-xs text-muted-foreground">
          {FEATURES.join(" · ")}
        </p>
      </footer>
    </div>
  );
}
