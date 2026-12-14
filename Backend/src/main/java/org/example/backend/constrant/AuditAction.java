package org.example.backend.constrant;

/**
 * Danh sách hành động được ghi vào nhật ký hệ thống (audit log).
 * Giá trị phải khớp với danh sách hiển thị ở Frontend.
 */
public class AuditAction {

    // Người dùng
    public static final String USER_CREATE = "USER_CREATE";
    public static final String USER_UPDATE = "USER_UPDATE";
    public static final String USER_LOCK = "USER_LOCK";
    public static final String USER_UNLOCK = "USER_UNLOCK";
    public static final String USER_RESET_PASSWORD = "USER_RESET_PASSWORD";

    // Phân quyền
    public static final String ROLE_CREATE = "ROLE_CREATE";
    public static final String ROLE_UPDATE = "ROLE_UPDATE";
    public static final String ROLE_DELETE = "ROLE_DELETE";
    public static final String PERMISSION_CREATE = "PERMISSION_CREATE";
    public static final String PERMISSION_DELETE = "PERMISSION_DELETE";

    // Nội dung (Blog)
    public static final String CONTENT_CREATE = "CONTENT_CREATE";
    public static final String CONTENT_UPDATE = "CONTENT_UPDATE";
    public static final String CONTENT_PUBLISH = "CONTENT_PUBLISH";
    public static final String CONTENT_UNPUBLISH = "CONTENT_UNPUBLISH";
    public static final String CONTENT_DELETE = "CONTENT_DELETE";

    // Liên hệ
    public static final String CONTACT_UPDATE = "CONTACT_UPDATE";
    public static final String CONTACT_DELETE = "CONTACT_DELETE";

    private AuditAction() {
    }
}
