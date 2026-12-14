import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  Bell,
  CheckCheck,
  Clock,
  Info,
  MessageSquare,
  Receipt,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { useNavigate } from "react-router";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useNotificationStore } from "@/stores/useNotificationStore";
import type { NotificationResponse, NotificationType } from "@/types/notification";

type FilterTab = "all" | "unread" | "alerts";

const ALERT_TYPES = new Set<NotificationType>([
  "BUDGET_WARNING",
  "BUDGET_EXCEEDED",
  "AI_SPENDING_ANOMALY",
  "AI_MONTHLY_REPORT",
  "DEBT_DUE_SOON",
]);

function buildFallbackPrompt(n: NotificationResponse): string | null {
  if (n.aiPrompt) return n.aiPrompt;
  if (n.type === "BUDGET_WARNING" || n.type === "BUDGET_EXCEEDED") {
    return `Tôi vừa nhận cảnh báo: "${n.title} — ${n.message}". Hãy phân tích ngân sách tháng này và gợi ý cách cân đối lại chi tiêu.`;
  }
  if (n.type === "DEBT_DUE_SOON") {
    return `Tôi vừa nhận nhắc nợ: "${n.title} — ${n.message}". Hãy kiểm tra dòng tiền và đề xuất phương án thanh toán an toàn.`;
  }
  return null;
}

export function NotificationDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const [tab, setTab] = useState<FilterTab>("all");
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const {
    notifications,
    unreadCount,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  } = useNotificationStore();

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  useEffect(() => {
    const onToastNav = (e: Event) => {
      const detail = (e as CustomEvent<{ to: string; state?: unknown }>).detail;
      if (detail?.to) {
        navigate(detail.to, { state: detail.state });
      }
    };
    window.addEventListener("finflow:navigate", onToastNav);
    return () => window.removeEventListener("finflow:navigate", onToastNav);
  }, [navigate]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filtered = useMemo(() => {
    if (tab === "unread") return notifications.filter((n) => !n.isRead);
    if (tab === "alerts") return notifications.filter((n) => ALERT_TYPES.has(n.type));
    return notifications;
  }, [notifications, tab]);

  const handleItemClick = (n: NotificationResponse) => {
    if (!n.isRead) markAsRead(n.id);
    setIsOpen(false);
    if (n.aiPrompt && (!n.actionUrl || n.actionUrl === "/ai-assistant")) {
      navigate("/ai-assistant", { state: { autoPrompt: n.aiPrompt } });
      return;
    }
    if (n.actionUrl) navigate(n.actionUrl);
  };

  const handleAskAi = (e: React.MouseEvent, n: NotificationResponse, prompt: string) => {
    e.stopPropagation();
    if (!n.isRead) markAsRead(n.id);
    setIsOpen(false);
    navigate("/ai-assistant", { state: { autoPrompt: prompt } });
  };

  const renderIcon = (type: NotificationType) => {
    switch (type) {
      case "BUDGET_EXCEEDED":
      case "AI_SPENDING_ANOMALY":
        return (
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
            <AlertOctagon className="h-4 w-4" />
          </div>
        );
      case "BUDGET_WARNING":
      case "DEBT_DUE_SOON":
      case "RECURRING_DUE_SOON":
        return (
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground">
            <AlertTriangle className="h-4 w-4" />
          </div>
        );
      case "AI_MONTHLY_REPORT":
        return (
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Sparkles className="h-4 w-4" />
          </div>
        );
      case "FRIEND_REQUEST":
      case "GROUP_INVITATION":
        return (
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Users className="h-4 w-4" />
          </div>
        );
      case "GROUP_EXPENSE_ADDED":
      case "SETTLEMENT_REMINDER":
      case "RECURRING_EXECUTED":
        return (
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
            <Receipt className="h-4 w-4" />
          </div>
        );
      case "CHAT_MESSAGE":
        return (
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <MessageSquare className="h-4 w-4" />
          </div>
        );
      default:
        return (
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <Info className="h-4 w-4" />
          </div>
        );
    }
  };

  const formatTime = (isoString?: string) => {
    if (!isoString) return "Vừa xong";
    try {
      return new Date(isoString).toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
      });
    } catch {
      return "Vừa xong";
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="relative size-11 rounded-xl md:size-9"
        onClick={() => setIsOpen((v) => !v)}
        aria-label="Thông báo"
        aria-expanded={isOpen}
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-xs font-bold leading-none text-destructive-foreground">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </Button>

      {isOpen && (
        <div className="dashboard-notification-panel absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-xl border border-border bg-card shadow-lg md:w-96">
          <div className="flex items-center justify-between border-b border-border bg-muted/40 px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-foreground">Thông báo</span>
              {unreadCount > 0 && <Badge variant="secondary">{unreadCount} mới</Badge>}
            </div>
            {unreadCount > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs text-primary"
                onClick={() => markAllAsRead()}
              >
                <CheckCheck className="mr-1 h-3.5 w-3.5" />
                Đọc hết
              </Button>
            )}
          </div>

          <div className="flex items-center gap-1 border-b border-border px-3 py-2">
            {(
              [
                ["all", "Tất cả"],
                ["unread", "Chưa đọc"],
                ["alerts", "Cảnh báo AI"],
              ] as const
            ).map(([key, label]) => (
              <Button
                key={key}
                type="button"
                size="sm"
                variant={tab === key ? "secondary" : "ghost"}
                className="h-7 px-2.5 text-xs"
                onClick={() => setTab(key)}
              >
                {label}
              </Button>
            ))}
          </div>

          <div className="dashboard-notification-list max-h-96 divide-y divide-border overflow-y-auto overscroll-contain">
            {filtered.length === 0 ? (
              <div className="flex flex-col items-center gap-1.5 py-10 text-center">
                <Bell className="h-6 w-6 text-muted-foreground" />
                <p className="text-xs text-muted-foreground">Không có thông báo nào trong mục này.</p>
              </div>
            ) : (
              filtered.map((n) => {
                const aiPrompt = buildFallbackPrompt(n);
                return (
                  <div
                    key={n.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleItemClick(n)}
                    onKeyDown={(e) => e.key === "Enter" && handleItemClick(n)}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 px-4 py-3 transition-colors hover:bg-muted/50",
                      !n.isRead && "bg-primary/5"
                    )}
                  >
                    {renderIcon(n.type)}

                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-semibold text-foreground">{n.title}</p>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 shrink-0 text-muted-foreground hover:text-destructive"
                          aria-label="Xóa thông báo"
                          onClick={(e) => {
                            e.stopPropagation();
                            void deleteNotification(n.id);
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>

                      <p className="text-xs leading-relaxed text-muted-foreground">{n.message}</p>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          {formatTime(n.createdAt)}
                        </span>

                        {n.type === "AI_MONTHLY_REPORT" && n.actionUrl && (
                          <Button type="button" size="sm" variant="outline" className="h-6 px-2 text-xs"
                            onClick={(event) => {
                              event.stopPropagation();
                              handleItemClick(n);
                            }}>
                            Xem báo cáo
                          </Button>
                        )}
                        {aiPrompt && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-6 px-2 text-xs text-primary"
                            onClick={(e) => handleAskAi(e, n, aiPrompt)}
                          >
                            <Sparkles className="mr-1 h-3 w-3" />
                            Hỏi AI
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
