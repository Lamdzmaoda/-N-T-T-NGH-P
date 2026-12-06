package org.example.backend.enums;

public enum ReceivableStatus {
    ACTIVE,  // Đang còn phải thu
    PAID,    // Đã thu hồi đủ
    OVERDUE  // Đã quá hạn (tính động theo dueDate)
}
