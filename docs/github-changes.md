# FinFlow — Cho vay phải thu và cập nhật nghiệp vụ ví

Rà soát ngày 06/12/2026 trên nhánh `feature/recurring-transactions` so với commit `654df35`. Phạm vi gồm **25 tệp Backend** (14 tệp mới, 11 tệp sửa) và **3 tài liệu mới**.

## Thay đổi nghiệp vụ

- **Cho vay / phải thu.** Thêm API tạo, xem, tìm kiếm, cập nhật, xóa mềm và ghi nhận thu hồi khoản cho vay. Khi cho vay, ví nguồn giảm. Khi thu hồi, ví nhận tăng và số còn phải thu giảm. Cả hai luồng ghi `TRANSFER` để loại khỏi tổng thu, chi. Backend chặn thu vượt số còn lại, khóa bản ghi khoản phải thu khi ghi nhận thu hồi và tính trạng thái quá hạn theo hạn trả. [Service cho vay phải thu](../Backend/src/main/java/org/example/backend/service/receivable/DebtReceivableService.java#L50)
- **Khoản vay cố định và tín dụng.** `TERM_LOAN` có thể giải ngân vào ví chi tiêu đang hoạt động của người dùng và ghi `TRANSFER`. Khi bật giải ngân và số tiền dương, request cần `disbursementWalletId`. Response trả thêm ID và tên ví nhận. `CREDIT_LINE` tiếp tục dùng ví `CREDIT` để theo dõi hạn mức khả dụng. [Luồng tạo khoản vay](../Backend/src/main/java/org/example/backend/service/debt/DebtLoanService.java#L57)
- **Mục tiêu tiết kiệm.** Khi hoàn tất mục tiêu, số tiền ghi chi tối đa bằng mức mục tiêu. Nếu có dư, request cần `destinationWalletId` để chuyển trả phần dư. Response trả thêm `excessAmount`. [Luồng hoàn tất mục tiêu](../Backend/src/main/java/org/example/backend/service/saving/SavingGoalService.java#L178)
- **Giao dịch định kỳ.** API tạo lịch từ chối ngày bắt đầu trong quá khứ với mã `1064`. Thông báo sắp đến hạn, tạm dừng do thiếu dữ liệu, hết hạn và bỏ qua kỳ dẫn tới `/recurring-transactions`. [Tạo và nhắc lịch](../Backend/src/main/java/org/example/backend/service/recurring/RecurringTransactionService.java#L58) · [Xử lý lịch](../Backend/src/main/java/org/example/backend/service/recurring/RecurringTransactionProcessor.java#L72)

## API cho vay / phải thu

| Phương thức | Đường dẫn | Chức năng |
| --- | --- | --- |
| POST | `/debtReceivable` | Tạo khoản cho vay |
| GET | `/debtReceivable` | Xem danh sách, hỗ trợ `status` và `search` |
| GET | `/debtReceivable/summary` | Tổng tiền đã cho vay, tổng còn phải thu, số khoản đang còn nợ và quá hạn |
| GET | `/debtReceivable/{id}` | Xem chi tiết và lịch sử thu hồi |
| PUT | `/debtReceivable/{id}` | Cập nhật thông tin khoản cho vay |
| POST | `/debtReceivable/{id}/repayments` | Ghi nhận một lần thu hồi |
| DELETE | `/debtReceivable/{id}` | Xóa mềm khoản cho vay |

[Ánh xạ endpoint trong controller](../Backend/src/main/java/org/example/backend/controller/receivable/DebtReceivableController.java#L25)

## Vấn đề phát hiện khi rà soát

1. **Tạo khoản vay cố định có thể lỗi khi lưu.** `TERM_LOAN` truyền `wallet = null` vào entity trong khi cột `debt_loans.wallet_id` vẫn được ánh xạ với `nullable = false`. [Gán ví khi tạo khoản vay](../Backend/src/main/java/org/example/backend/service/debt/DebtLoanService.java#L123) · [Ánh xạ cột](../Backend/src/main/java/org/example/backend/entity/debt/DebtLoan.java#L38)
2. **Trả gốc khoản vay cố định có thể thiếu bút toán.** Nhánh lưu `TRANSFER` cho `TERM_LOAN` nằm trong `else` của điều kiện `principalPaid > 0`. Vì vậy, trả gốc dương có thể giảm số dư ví và dư nợ nhưng thiếu bút toán `TRANSFER`. Lần chỉ trả lãi có thể sinh một bút toán trả gốc bằng 0. [Nhánh ghi giao dịch trả gốc](../Backend/src/main/java/org/example/backend/service/debt/DebtLoanService.java#L322)
3. **Chi phí lãi vay có thể thiếu danh mục.** Danh sách khởi tạo đã bỏ `Trả lãi vay`, trong khi service vẫn tìm đúng tên này và dùng `null` khi danh mục chưa tồn tại. [Danh mục mặc định](../Backend/src/main/java/org/example/backend/constrant/CategoryDefault.java#L24) · [Ghi chi phí lãi vay](../Backend/src/main/java/org/example/backend/service/debt/DebtLoanService.java#L359)

## Kết quả kiểm tra

- `git diff --check HEAD` đạt.
- Maven biên dịch Backend bằng Java 21. Test khởi động Spring Boot không kết nối được MySQL, nên chưa xác nhận các luồng chạy với cơ sở dữ liệu.
- Chạy riêng 32 unit test, **27 đạt và 5 lỗi**. Cả 5 test lỗi vẫn mong đợi thông báo dẫn tới `/transactions` trong khi code gửi `/recurring-transactions`. [Test bộ xử lý](../Backend/src/test/java/org/example/backend/service/recurring/RecurringTransactionProcessorTest.java#L140) · [Test nhắc lịch](../Backend/src/test/java/org/example/backend/service/recurring/RecurringTransactionServiceTest.java#L213)

## Danh sách tệp Backend

Đường dẫn dưới đây tính từ `Backend/src/main/java/org/example/backend/`.

| Thay đổi | Tệp | Nội dung |
| --- | --- | --- |
| Thêm | [`controller/receivable/DebtReceivableController.java`](../Backend/src/main/java/org/example/backend/controller/receivable/DebtReceivableController.java#L25) | 7 endpoint cho vay và thu hồi |
| Thêm | [`service/receivable/DebtReceivableService.java`](../Backend/src/main/java/org/example/backend/service/receivable/DebtReceivableService.java#L50) | Tạo khoản cho vay, thu hồi, truy vấn và xóa mềm |
| Thêm | [`entity/receivable/DebtReceivable.java`](../Backend/src/main/java/org/example/backend/entity/receivable/DebtReceivable.java#L16) | Dữ liệu khoản phải thu |
| Thêm | [`entity/receivable/DebtReceivableRepayment.java`](../Backend/src/main/java/org/example/backend/entity/receivable/DebtReceivableRepayment.java#L12) | Lịch sử thu hồi |
| Thêm | [`repository/receivable/DebtReceivableRepository.java`](../Backend/src/main/java/org/example/backend/repository/receivable/DebtReceivableRepository.java#L23) | Truy vấn theo chủ sở hữu, trạng thái hoạt động và khóa khi thu hồi |
| Thêm | [`repository/receivable/DebtReceivableRepaymentRepository.java`](../Backend/src/main/java/org/example/backend/repository/receivable/DebtReceivableRepaymentRepository.java#L11) | Truy vấn lịch sử theo ngày thu |
| Thêm | [`enums/ReceivableStatus.java`](../Backend/src/main/java/org/example/backend/enums/ReceivableStatus.java#L3) | Trạng thái khoản phải thu |
| Thêm | [`dto/request/receivable/DebtReceivableRequest.java`](../Backend/src/main/java/org/example/backend/dto/request/receivable/DebtReceivableRequest.java#L15) | Dữ liệu tạo khoản cho vay |
| Thêm | [`dto/request/receivable/DebtReceivableUpdateRequest.java`](../Backend/src/main/java/org/example/backend/dto/request/receivable/DebtReceivableUpdateRequest.java#L17) | Dữ liệu cập nhật khoản cho vay |
| Thêm | [`dto/request/receivable/DebtReceivableRepaymentRequest.java`](../Backend/src/main/java/org/example/backend/dto/request/receivable/DebtReceivableRepaymentRequest.java#L18) | Dữ liệu ghi nhận thu hồi |
| Thêm | [`dto/response/receivable/DebtReceivableResponse.java`](../Backend/src/main/java/org/example/backend/dto/response/receivable/DebtReceivableResponse.java#L18) | Thông tin khoản cho vay |
| Thêm | [`dto/response/receivable/DebtReceivableDetailResponse.java`](../Backend/src/main/java/org/example/backend/dto/response/receivable/DebtReceivableDetailResponse.java#L13) | Chi tiết kèm lịch sử thu hồi |
| Thêm | [`dto/response/receivable/DebtReceivableRepaymentResponse.java`](../Backend/src/main/java/org/example/backend/dto/response/receivable/DebtReceivableRepaymentResponse.java#L14) | Thông tin lần thu hồi |
| Thêm | [`dto/response/receivable/DebtReceivableSummaryResponse.java`](../Backend/src/main/java/org/example/backend/dto/response/receivable/DebtReceivableSummaryResponse.java#L13) | Tổng tiền và số lượng khoản phải thu |
| Sửa | [`dto/request/debt/DebtLoanRequest.java`](../Backend/src/main/java/org/example/backend/dto/request/debt/DebtLoanRequest.java#L46) | ID ví nhận giải ngân |
| Sửa | [`dto/response/debt/DebtLoanResponse.java`](../Backend/src/main/java/org/example/backend/dto/response/debt/DebtLoanResponse.java#L24) | ID và tên ví nhận giải ngân |
| Sửa | [`entity/debt/DebtLoan.java`](../Backend/src/main/java/org/example/backend/entity/debt/DebtLoan.java#L41) | Quan hệ với ví nhận giải ngân |
| Sửa | [`service/debt/DebtLoanService.java`](../Backend/src/main/java/org/example/backend/service/debt/DebtLoanService.java#L57) | Tạo khoản vay, giải ngân và cập nhật hạch toán trả gốc |
| Sửa | [`constrant/CategoryDefault.java`](../Backend/src/main/java/org/example/backend/constrant/CategoryDefault.java#L24) | Bỏ mục `Trả lãi vay` khỏi danh sách khởi tạo |
| Sửa | [`dto/request/saving/SavingFulfillRequest.java`](../Backend/src/main/java/org/example/backend/dto/request/saving/SavingFulfillRequest.java#L15) | ID ví nhận hoàn phần dư |
| Sửa | [`dto/response/saving/SavingGoalResponse.java`](../Backend/src/main/java/org/example/backend/dto/response/saving/SavingGoalResponse.java#L33) | Trường `excessAmount` |
| Sửa | [`service/saving/SavingGoalService.java`](../Backend/src/main/java/org/example/backend/service/saving/SavingGoalService.java#L178) | Ghi chi theo mục tiêu và hoàn phần dư |
| Sửa | [`service/recurring/RecurringTransactionService.java`](../Backend/src/main/java/org/example/backend/service/recurring/RecurringTransactionService.java#L60) | Kiểm tra ngày bắt đầu và đổi đích thông báo nhắc lịch |
| Sửa | [`service/recurring/RecurringTransactionProcessor.java`](../Backend/src/main/java/org/example/backend/service/recurring/RecurringTransactionProcessor.java#L75) | Đổi đích thông báo của bộ xử lý lịch |
| Sửa | [`exception/ErrorCode.java`](../Backend/src/main/java/org/example/backend/exception/ErrorCode.java#L85) | Mã lỗi mới từ `1064` đến `1071` |

## Tài liệu mới

| Tệp | Nội dung |
| --- | --- |
| [`docs/handoff-frontend.md`](handoff-frontend.md#L1) | Bàn giao hợp đồng API giao dịch định kỳ và AI Assistant |
| [`docs/module-cho-vay-phai-thu.md`](module-cho-vay-phai-thu.md#L1) | Thiết kế, API và hướng dẫn kiểm thử module cho vay phải thu |
| [`docs/nguyen-ly-khoan-vay-tin-dung.md`](nguyen-ly-khoan-vay-tin-dung.md#L1) | Mô hình ví và nguyên lý hạch toán khoản vay, tín dụng |

## Trạng thái trước khi commit

- Cả 14 tệp Java mới có trạng thái `AM`. Staging hiện chứa bản đầu của các tệp này, còn phần triển khai đầy đủ nằm trong working tree. 11 tệp Java sửa và 3 tài liệu mới cũng đang ngoài staging.
- Git ghi nhận thêm 134 tệp chưa theo dõi trong `.ua/`, chủ yếu là dữ liệu phân tích mã nguồn và tệp tạm. Nên rà riêng thư mục này trước khi chọn tệp đưa lên GitHub.
