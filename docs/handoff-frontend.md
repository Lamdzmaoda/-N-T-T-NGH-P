# Tài liệu bàn giao cho Frontend — MoniQ/FinFlow

> Ngày cập nhật: 06/12/2026

## Phạm vi

Tài liệu mô tả contract API backend của **2 nhánh đẩy gần nhất** để người làm frontend tích hợp:

1. `feature/ai-motion-updates` (05/12/2026) — AI Assistant + hiệu ứng motion (GSAP/animate-ui). *(Phần khôi phục/quên mật khẩu đã loại trừ khỏi tài liệu.)*
2. `feature/recurring-transactions` (06/12/2026) — Module **giao dịch định kỳ** (backend hoàn chỉnh, frontend chưa làm).

> Lưu ý: tài liệu này **không chứa** bất kỳ credential / API key nào.

---

## 1. Quy ước chung (áp dụng toàn hệ thống)

| Mục | Giá trị |
|---|---|
| Base URL | Dev: `http://localhost:8080/api` · Prod: `/api` (context-path `/api`) |
| Auth | JWT Bearer. `Authorization: Bearer <accessToken>`; refresh qua `POST /auth/refresh` (cookie `withCredentials`) |
| Envelope thành công | `{ "code": 2000, "message": "...", "result": <data> }` (field null bị ẩn) |
| Envelope lỗi | `{ "code": <mã lỗi>, "message": "..." }` kèm HTTP status tương ứng |
| Realtime | WebSocket STOMP, kênh cá nhân `/user/queue/notifications` |
| Enum loại giao dịch | `EXPENSE`, `INCOME`, `TRANSFER` |

File tham chiếu: `Backend/src/main/java/org/example/backend/dto/ApiResponse.java`, `Backend/src/main/java/org/example/backend/exception/ErrorCode.java`.

---

## 2. Module giao dịch định kỳ (`feature/recurring-transactions`)

Cho phép tạo lịch thu/chi/chuyển tiền lặp lại. Backend hoàn chỉnh (controller + service + scheduler + 32 unit test). **Frontend chưa có** — phần chính cần xây.

### 2.1 Endpoints

Base: `/recurring-transactions`
File: `Backend/src/main/java/org/example/backend/controller/recurring/RecurringTransactionController.java`

| Method | Endpoint | Mô tả |
|---|---|---|
| POST | `/recurring-transactions` | Tạo lịch mới |
| GET | `/recurring-transactions` | Danh sách lịch của user (mới nhất trước) |
| PUT | `/recurring-transactions/{id}` | Cập nhật lịch |
| PUT | `/recurring-transactions/{id}/toggle` | Bật/tắt (tạm dừng/tiếp tục) |
| PUT | `/recurring-transactions/{id}/skip-next` | Bỏ qua kỳ sắp tới gần nhất |
| DELETE | `/recurring-transactions/{id}` | Xoá mềm |

### 2.2 Request — `RecurringTransactionRequest`

```jsonc
{
  "walletId": "uuid",              // bắt buộc (ví nguồn)
  "categoryId": "uuid",            // bắt buộc với EXPENSE/INCOME; bỏ trống với TRANSFER
  "destinationWalletId": "uuid",   // bắt buộc với TRANSFER, phải khác walletId
  "amount": 500000,                // > 0
  "type": "EXPENSE",               // EXPENSE | INCOME | TRANSFER
  "frequency": "MONTHLY",          // xem 2.4
  "startDate": "2026-12-06",       // optional, mặc định hôm nay
  "endDate": "2027-12-06",         // optional
  "reminderDaysBefore": 3,         // optional, 0–30
  "note": "Tiền trọ hàng tháng"    // optional
}
```

### 2.3 Response — `RecurringTransactionResponse`

```jsonc
{
  "id": "uuid",
  "walletId": "uuid", "walletName": "Ví chính",
  "destinationWalletId": "uuid", "destinationWalletName": "Ví tiết kiệm", // null nếu không phải TRANSFER
  "categoryId": "uuid", "categoryName": "Ăn uống",
  "categoryColor": "#f97316", "categoryIcon": "utensils",                  // null nếu TRANSFER
  "type": "EXPENSE",
  "amount": 500000,
  "note": "Tiền trọ hàng tháng",
  "frequency": "MONTHLY",
  "startDate": "2026-12-06",
  "nextRunDate": "2027-01-06",   // kỳ chạy kế tiếp
  "lastRunDate": "2026-12-06",   // null nếu chưa chạy lần nào
  "endDate": "2027-12-06",       // null nếu không có
  "reminderDaysBefore": 3,
  "isActive": true,
  "createdAt": "2026-12-06T01:55:21"
}
```

### 2.4 Tần suất — enum `RecurringFrequency`

`DAILY` (ngày) · `WEEKLY` (tuần) · `BIWEEKLY` (2 tuần) · `MONTHLY` (tháng) · `QUARTERLY` (quý/3 tháng) · `YEARLY` (năm)

### 2.5 Luật nghiệp vụ quan trọng

- **Create:** `nextRunDate = startDate` (mặc định hôm nay).
- **Update:** `startDate` chỉ **tiến `nextRunDate` về trước, không bao giờ lùi** — tránh sinh trùng kỳ đã chạy.
- **Toggle (bật lại):** nếu `endDate` đã qua → lỗi `1057`; bật lại sau thời gian dài → `nextRunDate = hôm nay` (không dồn các kỳ cũ).
- **Skip-next:** bỏ kỳ **sắp tới gần nhất = `max(nextRunDate, hôm nay)`**; nếu vượt `endDate` → lỗi `1058`; nếu đang tạm dừng → lỗi `1059`.
- **Delete:** xoá mềm (`isDeleted = true`), không xoá cứng.
- **Tự tạm dừng:** khi chạy mà ví nguồn/ví đích/danh mục không còn hợp lệ, lịch tự `isActive = false` + gửi thông báo SYSTEM.

### 2.6 Liên kết với Transaction (traceability + idempotency)

- Entity `Transaction` có thêm FK `recurring_id` → mỗi giao dịch sinh ra gắn với lịch gốc.
- `TransactionResponse` có thêm field **`recurringId`** (null với giao dịch thường).
- Bộ lọc `GET /transactions` hỗ trợ thêm param **`recurringId=...`** để xem các giao dịch sinh từ 1 lịch.
- **Chống trùng:** unique index `uk_transaction_recurring_run(recurring_id, transaction_date)` — 1 lịch chỉ sinh 1 giao dịch/ngày, kể cả khi hệ thống crash rồi chạy lại.

### 2.7 Scheduler & Notification

- Cron **`0 5 0 * * *`** (00:05 giờ VN): sinh các kỳ đến hạn + gửi nhắc hẹn. Mỗi kỳ được sinh vào lúc **08:00** của ngày chạy; catch-up tối đa **31 kỳ**/lần.
- Các loại thông báo mới (`Backend/src/main/java/org/example/backend/enums/NotificationType.java`):
  - `RECURRING_DUE_SOON` — nhắc trước `reminderDaysBefore` ngày (nội dung: ngày chạy, còn bao nhiêu ngày, nhắc đảm bảo ví đủ số dư).
  - `RECURRING_EXECUTED` — tổng kết sau khi sinh (số kỳ, tổng tiền, khoảng ngày, bỏ qua mấy kỳ).
  - `SYSTEM` — lịch tạm dừng do thiếu ví/danh mục; lịch đã kết thúc; có kỳ bị bỏ qua (kèm lý do).
- `actionUrl` của các thông báo định kỳ = **`/transactions`** (frontend dùng để điều hướng khi bấm thông báo).

---

## 3. AI Assistant (PFT AI) — `feature/ai-motion-updates`

Frontend AI đã có sẵn (`Frontend/src/services/aiService.ts`, `Frontend/src/types/ai.ts`). Phần này ghi lại contract backend.

### 3.1 Endpoints

Base: `/ai`
File: `Backend/src/main/java/org/example/backend/controller/ai/AiController.java`

| Method | Endpoint | Mô tả |
|---|---|---|
| POST | `/ai/chat` | Chat thường (trả 1 lần) |
| POST | `/ai/chat/stream` | Chat streaming SSE |
| GET | `/ai/history` | Lịch sử hội thoại |
| DELETE | `/ai/history` | Xoá lịch sử (phiên mới) |
| POST | `/ai/scan-receipt` | Quét ảnh hoá đơn (multipart, field `file`) |
| GET | `/ai/quota` | Lượt dùng còn lại trong ngày |

### 3.2 Request / Response

```jsonc
// Request chat: { "message": "..." }   (bắt buộc, tối đa 2000 ký tự)

// AiChatResponse (chat thường & payload "done" của SSE)
{
  "reply": "văn bản trả lời",
  "draft": {                       // chỉ có khi AI đề xuất 1 giao dịch để xác nhận
    "type": "EXPENSE",             // EXPENSE | INCOME
    "amount": 45000,
    "walletId": "uuid", "walletName": "Ví chính",
    "categoryId": "uuid", "categoryName": "Ăn uống",
    "note": "ăn phở",
    "transactionDate": "2026-12-06T08:00:00",
    "sufficientBalance": true,
    "warningMessage": null
  },
  "timestamp": "2026-12-06T08:00:00"
}

// ReceiptScanResponse (POST /ai/scan-receipt)
{
  "amount": 125000,
  "merchantName": "Circle K",
  "note": "Circle K — mua tạp hoá",
  "suggestedCategoryId": "uuid",
  "suggestedCategoryName": "Mua sắm",
  "transactionDate": "2026-12-06T10:30:00"  // null nếu không đọc được
}

// AiQuotaResponse (GET /ai/quota)
{
  "usageDate": "2026-12-06",
  "dailyChatLimit": 30, "dailyChatUsed": 5, "dailyChatRemaining": 25,
  "dailyScanLimit": 10, "dailyScanUsed": 2, "dailyScanRemaining": 8
}
```

### 3.3 Giao thức SSE (`/ai/chat/stream`)

`Content-Type: text/event-stream`. Ba loại event:

| Event | Data | Ý nghĩa |
|---|---|---|
| `chunk` | `{ "text": "..." }` | từng đoạn văn bản (stream token) |
| `done` | `AiChatResponse` (chỉ `draft` + `timestamp`, **không** `reply`) | kết thúc stream |
| `error` | `{ "message": "..." }` | lỗi (quá tải/gián đoạn) |

Timeout stream: 120 giây.

### 3.4 Quota & Rate limit (backend tự ép)

| Loại | Giới hạn/phút | Giới hạn/ngày | Mã lỗi khi vượt |
|---|---|---|---|
| Chat | 10 | 30 | `1040` (phút), `1050` (ngày) |
| Scan hoá đơn | 5 | 10 | `1040` (phút), `1051` (ngày) |
| File hoá đơn | — | — | `1041` (phải JPEG/PNG/WEBP, ≤ 5MB) |

### 3.5 Luồng "Preview & Confirm" (quan trọng)

AI **không tự lưu giao dịch vào DB**. Khi user nói kiểu "ăn phở 45k":

1. AI gọi tool `prepareTransactionDraft` → trả về `draft` trong response.
2. Frontend hiển thị **thẻ xem trước** (`TransactionDraftCard`), user bấm "Xác nhận lưu".
3. Frontend gọi `POST /transactions` bình thường với dữ liệu từ `draft`.

### 3.6 Motion (frontend only, đã có sẵn)

animate-ui v2 + GSAP: `AppMotion`, `AnimatedNumber`, hook `useCountUp`/`useReducedMotion`, CSS `dashboard-motion.css`. **Lưu ý:** hệ thống tôn trọng `prefers-reduced-motion` (hook `useReducedMotion`) — trên máy bật chế độ giảm chuyển động, animation sẽ tự tắt.

---

## 4. Nhắc nợ đến hạn (scheduler, cùng nhánh recurring)

- File `Backend/src/main/java/org/example/backend/scheduler/DebtDueReminderScheduler.java`: cron **08:00** hàng ngày, nhắc khoản vay sắp đến hạn trong **3 ngày**.
- NotificationType `DEBT_DUE_SOON`, `actionUrl = "/savings"`.

---

## 5. Bảng mã lỗi liên quan (frontend cần map để hiển thị)

| Code | Message (VN) | HTTP |
|---|---|---|
| 1040 | AI quá nhanh, đợi 1 phút | 429 |
| 1041 | File hoá đơn phải JPEG/PNG/WEBP ≤ 5MB | 400 |
| 1050 | Hết 30 lượt chat/ngày | 429 |
| 1051 | Hết 10 lượt scan/ngày | 429 |
| 1055 | Không tìm thấy lịch định kỳ | 404 |
| 1056 | Ngày kết thúc phải ≥ ngày bắt đầu | 400 |
| 1057 | Lịch đã kết thúc | 400 |
| 1058 | Không thể bỏ kỳ vì vượt ngày kết thúc | 400 |
| 1059 | Lịch đang tạm dừng, không bỏ kỳ được | 400 |
| 1014 / 1010 / 1028 / 1026 / 1027 / 1023 / 1022 | Ví/category không tồn tại, thiếu category, thiếu ví đích, 2 ví trùng, thiếu type, amount ≤ 0 | 4xx |

*(Phần khôi phục mật khẩu — endpoint `/auth/*` liên quan forgot/reset OTP và mã `1054` — đã loại trừ khỏi tài liệu.)*

---

## 6. Việc frontend cần làm (tổng kết)

1. **Trang `/recurring-transactions`** (chưa có): CRUD lịch định kỳ theo mục 2 — form theo chuẩn Zod + React Hook Form của dự án; hiển thị badge tần suất, trạng thái active, `nextRunDate`; nút bật/tắt, skip-next, xoá.
2. **Bộ lọc giao dịch**: thêm param `recurringId` + hiển thị badge "Định kỳ" trên giao dịch có `recurringId != null`.
3. **Icon cho 2 loại thông báo mới**: `RECURRING_DUE_SOON`, `RECURRING_EXECUTED` (đang thiếu icon).
