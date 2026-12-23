import { Client, type IMessage, type StompSubscription } from "@stomp/stompjs";
import { getApiUrl } from "@/config/api";
import { useBudgetStore } from "@/stores/useBudgetStore";
import { useNotificationStore } from "@/stores/useNotificationStore";
import type { NotificationResponse } from "@/types/notification";

type FamilySignal =
  | { groupId: string; change: "DATA" | "MEMBERS" | "ACCESS_REMOVED" }
  | { change: "CONNECTED" };
type FamilyListener = (signal: FamilySignal) => void;

// Địa chỉ WebSocket thuần (RN không dùng SockJS): http://host/api -> ws://host/api/ws-native
// Tính lại mỗi lần kết nối vì người dùng có thể đổi máy chủ trong lúc chạy app.
const getWsUrl = () => `${getApiUrl().replace(/^http/, "ws")}/ws-native`;

/**
 * Service quản lý kết nối STOMP Client qua WebSocket thuần cho React Native.
 * Mở kết nối, gửi Bearer Token trong frame CONNECT, lắng nghe kênh thông báo
 * cá nhân và cập nhật Zustand Store + Toast tức thì.
 */
class WebSocketService {
  private client: Client | null = null;
  private currentToken: string | null = null;
  private groupSub: StompSubscription | null = null;
  private activeGroupTopic: { groupId: string; onMessage: (body: unknown) => void } | null = null;
  private familyListeners = new Set<FamilyListener>();

  public subscribeFamily(listener: FamilyListener): () => void {
    this.familyListeners.add(listener);
    return () => {
      this.familyListeners.delete(listener);
    };
  }

  private emitFamily(signal: FamilySignal) {
    this.familyListeners.forEach((listener) => listener(signal));
  }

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
      webSocketFactory: () => {
        const wsUrl = getWsUrl();
        console.log("🔌 Đang mở WebSocket tới:", wsUrl);
        return new WebSocket(wsUrl);
      },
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

            // 1. Cập nhật Zustand Store -> badge chưa đọc + danh sách + banner tự thu
            useNotificationStore.getState().addRealtimeNotification(notification);

            // 2. Thông báo ngân sách -> tải lại tiến độ để thanh Progress đổi màu ngay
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

        this.attachGroupSubscription();
        this.emitFamily({ change: "CONNECTED" });
      },

      onStompError: (frame) => {
        console.error("❌ STOMP Error:", frame.headers["message"], frame.body);
      },

      onWebSocketError: (event) => {
        const msg =
          typeof event?.message === "string"
            ? event.message
            : JSON.stringify(event ?? "unknown");
        console.warn("⚠️ WebSocket Error:", msg);
      },

      onWebSocketClose: () => {
        this.groupSub = null;
        console.log("🔌 WebSocket Disconnected");
      },
    });

    this.client.activate();
  }

  private attachGroupSubscription() {
    if (this.groupSub) {
      if (this.client?.connected) this.groupSub.unsubscribe();
      this.groupSub = null;
    }
    if (!this.client?.connected || !this.activeGroupTopic) return;
    const { groupId, onMessage } = this.activeGroupTopic;
    this.groupSub = this.client.subscribe(`/topic/groups/${groupId}/messages`, (msg) => {
      if (!msg.body) return;
      try {
        onMessage(JSON.parse(msg.body));
      } catch (e) {
        console.error("Lỗi parse tin nhắn nhóm:", e);
      }
    });
  }

  public subscribeGroupMessages(
    groupId: string,
    onMessage: (payload: unknown) => void
  ): () => void {
    this.activeGroupTopic = { groupId, onMessage };
    this.attachGroupSubscription();
    return () => {
      if (this.activeGroupTopic?.groupId === groupId) {
        this.activeGroupTopic = null;
      }
      if (this.groupSub) {
        if (this.client?.connected) this.groupSub.unsubscribe();
        this.groupSub = null;
      }
    };
  }

  public disconnect() {
    if (this.client) {
      this.client.deactivate();
      this.client = null;
      this.currentToken = null;
      this.groupSub = null;
      console.log("🛑 WebSocket đã ngắt kết nối");
    }
  }
}

// Singleton dùng chung cho toàn bộ App
export const webSocketService = new WebSocketService();
