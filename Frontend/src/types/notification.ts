export type NotificationType =
  | "BUDGET_WARNING"
  | "BUDGET_EXCEEDED"
  | "FRIEND_REQUEST"
  | "GROUP_INVITATION"
  | "GROUP_EXPENSE_ADDED"
  | "SETTLEMENT_REMINDER"
  | "CHAT_MESSAGE"
  | "SYSTEM"
  | "DEBT_CONFIRMATION_REQUEST"
  | "DEBT_DUE_SOON"
  | "RECURRING_DUE_SOON"
  | "RECURRING_EXECUTED"
  | "AI_SPENDING_ANOMALY"
  | "AI_MONTHLY_REPORT";

export interface NotificationResponse {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  actionUrl?: string;
  aiPrompt?: string | null;
  createdAt: string;
}

export interface NotificationListResponse {
  notifications: NotificationResponse[];
  unreadCount: number;
}