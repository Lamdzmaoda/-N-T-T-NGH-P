package org.example.backend.exception;

import lombok.Getter;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;

@Getter
public enum ErrorCode {
    // Lỗi hệ thống hoặc lỗi chưa xác định (thường dùng mã 9999)
    UNAUTHORIZED_EXCEPTION(9999, "Unauthorized", HttpStatus.INTERNAL_SERVER_ERROR),

    // Lỗi khi tạo người dùng nhưng tên đăng nhập đã có trong hệ thống
    USER_EXISTED(1001, "user exists", HttpStatus.BAD_REQUEST),

    // Lỗi khi một khóa (key) truyền vào không hợp lệ hoặc không tìm thấy
    INVALID_KEY(1000, "invalid message key", HttpStatus.BAD_REQUEST),

    // Lỗi Validation: Tên người dùng không đủ độ dài yêu cầu
    USER_INVALID(1002, "username must be at least {min} characters", HttpStatus.BAD_REQUEST),

    // Lỗi Validation: Mật khẩu quá ngắn
    PASSWORD_INVALID(1003, "password must be at least {min} characters", HttpStatus.BAD_REQUEST),
    PHONE_INVALID(1004, "phone must be at least {min} characters", HttpStatus.BAD_REQUEST),
    // Lỗi khi tìm kiếm hoặc cập nhật một người dùng không có trong DB
    USER_NOT_EXISTED(1005, "user not exists", HttpStatus.NOT_FOUND),

    UNAUTHENTICATED(1006, "Unauthenticated", HttpStatus.UNAUTHORIZED),
    UNAUTHORIZED(1007, "You do not have permission", HttpStatus.FORBIDDEN),
    INVALID_DOB(1008, "your age must be at least {min}", HttpStatus.BAD_REQUEST),
    USER_LOCKED(1009, "Tài khoản của bạn đã bị khóa bởi quản trị viên", HttpStatus.FORBIDDEN),

    CATEGORY_NOT_FOUND(1010, "category not found", HttpStatus.NOT_FOUND),
    NOT_FOUND(1011, "not found", HttpStatus.NOT_FOUND),
    RATE_LIMIT_EXCEEDED(1012, "Bạn đã vượt quá giới hạn lượt gọi tạo lịch trình (tối đa 3 lần/phút). Vui lòng thử lại sau!", HttpStatus.TOO_MANY_REQUESTS),
    WALLET_NAME_EXISTED(1013, "Wallet exists", HttpStatus.BAD_REQUEST),
    WALLET_NOT_FOUND(1014,"wallet not exists", HttpStatus.NOT_FOUND),
    CATEGORY_EXISTED(1015, "category extsts", HttpStatus.BAD_REQUEST),
    OLD_PASSWORD_INCORRECT(1017, "Old password is incorrect", HttpStatus.BAD_REQUEST),
    PASSWORD_SAME_AS_OLD(1018, "New password cannot be the same as the old password", HttpStatus.BAD_REQUEST),
    PASSWORD_NOT_MATCH(1019, "Confirm password does not match", HttpStatus.BAD_REQUEST),
    WALLET_REQUIRED(1020, "Wallet is required", HttpStatus.BAD_REQUEST),
    AMOUNT_REQUIRED(1021, "Amount is required", HttpStatus.BAD_REQUEST),
    AMOUNT_MUST_BE_GREATER_THAN_ZERO(1022, "Amount must be greater than 0", HttpStatus.BAD_REQUEST),
    TRANSACTION_TYPE_REQUIRED(1023, "Transaction type is required", HttpStatus.BAD_REQUEST),
    TRANSACTION_NOT_FOUND(1024, "Transaction not found", HttpStatus.NOT_FOUND),
    INSUFFICIENT_BALANCE(1025, "Insufficient wallet balance", HttpStatus.BAD_REQUEST),
    DESTINATION_WALLET_REQUIRED(1026, "Destination wallet is required for transfer", HttpStatus.BAD_REQUEST),
    SAME_WALLET_TRANSFER(1027, "Source and destination wallets must be different", HttpStatus.BAD_REQUEST),
    CATEGORY_REQUIRED(1028, "Category is required for expense or income", HttpStatus.BAD_REQUEST),
    INVALID_TRANSACTION_TYPE(1029, "Transcaction type invalid", HttpStatus.BAD_REQUEST),
    // Ngân sách (Budget)
    BUDGET_ALREADY_EXISTS(1030, "Budget for this category in the month already exists", HttpStatus.BAD_REQUEST),
    BUDGET_NOT_FOUND(1031, "Budget not found", HttpStatus.NOT_FOUND),
    INVALID_OTP(1033, "Mã OTP không chính xác hoặc đã hết hạn", HttpStatus.BAD_REQUEST),
    EMAIL_NOT_VERIFIED(1034, "Tài khoản chưa được kích hoạt qua email. Vui lòng xác thực mã OTP!", HttpStatus.FORBIDDEN),
    EMAIL_EXISTED(1035, "Email này đã được sử dụng trong hệ thống", HttpStatus.BAD_REQUEST),
    SAVING_GOAL_NOT_FOUND(1036, "Mục tiêu tiết kiệm không tồn tại", HttpStatus.NOT_FOUND),
    SAVING_GOAL_NAME_EXISTED(1037, "Tên mục tiêu tiết kiệm đã tồn tại", HttpStatus.BAD_REQUEST),
    SAVING_WITHDRAW_EXCEEDED(1038, "Số tiền rút vượt quá số tiền hiện có trong mục tiêu tiết kiệm", HttpStatus.BAD_REQUEST),
    SAVING_GOAL_ALREADY_FULFILLED(1039, "Mục tiêu này đã được hiện thực hóa chi tiêu trước đó", HttpStatus.BAD_REQUEST),
    AI_RATE_LIMIT_EXCEEDED(1040, "Bạn đã sử dụng Trợ lý AI quá nhanh. Vui lòng đợi 1 phút rồi thử lại!", HttpStatus.TOO_MANY_REQUESTS),
    AI_INVALID_RECEIPT_FILE(1041, "File hóa đơn phải là ảnh JPEG, PNG hoặc WEBP và tối đa 5MB", HttpStatus.BAD_REQUEST),
    // Khoản vay & Tín dụng (Credit & Debt)
    DEBT_LOAN_NOT_FOUND(1042, "Không tìm thấy khoản vay", HttpStatus.NOT_FOUND),
    DEBT_LOAN_NAME_EXISTED(1043, "Tên khoản vay đã tồn tại", HttpStatus.BAD_REQUEST),
    INVALID_REPAYMENT_AMOUNT(1044, "Số tiền trả gốc vượt quá dư nợ còn lại", HttpStatus.BAD_REQUEST),
    REPAYMENT_AMOUNT_REQUIRED(1045, "Số tiền trả gốc hoặc trả lãi phải lớn hơn 0", HttpStatus.BAD_REQUEST),
    INITIAL_DEBT_EXCEEDS_LIMIT(1046, "Dư nợ ban đầu không được lớn hơn hạn mức tín dụng", HttpStatus.BAD_REQUEST),
    CANNOT_REDUCE_LIMIT_BELOW_DEBT(1047, "Hạn mức mới không được nhỏ hơn dư nợ hiện tại", HttpStatus.BAD_REQUEST),
    WALLET_LINKED_TO_LOAN(1048, "Ví tín dụng đang liên kết với khoản vay, vui lòng xóa từ mục Khoản vay & Tín dụng", HttpStatus.BAD_REQUEST),
    WALLET_LINKED_TO_SAVING(1049, "Ví tiết kiệm đang liên kết với mục tiêu tiết kiệm, vui lòng xóa từ mục Tiết kiệm", HttpStatus.BAD_REQUEST),
    AI_DAILY_CHAT_LIMIT_EXCEEDED(1050, "Bạn đã dùng hết 30 lượt trò chuyện PFT AI trong ngày hôm nay. Vui lòng quay lại vào ngày mai!", HttpStatus.TOO_MANY_REQUESTS),
    AI_DAILY_SCAN_LIMIT_EXCEEDED(1051, "Bạn đã dùng hết 10 lượt quét hóa đơn trong ngày hôm nay. Vui lòng quay lại vào ngày mai!", HttpStatus.TOO_MANY_REQUESTS),
    BUDGET_PAST_MONTH_NOT_ALLOWED(1052, "Không thể tạo hoặc chỉnh sửa ngân sách cho tháng trong quá khứ", HttpStatus.BAD_REQUEST),
    BUDGET_ONLY_FOR_EXPENSE(1053, "Chỉ có thể thiết lập ngân sách cho danh mục chi tiêu (EXPENSE)", HttpStatus.BAD_REQUEST),
    // Đặt lại mật khẩu (Reset password)
    GOOGLE_ACCOUNT_NO_PASSWORD(1054, "Tài khoản đăng nhập bằng Google không sử dụng mật khẩu", HttpStatus.BAD_REQUEST),
    // Giao dịch định kỳ (Recurring)
    RECURRING_TRANSACTION_NOT_FOUND(1055, "Không tìm thấy lịch giao dịch định kỳ", HttpStatus.NOT_FOUND),
    RECURRING_INVALID_DATE_RANGE(1056, "Ngày kết thúc phải sau hoặc bằng ngày bắt đầu", HttpStatus.BAD_REQUEST),
    RECURRING_ALREADY_ENDED(1057, "Lịch giao dịch định kỳ đã kết thúc, vui lòng cập nhật ngày kết thúc mới", HttpStatus.BAD_REQUEST),
    RECURRING_SKIP_EXCEEDS_END(1058, "Không thể bỏ qua kỳ tiếp theo vì đã vượt quá ngày kết thúc của lịch", HttpStatus.BAD_REQUEST),
    RECURRING_INACTIVE(1059, "Lịch đang tạm dừng, không thể bỏ qua kỳ", HttpStatus.BAD_REQUEST),
    AI_SESSION_NOT_FOUND(1060, "Không tìm thấy phiên trò chuyện AI", HttpStatus.NOT_FOUND),
    AI_SESSION_ACCESS_DENIED(1061, "Bạn không có quyền truy cập phiên trò chuyện này", HttpStatus.FORBIDDEN),
    // Giao dịch định kỳ: không cho tạo lịch bắt đầu trong quá khứ
    RECURRING_START_DATE_IN_PAST(1064, "Ngày bắt đầu không được trong quá khứ", HttpStatus.BAD_REQUEST),
    // Khoản vay cố định: giải ngân vào ví tiêu dùng thật
    DISBURSEMENT_WALLET_REQUIRED(1065, "Vui lòng chọn ví nhận tiền giải ngân", HttpStatus.BAD_REQUEST),
    DISBURSEMENT_WALLET_INVALID(1066, "Chỉ giải ngân vào ví tiền mặt, ngân hàng hoặc ví điện tử", HttpStatus.BAD_REQUEST),
    SAVING_FULFILL_REFUND_WALLET_REQUIRED(1067, "Số tiền dư cần chọn ví nhận hoàn trả khi hiện thực hóa mục tiêu", HttpStatus.BAD_REQUEST),
    // Cho vay / Phải thu (Receivable)
    RECEIVABLE_NOT_FOUND(1068, "Không tìm thấy khoản cho vay", HttpStatus.NOT_FOUND),
    RECEIVABLE_NAME_EXISTED(1069, "Tên khoản cho vay đã tồn tại", HttpStatus.BAD_REQUEST),
    RECEIVABLE_EXCEEDS_REMAINING(1070, "Số tiền thu hồi vượt quá số còn phải thu", HttpStatus.BAD_REQUEST),
    RECEIVABLE_WALLET_INVALID(1071, "Chỉ cho vay từ ví tiền mặt, ngân hàng hoặc ví điện tử", HttpStatus.BAD_REQUEST),
    EXPENSE_GROUP_NOT_FOUND(1072, "Không tìm thấy nhóm chi tiêu", HttpStatus.NOT_FOUND),
    EXPENSE_GROUP_INVITE_INVALID(1073, "Lời mời không hợp lệ hoặc đã hết hạn", HttpStatus.NOT_FOUND),
    EXPENSE_GROUP_REQUEST_NOT_FOUND(1074, "Không tìm thấy yêu cầu tham gia", HttpStatus.NOT_FOUND),
    EXPENSE_GROUP_REQUEST_REVIEWED(1075, "Yêu cầu tham gia đã được xử lý", HttpStatus.CONFLICT),
    CREDIT_WALLET_MANAGED_BY_DEBT_LEDGER(1076, "Hãy dùng Sổ nợ để quản lý và thanh toán ví tín dụng", HttpStatus.BAD_REQUEST),
    CREDIT_DEBT_WOULD_BE_NEGATIVE(1077, "Thao tác làm dư nợ thẻ nhỏ hơn 0. Vui lòng kiểm tra các khoản đã trả", HttpStatus.CONFLICT),
    GROUP_MEMBER_INVALID(1078, "Thành viên không hợp lệ trong nhóm", HttpStatus.BAD_REQUEST),
    GROUP_AMOUNT_INVALID(1079, "Số tiền phải là số nguyên dương theo đơn vị đồng", HttpStatus.BAD_REQUEST),
    GROUP_SPLIT_INVALID(1080, "Phần chia bị trùng, không hợp lệ hoặc không khớp tổng khoản chi", HttpStatus.BAD_REQUEST),
    GROUP_REQUEST_ID_REUSED(1081, "requestId đã được dùng cho nội dung khác", HttpStatus.CONFLICT),
    GROUP_EXPENSE_NOT_FOUND(1082, "Không tìm thấy khoản chi trong nhóm", HttpStatus.NOT_FOUND),
    GROUP_EXPENSE_VOIDED(1083, "Khoản chi của requestId này đã bị hủy", HttpStatus.CONFLICT),
    GROUP_LEDGER_FORBIDDEN(1084, "Bạn không có quyền thực hiện thao tác này trong nhóm", HttpStatus.FORBIDDEN),
    GROUP_SETTLEMENT_NOT_FOUND(1085, "Không tìm thấy khoản hoàn trả trong nhóm", HttpStatus.NOT_FOUND),
    GROUP_SETTLEMENT_EXCEEDS_BALANCE(1086, "Số tiền hoàn trả vượt số dư công nợ hiện tại", HttpStatus.CONFLICT),
    GROUP_SETTLEMENT_INVALID_DECISION(1087, "Trạng thái xét duyệt hoàn trả không hợp lệ", HttpStatus.BAD_REQUEST),
    GROUP_SETTLEMENT_REVIEWED(1088, "Khoản hoàn trả đã được xử lý", HttpStatus.CONFLICT),
    GROUP_WALLET_INVALID(1089, "Chỉ dùng ví tiền mặt, ngân hàng hoặc ví điện tử cho hoàn trả nhóm", HttpStatus.BAD_REQUEST),
    GROUP_MEMBER_HAS_OPEN_BALANCE(1090, "Thành viên vẫn còn công nợ hoặc yêu cầu hoàn trả đang chờ xử lý", HttpStatus.CONFLICT),
    GROUP_OWNER_CANNOT_LEAVE(1091, "Chủ nhóm không thể rời nhóm", HttpStatus.BAD_REQUEST);
    ;
    ;

    ErrorCode(int code, String message, HttpStatusCode statusCode) {
        this.code = code;
        this.message = message;
        this.statusCode = statusCode;
    }

    private int code;
    private String message;
    private HttpStatusCode statusCode;


}
