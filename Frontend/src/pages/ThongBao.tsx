import { useEffect, useMemo, useState } from "react";
import { CheckCheck } from "lucide-react";
import { useNotificationStore } from "@/stores/useNotificationStore";
import KhungUngDung from "@/components/bo-cuc/KhungUngDung";
import ThanhTabDuoi from "@/components/bo-cuc/ThanhTabDuoi";
import ThanhTieuDe from "@/components/bo-cuc/ThanhTieuDe";
import { iconTheoLoai } from "@/components/bo-cuc/NganKeoThongBao";
import { cn } from "@/lib/utils";
import { gioPhut, nhanNgay } from "@/lib/tienIch";

type BoLoc = "all" | "unread" | "alert";

const ThongBao = () => {
  const { notifications, unreadCount, fetchNotifications, markAsRead, markAllAsRead } = useNotificationStore();
  const [boLoc, setBoLoc] = useState<BoLoc>("all");

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const danhSach = useMemo(() => {
    const loc = notifications.filter((tb) => {
      if (boLoc === "unread") return !tb.isRead;
      if (boLoc === "alert") return tb.type === "BUDGET_EXCEEDED" || tb.type === "BUDGET_WARNING";
      return true;
    });

    const nhom = new Map<string, typeof loc>();
    for (const tb of loc) {
      const nhan = nhanNgay(tb.createdAt);
      if (!nhom.has(nhan)) nhom.set(nhan, []);
      nhom.get(nhan)!.push(tb);
    }
    return Array.from(nhom.entries()).map(([nhan, cacTb]) => ({ nhan, cacTb }));
  }, [notifications, boLoc]);

  const bamVao = (id: string, isRead: boolean) => {
    if (!isRead) markAsRead(id);
  };

  return (
    <KhungUngDung>
      <ThanhTieuDe
        tieuDe="Thông báo"
        quayLai
        phai={
          <button
            type="button"
            onClick={markAllAsRead}
            disabled={unreadCount === 0}
            className={cn(
              "inline-flex items-center gap-xs h-touch-min px-md rounded-full bg-surface shadow-[0_2px_10px_rgba(29,26,35,0.06)] font-label text-label-sm",
              unreadCount === 0 ? "text-outline" : "text-primary",
            )}
          >
            <CheckCheck className="size-4" />
            Đọc hết
          </button>
        }
      />

      <main className="px-lg flex flex-col gap-xl">
        {/* Chip lọc */}
        <div className="grid grid-cols-3 p-xs bg-surface rounded-full shadow-[0_2px_10px_rgba(29,26,35,0.05)]" role="tablist" aria-label="Lọc thông báo">
          {(
            [
              { giaTri: "all", nhan: "Tất cả" },
              { giaTri: "unread", nhan: `Chưa đọc (${unreadCount})` },
              { giaTri: "alert", nhan: "Cảnh báo" },
            ] as const
          ).map(({ giaTri, nhan }) => (
            <button
              key={giaTri}
              type="button"
              role="tab"
              aria-selected={boLoc === giaTri}
              onClick={() => setBoLoc(giaTri)}
              className={`h-touch-min rounded-full font-label text-label-md transition-colors ${
                boLoc === giaTri ? "bg-primary text-on-primary" : "text-on-surface-variant"
              }`}
            >
              {nhan}
            </button>
          ))}
        </div>

        {danhSach.length === 0 ? (
          <p className="font-body text-body-sm text-on-surface-variant text-center py-3xl">Không có thông báo nào</p>
        ) : (
          danhSach.map((nhom) => (
            <section key={nhom.nhan} className="flex flex-col gap-sm" aria-label={nhom.nhan}>
              <h2 className="font-label text-label-md text-on-surface-variant px-xs uppercase">{nhom.nhan}</h2>
              <div className="bg-surface rounded-card p-lg shadow-[0_4px_20px_rgba(29,26,35,0.05)] flex flex-col divide-y divide-outline-variant">
                {nhom.cacTb.map((tb) => {
                  const { icon: Icon, lop } = iconTheoLoai(tb.type);
                  return (
                    <button
                      key={tb.id}
                      type="button"
                      onClick={() => bamVao(tb.id, tb.isRead)}
                      className={cn("py-md first:pt-0 last:pb-0 flex items-start gap-md text-left", !tb.isRead && "opacity-100")}
                    >
                      <span className={cn("w-10 h-10 rounded-full flex items-center justify-center shrink-0", lop)}>
                        <Icon className="size-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-sm">
                          <p className={cn("font-title text-title-sm truncate", tb.isRead ? "text-on-surface-variant" : "text-on-surface")}>
                            {tb.title}
                          </p>
                          {!tb.isRead && <span className="w-2 h-2 rounded-full bg-error shrink-0" />}
                        </div>
                        <p className="font-body text-body-sm text-on-surface-variant line-clamp-2 mt-0.5">{tb.message}</p>
                        <p className="font-label text-label-sm text-outline mt-xs">{gioPhut(tb.createdAt)}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          ))
        )}
      </main>

      <ThanhTabDuoi />
    </KhungUngDung>
  );
};

export default ThongBao;
