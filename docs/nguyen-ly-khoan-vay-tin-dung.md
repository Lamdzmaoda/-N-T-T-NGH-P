# Nguyên lý module Khoản vay & Tín dụng (Debt & Credit)

> Tài liệu giải thích nguyên lý hoạt động của module quản lý khoản vay và tín dụng
> trong hệ thống MoniQ/FinFlow — dùng cho báo cáo đồ án và buổi bảo vệ.

---

## 1. Tổng quan

Module giúp người dùng theo dõi **công nợ (liability)** — số tiền họ đang *nợ* người
khác — một cách tách bạch với **tài sản (ví)** và **thu/chi**. Module hỗ trợ hai hình
thức nợ có bản chất khác nhau, ghi nhận việc trả nợ (tách gốc/lãi), nhắc hạn trả và
sinh mã VietQR để thanh toán nhanh.

**Nguyên tắc cốt lõi:** *vay không phải thu nhập, trả nợ không phải chi tiêu.* Cả hai
chỉ là sự dịch chuyển của "công nợ", nên hệ thống ghi nhận chúng là `TRANSFER` — không
làm bơm phồng báo cáo thu nhập/chi tiêu.

---

## 2. Phân loại nợ theo bản chất

Bản chất nợ khác nhau dẫn tới cách xử lý ví khác nhau:

| Loại | Bản chất | Cách mô hình |
|---|---|---|
| `CREDIT_LINE` (hạn mức tín dụng / thẻ tín dụng) | Nợ **quay vòng**: có hạn mức, tiêu trong hạn mức, trả thì hồi hạn mức | **Một ví riêng** (loại CREDIT) |
| `TERM_LOAN` (khoản vay cố định / vay bạn bè, ngân hàng) | Nợ **đóng**: nhận một khoản cố định, trả dần gốc | **Giải ngân vào ví tiêu dùng thật** |

**Vì sao phải tách:** thẻ tín dụng *là* một tài khoản tín dụng thật (có hạn mức khả
dụng để quay vòng), còn khoản vay cố định thì tiền thực sự *về tay* người dùng để chi
tiêu. Gộp chung một kiểu sẽ sai bản chất của một trong hai.

---

## 3. Mô hình dữ liệu

### `debt_loans` (khoản vay)

| Trường | Ý nghĩa |
|---|---|
| `type` | `TERM_LOAN` (vay cố định) hoặc `CREDIT_LINE` (hạn mức tín dụng) |
| `principalAmount` | Hạn mức (với CREDIT_LINE) hoặc số tiền gốc vay (với TERM_LOAN) |
| `remainingAmount` | Dư nợ gốc còn phải trả |
| `interestRate` | Lãi suất %/năm |
| `disburseToWallet` | TERM_LOAN: có giải ngân vào ví để tiêu hay không |
| `status` | `ACTIVE` / `OVERDUE` / `PAID` |
| `dueDate` | Hạn trả (tùy chọn) |
| `lenderName` | Tên bên cho vay (ngân hàng / người cho vay) |
| `wallet` | **Ví tín dụng riêng** — chỉ dùng cho `CREDIT_LINE` |
| `disbursementWallet` | **Ví nhận tiền giải ngân** — chỉ dùng cho `TERM_LOAN` |
| `bankName` / `bankAccount` / `bankAccountName` | Thông tin ngân hàng nhận tiền để sinh VietQR |

### `debt_repayments` (lịch sử trả nợ)

Mỗi lần trả nợ ghi: `principalPaid` (gốc), `interestPaid` (lãi), `totalPaid` (tổng),
`walletId/walletName` (ví thanh toán), `repaymentDate`, `paymentMethod`.

**Quan hệ:** `DebtLoan 1 — 1 Wallet` (ví tín dụng), `DebtLoan N — 1 Wallet` (ví giải
ngân), `DebtLoan 1 — N DebtRepayment`.

---

## 4. Nguyên lý ví

- **Thẻ tín dụng** → ví `CREDIT`, `includeInTotal = false` (không cộng vào tổng tài
  sản, vì đó là tiền của ngân hàng, không phải của người dùng). Số dư ví = **hạn mức
  khả dụng còn lại** = hạn mức − dư nợ.
- **Khoản vay cố định** → **không tạo ví riêng**. Tiền giải ngân được **credit thẳng
  vào ví tiêu dùng thật** (CASH / BANK / E_WALLET) mà người dùng chọn. Nhờ vậy tiền
  vay "cầm được, tiêu được" đúng thực tế. Ví tín dụng/tiết kiệm bị cấm làm ví giải
  ngân.

---

## 5. Nguyên lý hạch toán (điểm then chốt)

Ba loại dòng tiền được ghi theo ba cách khác nhau:

1. **Giải ngân** → `TRANSFER` vào ví thật → **không tính vào thu nhập**.
2. **Trả gốc** → `TRANSFER` ra khỏi ví thanh toán → **không tính vào chi tiêu tháng**.
3. **Trả lãi** → `EXPENSE` (danh mục "Trả lãi vay") → vì **lãi là chi phí thật**.

**Hệ quả:** báo cáo "chi tiêu tháng" chỉ chứa số tiền *thực sự tiêu*, không bị đội
thêm bởi khoản trả nợ; "thu nhập" không bị ảo vì tiền vay.

---

## 6. Vòng đời khoản vay cố định (TERM_LOAN)

Ví dụ vay 10 triệu từ bạn bè:

1. **Tạo khoản vay** → dư nợ `remainingAmount = 10tr`; ví nhận tiền **+10tr**; ghi
   `TRANSFER` "Giải ngân khoản vay".
2. **Tiêu 5tr** → giao dịch `EXPENSE` bình thường từ ví. Dư nợ **không giảm** — người
   dùng vẫn nợ 10tr (tiêu tiền vay không làm giảm nợ).
3. **Trả gốc 5tr** → ví thanh toán **−5tr**; `remainingAmount 10 → 5`; ghi `TRANSFER`
   "Trả nợ gốc".
4. **Trả lãi** → ví thanh toán **−lãi**; ghi `EXPENSE` "Trả lãi vay".
5. **`remainingAmount = 0`** → trạng thái `PAID` (tất toán).

> Trường hợp khoản vay **cũ** (đã tiêu hết tiền từ trước): `disburseToWallet = false`
> → không giải ngân, chỉ theo dõi dư nợ và ghi nhận trả nợ.

---

## 7. Vòng đời thẻ tín dụng (CREDIT_LINE)

1. **Tạo thẻ** → ví CREDIT có số dư = hạn mức − dư nợ ban đầu (hạn mức khả dụng).
2. **Tiêu** → chi từ ví CREDIT → hạn mức khả dụng giảm, `remainingAmount` (dư nợ) tăng.
3. **Trả** → ví thanh toán −x, ví CREDIT **+x** (hồi hạn mức) = `TRANSFER`, dư nợ giảm.
4. **Quay vòng** → hạn mức được hồi để tiêu tiếp — đúng cơ chế thẻ tín dụng thật.

---

## 8. API

Base: `/debtLoan`

| Method | Endpoint | Chức năng |
|---|---|---|
| POST | `/debtLoan` | Tạo khoản vay / hạn mức tín dụng |
| GET | `/debtLoan` | Danh sách (lọc theo `type`, `status`, `search`) |
| GET | `/debtLoan/summary` | Tổng quan dư nợ, hạn mức khả dụng, lãi dự kiến/tháng |
| GET | `/debtLoan/{id}` | Chi tiết + lịch sử trả nợ + mã VietQR |
| PUT | `/debtLoan/{id}` | Cập nhật tên, bên cho vay, hạn mức, lãi suất, hạn trả, thông tin ngân hàng |
| POST | `/debtLoan/{id}/repayments` | Ghi nhận trả nợ (tách gốc & lãi, tự trừ ví thanh toán) |
| DELETE | `/debtLoan/{id}` | Xóa mềm khoản vay + ẩn ví tín dụng liên kết |

---

## 9. Cơ chế phụ trợ

- **Trạng thái động:** `ACTIVE` (đang trả) → `OVERDUE` (quá hạn, tính theo `dueDate`)
  → `PAID` (dư nợ = 0). OVERDUE không lưu cứng mà tính theo ngày hiện tại.
- **Nhắc nợ:** scheduler chạy **08:00 mỗi ngày**, nhắc **3 ngày trước hạn**; chống gửi
  trùng trong ngày bằng `type + title + createdAt`.
- **VietQR Napas 247:** sinh mã QR từ thông tin ngân hàng nhận tiền để trả nợ nhanh.
- **Summary:** tổng dư nợ, tổng hạn mức, hạn mức khả dụng, lãi dự kiến/tháng
  (`remainingAmount × rate / 1200`).
- **Soft-delete:** xóa khoản vay → `isActive = false` + ẩn ví tín dụng, giữ nguyên
  lịch sử (không xóa vật lý).
- **Bảo mật IDOR:** mọi truy vấn đều lọc theo `user.id` của người đang đăng nhập.
- **Khóa bi quan (pessimistic lock):** ghi nhận trả nợ dùng `PESSIMISTIC_WRITE` để
  tránh ghi đè dư nợ khi có nhiều yêu cầu đồng thời.

---

## 10. Giới hạn đã biết

- **Lãi là ước tính** (lãi đơn), chưa cộng dồn lãi kép thực tế.
- **Chưa có lịch trả góp** (amortization) — trả nợ theo từng lần ghi nhận thủ công.
- **Cho vay 2 chiều** ("người khác cần trả") nằm ngoài phạm vi module này.
