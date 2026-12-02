package org.example.backend.enums;

public enum DebtLoanStatus {
    ACTIVE,  // Đang còn dư nợ / đang hoạt động
    PAID,    // Đã thanh toán hết dư nợ
    OVERDUE  // Đã quá hạn thanh toán (tính động theo dueDate)
}