import { Client, type IMessage } from "@stomp/stompjs";
import { API_URL } from "@/config/api";
import { toast } from "@/lib/toast";
import { useBudgetStore } from "@/stores/useBudgetStore";
import { useNotificationStore } from "@/stores/useNotificationStore";
import type { NotificationResponse } from "@/types/notification";

// Địa chỉ WebSocket thuần (RN không dùng SockJS): http://host/api -> ws://host/api/ws-native
const WS_URL = `${API_URL.replace(/^http/, "ws")}/ws-native`;

/**
 * Service quản lý kết nối STOMP Client qua WebSocket thuần cho React Native.
 * Mở kết nối, gửi Bearer Token trong frame CONNECT, lắng nghe kênh thông báo
 * cá nhân và cập nhật Zustand Store + Toast tức thì.
 */
class WebSocketService {
  private client: Client | null = null;
  private currentToken: string | null = null;

  public connect(token: string) {
    // Nếu client đang hoạt động và token không đổi thì không cần kết nối lại
    if (this.client && this.client.active && this.currentToken === token) {
      return;
    }

    // Nếu đã có kết nối cũ thì ngắt trước khi mở kết nối mới
    this.disconnect();
    this.currentToken = token;

    this.client = new Client({
      // RN có sẵn WebSocket global; dùng webSocketFactory để nối trực tiếp endpoint /ws-native
      webSocketFactory: () => new WebSocket(WS_URL),
      // Gửi token xác thực ngay trong frame CONNECT (backend đọc ở WebSocketAuthInterceptor)
      connectHeaders: {
        Authorization: `Bearer ${token}`,
      },
      // Tự động thử kết nối lại sau 5 giây nếu bị rớt mạng
      reconnectDelay: 5000,
      // Tín hiệu nhịp tim (heartbeat) 4 giây/lần để giữ kết nối sống
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,

      onConnect: () => {
        console.log("✅ WebSocket Connected");

        // Đăng ký kênh thông báo riêng của chính mình
        this.client?.subscribe("/user/queue/notifications", (message: IMessage) => {
          if (!message.body) return;

          try {
            const notification: NotificationResponse = JSON.parse(message.body);

            if (!notification.createdAt) {
              notification.createdAt = new Date().toISOString();
            }

            console.log("📩 Nhận thông báo mới:", notification);

            // 1. Cập nhật Zustand Store -> badge chưa đọc + danh sách thêm mục mới
            useNotificationStore.getState().addRealtimeNotification(notification);

            // 2. Toast nổi theo loại thông báo
            if (notification.type === "BUDGET_EXCEEDED") {
              toast.error(notification.title, {
                description: notification.message,
                duration: 6000,
              });
            } else if (notification.type === "BUDGET_WARNING") {
              toast.warning(notification.title, {
                description: notification.message,
                duration: 5000,
              });
            } else {
              toast.info(notification.title, {
                description: notification.message,
                duration: 4000,
              });
            }

            // 3. Thông báo ngân sách -> tải lại tiến độ để thanh Progress đổi màu ngay
            if (
              notification.type === "BUDGET_WARNING" ||
              notification.type === "BUDGET_EXCEEDED"
            ) {
              const now = new Date();
              useBudgetStore
                .getState()
                .fetchBudgetProgress(now.getMonth() + 1, now.getFullYear());
            }
          } catch (error) {
            console.error("Lỗi parse WebSocket message:", error);
          }
        });
      },

      onStompError: (frame) => {
        console.error("❌ STOMP Error:", frame.headers["message"], frame.body);
      },

      onWebSocketClose: () => {
        console.log("🔌 WebSocket Disconnected");
      },
    });

    this.client.activate();
  }

  public disconnect() {
    if (this.client) {
      this.client.deactivate();
      this.client = null;
      this.currentToken = null;
      console.log("🛑 WebSocket đã ngắt kết nối");
    }
  }
}

// Singleton dùng chung cho toàn bộ App
export const webSocketService = new WebSocketService();
