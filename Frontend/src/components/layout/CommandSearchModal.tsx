import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useNavigate } from "react-router";
import {
  ArrowLeftRight,
  BarChart3,
  BookOpen,
  CornerDownLeft,
  LayoutDashboard,
  LayoutGrid,
  PiggyBank,
  Repeat,
  Search,
  Settings,
  Sparkles,
  Target,
  Trash2,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { usePreferencesStore } from "@/stores/usePreferencesStore";

interface SearchDestination {
  label: string;
  description: string;
  path: string;
  keywords: string;
  icon: React.ComponentType<{ className?: string }>;
}

const DESTINATIONS: SearchDestination[] = [
  { label: "Tổng quan", description: "Trang chủ tài chính cá nhân", path: "/", keywords: "dashboard home tong quan", icon: LayoutDashboard },
  { label: "Ví của tôi", description: "Ngân hàng, ví điện tử và tiền mặt", path: "/wallets", keywords: "wallet vi tien so du", icon: Wallet },
  { label: "Giao dịch", description: "Thu nhập, chi tiêu và chuyển tiền", path: "/transactions", keywords: "transaction giao dich lich su", icon: ArrowLeftRight },
  { label: "Danh mục", description: "Quản lý nhóm thu/chi", path: "/categories", keywords: "category danh muc", icon: LayoutGrid },
  { label: "Ngân sách", description: "Hạn mức chi tiêu theo tháng", path: "/budgets", keywords: "budget ngan sach han muc", icon: Target },
  { label: "Giao dịch định kỳ", description: "Các khoản thu/chi lặp lại tự động", path: "/recurring-transactions", keywords: "recurring dinh ky lap lai", icon: Repeat },
  { label: "Tiết kiệm", description: "Mục tiêu tích lũy tài chính", path: "/savings", keywords: "saving tiet kiem muc tieu", icon: PiggyBank },
  { label: "Sổ nợ", description: "Khoản vay và khoản cho vay", path: "/debts", keywords: "debt no cho vay so no", icon: BookOpen },
  { label: "Báo cáo", description: "Tổng quan, dự báo, sức khỏe tài chính", path: "/reports", keywords: "report bao cao thong ke", icon: BarChart3 },
  { label: "Chi tiêu nhóm", description: "Chia tiền cùng bạn bè & gia đình", path: "/groups", keywords: "group nhom chia tien", icon: Users },
  { label: "Trợ lý MoniQ AI", description: "Quét hóa đơn & cố vấn tài chính AI", path: "/ai-assistant", keywords: "ai tro ly hoa don ocr chat", icon: Sparkles },
  { label: "Thùng rác", description: "Khôi phục dữ liệu đã xóa mềm", path: "/trash", keywords: "trash thung rac khoi phuc", icon: Trash2 },
  { label: "Hồ sơ cá nhân", description: "Ảnh đại diện và thông tin cá nhân", path: "/profile", keywords: "profile ho so tai khoan", icon: UserRound },
  { label: "Cài đặt tài khoản", description: "Giao diện, bảo mật và liên hệ", path: "/settings", keywords: "settings cai dat theme mat khau", icon: Settings },
];

interface CommandSearchModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CommandSearchModal({ open, onOpenChange }: CommandSearchModalProps) {
  const navigate = useNavigate();
  const motionEnabled = usePreferencesStore((s) => s.motionEnabled);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("vi");
    if (!q) return DESTINATIONS;
    return DESTINATIONS.filter(
      (item) =>
        item.label.toLocaleLowerCase("vi").includes(q) ||
        item.description.toLocaleLowerCase("vi").includes(q) ||
        item.keywords.includes(q)
    );
  }, [query]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
      if (e.key === "Escape" && open) {
        e.preventDefault();
        onOpenChange(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const handleSelect = (path: string) => {
    onOpenChange(false);
    navigate(path);
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!filtered.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filtered.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = filtered[activeIndex] ?? filtered[0];
      if (target) handleSelect(target.path);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]"
          role="dialog"
          aria-modal="true"
          aria-label="Tìm kiếm nhanh MoniQ"
        >
          <motion.div
            initial={motionEnabled ? { opacity: 0 } : false}
            animate={{ opacity: 1 }}
            exit={motionEnabled ? { opacity: 0 } : undefined}
            transition={{ duration: 0.16 }}
            onClick={() => onOpenChange(false)}
            className="fixed inset-0 bg-background/60 backdrop-blur-xs"
          />

          <motion.div
            initial={motionEnabled ? { opacity: 0, scale: 0.96, y: -12 } : false}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={motionEnabled ? { opacity: 0, scale: 0.97, y: -8 } : undefined}
            transition={{ type: "spring", stiffness: 420, damping: 32, mass: 0.7 }}
            className="relative z-10 flex w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-xl"
          >
            <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
              <Search className="size-4 shrink-0 text-muted-foreground" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={handleInputKeyDown}
                placeholder="Đi tới trang, tính năng (ví, sổ nợ, báo cáo, AI...)"
                className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
              <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground">
                ESC
              </kbd>
            </div>

            <div className="max-h-80 overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <p className="py-8 text-center text-xs text-muted-foreground">
                  Không tìm thấy mục nào khớp với &ldquo;{query}&rdquo;.
                </p>
              ) : (
                filtered.map((item, idx) => {
                  const Icon = item.icon;
                  const active = idx === activeIndex;
                  return (
                    <button
                      key={item.path}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => handleSelect(item.path)}
                      className={cn(
                        "flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
                        active ? "bg-accent text-accent-foreground" : "hover:bg-muted/60"
                      )}
                    >
                      <span
                        className={cn(
                          "flex size-8 shrink-0 items-center justify-center rounded-lg border border-border",
                          active ? "bg-primary/10 text-primary" : "bg-background text-muted-foreground"
                        )}
                      >
                        <Icon className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-foreground">
                          {item.label}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {item.description}
                        </span>
                      </span>
                      {active && <CornerDownLeft className="size-3.5 shrink-0 text-muted-foreground" />}
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
