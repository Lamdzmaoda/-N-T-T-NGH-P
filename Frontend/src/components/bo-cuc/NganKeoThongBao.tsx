import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Bell, X, TriangleAlert, ReceiptText, Target, Users, MessageCircle } from "lucide-react";
import { useNotificationStore } from "@/stores/useNotificationStore";
import { cn } from "@/lib/utils";
import type { NotificationType } from "@/types/notification";

export const iconTheoLoai = (loai: NotificationType) => {
  switch (loai) {
    case "BUDGET_EXCEEDED":
      return { icon: TriangleAlert, lop: "bg-error-container text-on-error-container" };
    case "BUDGET_WARNING":
      return { icon: Target, lop: "bg-tertiary-container text-on-tertiary-container" };
    case "FRIEND_REQUEST":
    case "GROUP_INVITATION":
    case "GROUP_EXPENSE_ADDED":
      return { icon: Users, lop: "bg-secondary-container text-on-secondary-container" };
    case "SETTLEMENT_REMINDER":
      return { icon: ReceiptText, lop: "bg-tertiary-container text-on-tertiary-container" };
    case "CHAT_MESSAGE":
      return { icon: MessageCircle, lop: "bg-secondary-container text-on-secondary-container" };
    default:
      return { icon: Bell, lop: "bg-secondary-container text-on-secondary-container" };
  }
};

/** Chuông + ngăn kéo thông báo trượt từ phải (đúng template Timo) */
const NganKeoThongBao = () => {
  const { notifications, unreadCount, fetchNotifications } = useNotificationStore();
  const [mo, setMo] = useState(false);
  const [hien, setHien] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const dong = () => {
    setMo(false);
    setTimeout(() => setHien(false), 200);
  };
  const moRa = () => {
    setHien(true);
    requestAnimationFrame(() => setMo(true));
  };

  const baMoiNhat = notifications.slice(0, 3);

  return (
    <>
      <button
        type="button"
        aria-label="Thông báo chưa đọc"
        aria-expanded={hien}
        onClick={() => (hien ? dong() : moRa())}
        className="relative inline-flex items-center justify-center w-touch-min h-touch-min rounded-full bg-surface text-on-surface shadow-[0_2px_10px_rgba(29,26,35,0.06)] transition-transform duration-press ease-press active:scale-[0.97]"
      >
        <Bell className="size-[22px]" />
        {unreadCount > 0 && (
          <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-error" />
        )}
      </button>

      {hien && (
        <div className="fixed inset-0 z-40 max-w-[390px] mx-auto">
          <div className="absolute inset-0 bg-on-surface/25" onClick={dong} />
          <aside
            aria-label="Thông báo nhanh"
            className={cn(
              "absolute top-lg right-lg w-[312px] max-w-[calc(100%-32px)] bg-surface rounded-card shadow-[0_16px_40px_rgba(29,26,35,0.18)] overflow-hidden transition-transform duration-200 ease-out",
              mo ? "translate-x-0" : "translate-x-[120%]",
            )}
          >
            <div className="p-lg flex flex-col gap-md min-w-0">
              <header className="flex items-center justify-between gap-sm">
                <div className="flex items-center gap-xs">
                  <h2 className="font-headline text-title-md text-on-surface">Thông báo</h2>
                  {unreadCount > 0 && (
                    <span className="px-sm py-xs rounded-full bg-error-container text-on-error-container font-label text-label-sm tabular-nums">
                      {unreadCount} mới
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  aria-label="Đóng thông báo"
                  onClick={dong}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-surface-container text-on-surface-variant"
                >
                  <X className="size-[18px]" />
                </button>
              </header>

              {baMoiNhat.length === 0 ? (
                <p className="font-body text-body-sm text-on-surface-variant text-center py-lg">
                  Chưa có thông báo nào
                </p>
              ) : (
                <ul className="flex flex-col gap-sm">
                  {baMoiNhat.map((tb) => {
                    const { icon: Icon, lop } = iconTheoLoai(tb.type);
                    return (
                      <li
                        key={tb.id}
                        className={cn(
                          "p-sm rounded-DEFAULT flex items-start gap-sm",
                          tb.isRead ? "bg-background" : "bg-surface-container-low",
                        )}
                      >
                        <span className={cn("w-8 h-8 rounded-full flex items-center justify-center shrink-0", lop)}>
                          <Icon className="size-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="font-title text-title-sm text-on-surface truncate">{tb.title}</p>
                          <p className="font-body text-body-sm text-on-surface-variant line-clamp-2">{tb.message}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}

              <button
                type="button"
                onClick={() => {
                  dong();
                  navigate("/thong-bao");
                }}
                className="w-full h-touch-min rounded-full bg-secondary-container text-on-secondary-container font-label text-label-md inline-flex items-center justify-center gap-xs"
              >
                <span>Xem tất cả thông báo</span>
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
};

export default NganKeoThongBao;
