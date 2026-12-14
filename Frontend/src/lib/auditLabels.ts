/**
 * Nhãn hiển thị và sắc thái cho từng hành động trong nhật ký hoạt động.
 * Khớp với hằng số ở Backend: org.example.backend.constrant.AuditAction
 */

export type AuditBadgeTone = "default" | "secondary" | "destructive" | "outline";

export const AUDIT_ACTION_LABELS: Record<string, string> = {
  USER_CREATE: "Tạo người dùng",
  USER_UPDATE: "Cập nhật người dùng",
  USER_LOCK: "Khóa tài khoản",
  USER_UNLOCK: "Mở khóa tài khoản",
  USER_RESET_PASSWORD: "Đặt lại mật khẩu",
  ROLE_CREATE: "Tạo vai trò",
  ROLE_UPDATE: "Cập nhật vai trò",
  ROLE_DELETE: "Xóa vai trò",
  PERMISSION_CREATE: "Tạo quyền",
  PERMISSION_DELETE: "Xóa quyền",
  CONTENT_CREATE: "Tạo bài viết",
  CONTENT_UPDATE: "Cập nhật bài viết",
  CONTENT_PUBLISH: "Xuất bản bài viết",
  CONTENT_UNPUBLISH: "Gỡ xuất bản bài viết",
  CONTENT_DELETE: "Xóa bài viết",
  CONTACT_UPDATE: "Cập nhật liên hệ",
  CONTACT_DELETE: "Xóa liên hệ",
};

export const AUDIT_TARGET_LABELS: Record<string, string> = {
  USER: "Người dùng",
  ROLE: "Vai trò",
  PERMISSION: "Quyền",
  BLOG_POST: "Bài viết",
  CONTACT: "Liên hệ",
};

export const AUDIT_ACTION_TONES: Record<string, AuditBadgeTone> = {
  USER_CREATE: "default",
  USER_UPDATE: "secondary",
  USER_LOCK: "destructive",
  USER_UNLOCK: "default",
  USER_RESET_PASSWORD: "secondary",
  ROLE_CREATE: "default",
  ROLE_UPDATE: "secondary",
  ROLE_DELETE: "destructive",
  PERMISSION_CREATE: "default",
  PERMISSION_DELETE: "destructive",
  CONTENT_CREATE: "default",
  CONTENT_UPDATE: "secondary",
  CONTENT_PUBLISH: "default",
  CONTENT_UNPUBLISH: "secondary",
  CONTENT_DELETE: "destructive",
  CONTACT_UPDATE: "secondary",
  CONTACT_DELETE: "destructive",
};

export const AUDIT_ACTION_OPTIONS = Object.keys(AUDIT_ACTION_LABELS);

export const auditActionLabel = (action?: string | null) => {
  if (!action) return "—";
  return AUDIT_ACTION_LABELS[action] ?? action;
};

export const auditActionTone = (action?: string | null): AuditBadgeTone => {
  if (!action) return "outline";
  return AUDIT_ACTION_TONES[action] ?? "outline";
};

export const auditTargetLabel = (targetType?: string | null) => {
  if (!targetType) return "—";
  return AUDIT_TARGET_LABELS[targetType] ?? targetType;
};
