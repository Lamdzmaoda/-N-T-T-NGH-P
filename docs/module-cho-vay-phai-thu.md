# Module Cho vay / Phải thu (Receivable)

> Trạng thái: **Thiết kế backend hoàn tất — CHƯA áp dụng code, chưa compile.**
> Ngày: 2026-12-06
> Phạm vi: Backend (Spring Boot). Frontend bàn giao cho dev khác.

---

## 1. Mục tiêu

Bổ sung chiều ngược lại của module **Khoản vay & Tín dụng** (`debt_loans`): theo dõi tiền
**mình cho người khác vay** (bạn bè, người thân) và thu hồi.

Hiện tại frontend đã có card "Người khác cần trả" nhưng để placeholder
(`Frontend/src/components/savings/DebtLedger.tsx` dòng ~213: *"MoniQ chưa hỗ trợ theo dõi khoản cho vay."*).

Module này lấp đúng khoảng trống đó.

---

## 2. Quyết định thiết kế (đã chốt)

| Quyết định | Lựa chọn | Lý do |
|-----------|----------|-------|
| Nơi lưu trữ | **Entity mới `DebtReceivable`** | Không đụng module vay đang chạy, sạch, dễ test |
| Tiền khi cho vay | **Trừ ví ngay** (TRANSFER ra) | Đối xứng với "giải ngân" của module vay |
| Lãi suất | **KHÔNG có lãi suất** | Đây là sổ ghi chép cho mượn tiền, không phải tín dụng; tránh thành "vay nặng lãi" |
| Phân loại người vay | **Chưa cần** | Chỉ cần tên người vay (text tự do) |

---

## 3. Nguyên lý hạch toán

| Hành động | Cơ chế | Ghi chú |
|-----------|--------|---------|
| Cho vay | `TRANSFER` tiền **ra** khỏi ví nguồn | Không tính vào chi tiêu tháng |
| Thu hồi | `TRANSFER` tiền **vào** ví nhận | Không tính vào thu nhập tháng |
| Lãi | ❌ không có | Module cố ý không có lãi |

Điểm mấu chốt: **gốc luôn là TRANSFER**, không làm nhiễu báo cáo thu/chi tháng.

---

## 4. Cấu trúc file

### Tạo mới (14 file)

```
Backend/src/main/java/org/example/backend/
├── enums/ReceivableStatus.java
├── entity/receivable/
│   ├── DebtReceivable.java
│   └── DebtReceivableRepayment.java
├── repository/receivable/
│   ├── DebtReceivableRepository.java
│   └── DebtReceivableRepaymentRepository.java
├── dto/request/receivable/
│   ├── DebtReceivableRequest.java
│   ├── DebtReceivableUpdateRequest.java
│   └── DebtReceivableRepaymentRequest.java
├── dto/response/receivable/
│   ├── DebtReceivableResponse.java
│   ├── DebtReceivableRepaymentResponse.java
│   ├── DebtReceivableSummaryResponse.java
│   └── DebtReceivableDetailResponse.java
├── service/receivable/DebtReceivableService.java
└── controller/receivable/DebtReceivableController.java
```

### Sửa (1 file)

- `Backend/src/main/java/org/example/backend/exception/ErrorCode.java` — thêm 4 mã 1068–1071.

### Không cần sửa

- `SecurityConfig.java` — `anyRequest().authenticated()` tự bảo vệ endpoint mới.
- `CategoryDefault.java` — module này không cần category (không có lãi).

---

## 5. API Endpoints

Base path: `/debtReceivable` (đối xứng với `/debtLoan`)

| Method | Path | Mô tả | Auth |
|--------|------|-------|------|
| POST | `/debtReceivable` | Tạo khoản cho vay | ✅ |
| GET | `/debtReceivable/summary` | Tổng số còn phải thu | ✅ |
| GET | `/debtReceivable` | Danh sách (lọc status, search) | ✅ |
| GET | `/debtReceivable/{id}` | Chi tiết + lịch sử thu hồi | ✅ |
| PUT | `/debtReceivable/{id}` | Cập nhật tên/người vay/dueDate/note | ✅ |
| POST | `/debtReceivable/{id}/repayments` | Ghi nhận thu hồi | ✅ |
| DELETE | `/debtReceivable/{id}` | Xóa mềm | ✅ |

---

## 6. ErrorCode mới

```java
RECEIVABLE_NOT_FOUND(1068, "Không tìm thấy khoản cho vay", HttpStatus.NOT_FOUND),
RECEIVABLE_NAME_EXISTED(1069, "Tên khoản cho vay đã tồn tại", HttpStatus.BAD_REQUEST),
RECEIVABLE_EXCEEDS_REMAINING(1070, "Số tiền thu hồi vượt quá số còn phải thu", HttpStatus.BAD_REQUEST),
RECEIVABLE_WALLET_INVALID(1071, "Chỉ cho vay từ ví tiền mặt, ngân hàng hoặc ví điện tử", HttpStatus.BAD_REQUEST)
```

> Lưu ý: dùng lại `AMOUNT_MUST_BE_GREATER_THAN_ZERO` (1022) cho validate số tiền thu hồi > 0,
> `WALLET_NOT_FOUND` (1014) cho ví không tồn tại — không cần mã mới.

---

## 7. Luồng nghiệp vụ chính

### 7.1 Tạo khoản cho vay (`createReceivable`)

1. Validate tên không trùng (soft-delete aware).
2. Tìm ví nguồn `sourceWalletId`, chặn ví `CREDIT`/`SAVING`.
3. `sourceWallet.debit(principal)` + lưu ví.
4. Ghi `Transaction` loại `TRANSFER`, `balanceAfter = sourceWallet.getBalance()`.
5. Tạo `DebtReceivable`: `remainingAmount = principal`, `status = ACTIVE`.

### 7.2 Thu hồi (`recordRepayment`)

1. Lock `PESSIMISTIC_WRITE` khoản cho vay.
2. Validate `amount <= remainingAmount`.
3. `wallet.credit(amount)` + lưu ví.
4. Ghi `Transaction` loại `TRANSFER`, `balanceAfter = wallet.getBalance()`.
5. `remainingAmount -= amount`; nếu về 0 → `status = PAID`.
6. Lưu `DebtReceivableRepayment`.

### 7.3 Trạng thái động

- `remainingAmount == 0` → `PAID`.
- `dueDate` trong quá khứ và `remainingAmount > 0` → `OVERDUE`.
- Còn lại → `ACTIVE`.

---

## 8. Nội dung code (đầy đủ)

> Các file dưới đây là bản CUỐI CÙNG đã thống nhất (không lãi suất).
> Apply đúng thứ tự: enum → entity → repository → DTO → ErrorCode → service → controller.

### 8.1 `ReceivableStatus.java`

```java
package org.example.backend.enums;

public enum ReceivableStatus {
    ACTIVE,  // Đang còn phải thu
    PAID,    // Đã thu hồi đủ
    OVERDUE  // Đã quá hạn (tính động theo dueDate)
}
```

### 8.2 `entity/receivable/DebtReceivable.java`

```java
package org.example.backend.entity.receivable;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;
import org.example.backend.entity.User.User;
import org.example.backend.enums.ReceivableStatus;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "debt_receivables", indexes = {
        @Index(name = "idx_receivable_user_active", columnList = "user_id, is_active")
})
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class DebtReceivable {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    User user;

    @Column(nullable = false, length = 120)
    String name; // VD: Cho An vay mua xe

    @Column(name = "borrower_name", nullable = false, length = 100)
    String borrowerName; // Tên người vay

    @Column(name = "principal_amount", nullable = false, precision = 19, scale = 4)
    BigDecimal principalAmount;

    @Column(name = "remaining_amount", nullable = false, precision = 19, scale = 4)
    BigDecimal remainingAmount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    ReceivableStatus status = ReceivableStatus.ACTIVE;

    @Column(name = "due_date")
    LocalDate dueDate;

    @Column(columnDefinition = "TEXT")
    String note;

    @Builder.Default
    @Column(name = "is_active", nullable = false)
    Boolean isActive = true;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    LocalDateTime updatedAt;
}
```

### 8.3 `entity/receivable/DebtReceivableRepayment.java`

```java
package org.example.backend.entity.receivable;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "debt_receivable_repayments")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class DebtReceivableRepayment {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "debt_receivable_id", nullable = false)
    DebtReceivable debtReceivable;

    @Column(name = "amount_received", nullable = false, precision = 19, scale = 4)
    BigDecimal amountReceived;

    @Column(name = "wallet_id", length = 36)
    String walletId;

    @Column(name = "wallet_name", length = 100)
    String walletName;

    @Column(name = "received_date", nullable = false)
    LocalDateTime receivedDate;

    @Column(columnDefinition = "TEXT")
    String note;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    LocalDateTime createdAt;
}
```

### 8.4 `repository/receivable/DebtReceivableRepository.java`

```java
package org.example.backend.repository.receivable;

import jakarta.persistence.LockModeType;
import org.example.backend.entity.receivable.DebtReceivable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DebtReceivableRepository extends JpaRepository<DebtReceivable, String> {

    List<DebtReceivable> findByUserIdAndIsActiveTrueOrderByCreatedAtDesc(String userId);

    Optional<DebtReceivable> findByIdAndUserIdAndIsActiveTrue(String id, String userId);

    boolean existsByUserIdAndNameIgnoreCaseAndIsActiveTrue(String userId, String name);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM DebtReceivable r WHERE r.id = :id AND r.user.id = :userId AND (r.isActive = true)")
    Optional<DebtReceivable> findByIdAndUserIdForUpdate(@Param("id") String id, @Param("userId") String userId);
}
```

### 8.5 `repository/receivable/DebtReceivableRepaymentRepository.java`

```java
package org.example.backend.repository.receivable;

import org.example.backend.entity.receivable.DebtReceivableRepayment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DebtReceivableRepaymentRepository extends JpaRepository<DebtReceivableRepayment, String> {
    List<DebtReceivableRepayment> findByDebtReceivableIdOrderByReceivedDateDesc(String debtReceivableId);
}
```

### 8.6 `dto/request/receivable/DebtReceivableRequest.java`

```java
package org.example.backend.dto.request.receivable;

import jakarta.validation.constraints.*;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class DebtReceivableRequest {

    @NotBlank(message = "Tên khoản cho vay không được để trống")
    @Size(max = 120, message = "Tên khoản cho vay tối đa 120 ký tự")
    String name;

    @NotBlank(message = "Tên người vay không được để trống")
    @Size(max = 100, message = "Tên người vay tối đa 100 ký tự")
    String borrowerName;

    @NotNull(message = "Số tiền cho vay không được để trống")
    @Positive(message = "Số tiền cho vay phải lớn hơn 0")
    BigDecimal principalAmount;

    @NotBlank(message = "Vui lòng chọn ví nguồn để cho vay")
    String sourceWalletId;

    LocalDate dueDate;
    String note;
}
```

### 8.7 `dto/request/receivable/DebtReceivableUpdateRequest.java`

```java
package org.example.backend.dto.request.receivable;

import jakarta.validation.constraints.Size;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class DebtReceivableUpdateRequest {
    @Size(max = 120, message = "Tên khoản cho vay tối đa 120 ký tự")
    String name;

    @Size(max = 100, message = "Tên người vay tối đa 100 ký tự")
    String borrowerName;

    LocalDate dueDate;
    String note;
}
```

### 8.8 `dto/request/receivable/DebtReceivableRepaymentRequest.java`

```java
package org.example.backend.dto.request.receivable;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class DebtReceivableRepaymentRequest {

    @NotNull(message = "Số tiền thu hồi không được để trống")
    @Positive(message = "Số tiền thu hồi phải lớn hơn 0")
    BigDecimal amount;

    @NotBlank(message = "Vui lòng chọn ví nhận tiền thu hồi")
    String walletId;

    LocalDateTime receivedDate;
    String note;
}
```

### 8.9 `dto/response/receivable/DebtReceivableResponse.java`

```java
package org.example.backend.dto.response.receivable;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.*;
import lombok.experimental.FieldDefaults;
import org.example.backend.enums.ReceivableStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
@JsonInclude(JsonInclude.Include.NON_NULL)
public class DebtReceivableResponse {
    String id;
    String name;
    String borrowerName;
    BigDecimal principalAmount;
    BigDecimal remainingAmount;
    ReceivableStatus status;
    LocalDate dueDate;
    String note;
    boolean overdue;
    LocalDateTime createdAt;
}
```

### 8.10 `dto/response/receivable/DebtReceivableRepaymentResponse.java`

```java
package org.example.backend.dto.response.receivable;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class DebtReceivableRepaymentResponse {
    String id;
    String debtReceivableId;
    BigDecimal amountReceived;
    BigDecimal remainingAmountAfter;
    String walletId;
    String walletName;
    LocalDateTime receivedDate;
    String note;
    LocalDateTime createdAt;
}
```

### 8.11 `dto/response/receivable/DebtReceivableSummaryResponse.java`

```java
package org.example.backend.dto.response.receivable;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class DebtReceivableSummaryResponse {
    BigDecimal totalOutstanding;   // Tổng còn phải thu
    BigDecimal totalPrincipal;     // Tổng gốc đã cho vay
    long activeCount;
    long overdueCount;
}
```

### 8.12 `dto/response/receivable/DebtReceivableDetailResponse.java`

```java
package org.example.backend.dto.response.receivable;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class DebtReceivableDetailResponse {
    DebtReceivableResponse receivable;
    List<DebtReceivableRepaymentResponse> repayments;
}
```

### 8.13 `service/receivable/DebtReceivableService.java`

```java
package org.example.backend.service.receivable;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.example.backend.dto.request.receivable.DebtReceivableRepaymentRequest;
import org.example.backend.dto.request.receivable.DebtReceivableRequest;
import org.example.backend.dto.request.receivable.DebtReceivableUpdateRequest;
import org.example.backend.dto.response.receivable.DebtReceivableDetailResponse;
import org.example.backend.dto.response.receivable.DebtReceivableRepaymentResponse;
import org.example.backend.dto.response.receivable.DebtReceivableResponse;
import org.example.backend.dto.response.receivable.DebtReceivableSummaryResponse;
import org.example.backend.entity.Transaction;
import org.example.backend.entity.User.User;
import org.example.backend.entity.Wallet;
import org.example.backend.entity.receivable.DebtReceivable;
import org.example.backend.entity.receivable.DebtReceivableRepayment;
import org.example.backend.enums.ReceivableStatus;
import org.example.backend.enums.TransactionType;
import org.example.backend.enums.WalletType;
import org.example.backend.exception.AppException;
import org.example.backend.exception.ErrorCode;
import org.example.backend.repository.receivable.DebtReceivableRepaymentRepository;
import org.example.backend.repository.receivable.DebtReceivableRepository;
import org.example.backend.repository.transaction.TransactionRepository;
import org.example.backend.repository.wallet.WalletRepository;
import org.example.backend.service.auth.AuthenticationService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
@Slf4j
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class DebtReceivableService {

    DebtReceivableRepository debtReceivableRepository;
    DebtReceivableRepaymentRepository debtReceivableRepaymentRepository;
    WalletRepository walletRepository;
    TransactionRepository transactionRepository;
    AuthenticationService authenticationService;

    @Transactional
    public DebtReceivableResponse createReceivable(DebtReceivableRequest request) {
        User user = authenticationService.getUserByContext();
        String trimmedName = request.getName().trim();

        if (debtReceivableRepository.existsByUserIdAndNameIgnoreCaseAndIsActiveTrue(user.getId(), trimmedName)) {
            throw new AppException(ErrorCode.RECEIVABLE_NAME_EXISTED);
        }

        Wallet sourceWallet = walletRepository.findByIdAndUserIdAndIsActiveTrue(request.getSourceWalletId(), user.getId())
                .orElseThrow(() -> new AppException(ErrorCode.WALLET_NOT_FOUND));
        if (sourceWallet.getType() == WalletType.CREDIT || sourceWallet.getType() == WalletType.SAVING) {
            throw new AppException(ErrorCode.RECEIVABLE_WALLET_INVALID);
        }

        BigDecimal principal = request.getPrincipalAmount();

        // Cho vay = tiền ra khỏi ví (TRANSFER, không tính vào chi tiêu tháng)
        sourceWallet.debit(principal);
        walletRepository.save(sourceWallet);
        transactionRepository.save(Transaction.builder()
                .user(user)
                .wallet(sourceWallet)
                .amount(principal)
                .type(TransactionType.TRANSFER)
                .transactionDate(LocalDateTime.now())
                .note("Cho vay: " + trimmedName)
                .balanceAfter(sourceWallet.getBalance())
                .build());

        DebtReceivable receivable = DebtReceivable.builder()
                .user(user)
                .name(trimmedName)
                .borrowerName(request.getBorrowerName().trim())
                .principalAmount(principal)
                .remainingAmount(principal)
                .status(ReceivableStatus.ACTIVE)
                .dueDate(request.getDueDate())
                .note(blankToNull(request.getNote()))
                .isActive(true)
                .build();
        DebtReceivable saved = debtReceivableRepository.save(receivable);

        log.info("User {} lent '{}' to {}", user.getUsername(), saved.getName(), saved.getBorrowerName());
        return toResponse(saved, LocalDate.now());
    }

    public DebtReceivableSummaryResponse getSummary() {
        User user = authenticationService.getUserByContext();
        List<DebtReceivable> receivables = debtReceivableRepository.findByUserIdAndIsActiveTrueOrderByCreatedAtDesc(user.getId());

        BigDecimal totalOutstanding = BigDecimal.ZERO;
        BigDecimal totalPrincipal = BigDecimal.ZERO;
        long activeCount = 0;
        long overdueCount = 0;
        LocalDate today = LocalDate.now();

        for (DebtReceivable r : receivables) {
            totalPrincipal = totalPrincipal.add(r.getPrincipalAmount());
            totalOutstanding = totalOutstanding.add(r.getRemainingAmount());
            if (r.getRemainingAmount().compareTo(BigDecimal.ZERO) > 0) {
                activeCount++;
                if (isOverdue(r, today)) {
                    overdueCount++;
                }
            }
        }
        return DebtReceivableSummaryResponse.builder()
                .totalOutstanding(totalOutstanding)
                .totalPrincipal(totalPrincipal)
                .activeCount(activeCount)
                .overdueCount(overdueCount)
                .build();
    }

    public List<DebtReceivableResponse> getMyReceivables(ReceivableStatus status, String search) {
        User user = authenticationService.getUserByContext();
        List<DebtReceivable> receivables = debtReceivableRepository.findByUserIdAndIsActiveTrueOrderByCreatedAtDesc(user.getId());

        LocalDate today = LocalDate.now();
        String keyword = search != null ? search.trim().toLowerCase() : "";
        return receivables.stream()
                .filter(r -> status == null || resolveActualStatus(r, today) == status)
                .filter(r -> keyword.isEmpty()
                        || r.getName().toLowerCase().contains(keyword)
                        || r.getBorrowerName().toLowerCase().contains(keyword))
                .map(r -> toResponse(r, today))
                .toList();
    }

    public DebtReceivableDetailResponse getReceivableDetail(String id) {
        User user = authenticationService.getUserByContext();
        DebtReceivable receivable = debtReceivableRepository.findByIdAndUserIdAndIsActiveTrue(id, user.getId())
                .orElseThrow(() -> new AppException(ErrorCode.RECEIVABLE_NOT_FOUND));

        List<DebtReceivableRepaymentResponse> repayments =
                debtReceivableRepaymentRepository.findByDebtReceivableIdOrderByReceivedDateDesc(id)
                        .stream()
                        .map(r -> DebtReceivableRepaymentResponse.builder()
                                .id(r.getId())
                                .debtReceivableId(receivable.getId())
                                .amountReceived(r.getAmountReceived())
                                .walletId(r.getWalletId())
                                .walletName(r.getWalletName())
                                .receivedDate(r.getReceivedDate())
                                .note(r.getNote())
                                .createdAt(r.getCreatedAt())
                                .build())
                        .toList();

        return DebtReceivableDetailResponse.builder()
                .receivable(toResponse(receivable, LocalDate.now()))
                .repayments(repayments)
                .build();
    }

    @Transactional
    public DebtReceivableResponse updateReceivable(String id, DebtReceivableUpdateRequest request) {
        User user = authenticationService.getUserByContext();
        DebtReceivable receivable = debtReceivableRepository.findByIdAndUserIdAndIsActiveTrue(id, user.getId())
                .orElseThrow(() -> new AppException(ErrorCode.RECEIVABLE_NOT_FOUND));

        if (request.getName() != null && !request.getName().isBlank()) {
            String newName = request.getName().trim();
            if (!newName.equalsIgnoreCase(receivable.getName())
                    && debtReceivableRepository.existsByUserIdAndNameIgnoreCaseAndIsActiveTrue(user.getId(), newName)) {
                throw new AppException(ErrorCode.RECEIVABLE_NAME_EXISTED);
            }
            receivable.setName(newName);
        }
        if (request.getBorrowerName() != null && !request.getBorrowerName().isBlank()) {
            receivable.setBorrowerName(request.getBorrowerName().trim());
        }
        if (request.getDueDate() != null) {
            receivable.setDueDate(request.getDueDate());
        }
        if (request.getNote() != null) {
            receivable.setNote(blankToNull(request.getNote()));
        }
        return toResponse(debtReceivableRepository.save(receivable), LocalDate.now());
    }

    @Transactional
    public DebtReceivableRepaymentResponse recordRepayment(String receivableId, DebtReceivableRepaymentRequest request) {
        User user = authenticationService.getUserByContext();

        DebtReceivable receivable = debtReceivableRepository.findByIdAndUserIdForUpdate(receivableId, user.getId())
                .orElseThrow(() -> new AppException(ErrorCode.RECEIVABLE_NOT_FOUND));

        BigDecimal amount = request.getAmount();
        if (amount.compareTo(receivable.getRemainingAmount()) > 0) {
            throw new AppException(ErrorCode.RECEIVABLE_EXCEEDS_REMAINING);
        }

        Wallet wallet = walletRepository.findByIdAndUserIdAndIsActiveTrue(request.getWalletId(), user.getId())
                .orElseThrow(() -> new AppException(ErrorCode.WALLET_NOT_FOUND));

        // Thu hồi = tiền vào ví (TRANSFER, không tính vào thu nhập tháng)
        wallet.credit(amount);
        walletRepository.save(wallet);

        LocalDateTime receivedDate = request.getReceivedDate() != null ? request.getReceivedDate() : LocalDateTime.now();
        String customNote = blankToNull(request.getNote());

        transactionRepository.save(Transaction.builder()
                .user(user)
                .wallet(wallet)
                .amount(amount)
                .type(TransactionType.TRANSFER)
                .transactionDate(receivedDate)
                .note(customNote != null ? "[Thu hồi] " + customNote : "Thu hồi khoản cho vay: " + receivable.getName())
                .balanceAfter(wallet.getBalance())
                .build());

        BigDecimal newRemaining = receivable.getRemainingAmount().subtract(amount);
        receivable.setRemainingAmount(newRemaining);
        if (newRemaining.compareTo(BigDecimal.ZERO) == 0) {
            receivable.setStatus(ReceivableStatus.PAID);
        }

        DebtReceivableRepayment savedRepayment = debtReceivableRepaymentRepository.save(DebtReceivableRepayment.builder()
                .debtReceivable(receivable)
                .amountReceived(amount)
                .walletId(wallet.getId())
                .walletName(wallet.getName())
                .receivedDate(receivedDate)
                .note(customNote)
                .build());

        debtReceivableRepository.save(receivable);

        return DebtReceivableRepaymentResponse.builder()
                .id(savedRepayment.getId())
                .debtReceivableId(receivable.getId())
                .amountReceived(amount)
                .remainingAmountAfter(newRemaining)
                .walletId(wallet.getId())
                .walletName(wallet.getName())
                .receivedDate(receivedDate)
                .note(savedRepayment.getNote())
                .createdAt(savedRepayment.getCreatedAt())
                .build();
    }

    @Transactional
    public void deleteReceivable(String id) {
        User user = authenticationService.getUserByContext();
        DebtReceivable receivable = debtReceivableRepository.findByIdAndUserIdAndIsActiveTrue(id, user.getId())
                .orElseThrow(() -> new AppException(ErrorCode.RECEIVABLE_NOT_FOUND));

        receivable.setIsActive(false);
        debtReceivableRepository.save(receivable);
    }

    private ReceivableStatus resolveActualStatus(DebtReceivable receivable, LocalDate today) {
        if (receivable.getRemainingAmount().compareTo(BigDecimal.ZERO) == 0) {
            return ReceivableStatus.PAID;
        }
        return isOverdue(receivable, today) ? ReceivableStatus.OVERDUE : ReceivableStatus.ACTIVE;
    }

    private boolean isOverdue(DebtReceivable receivable, LocalDate today) {
        return receivable.getDueDate() != null
                && today.isAfter(receivable.getDueDate())
                && receivable.getRemainingAmount().compareTo(BigDecimal.ZERO) > 0;
    }

    private DebtReceivableResponse toResponse(DebtReceivable receivable, LocalDate today) {
        boolean overdue = isOverdue(receivable, today);
        return DebtReceivableResponse.builder()
                .id(receivable.getId())
                .name(receivable.getName())
                .borrowerName(receivable.getBorrowerName())
                .principalAmount(receivable.getPrincipalAmount())
                .remainingAmount(receivable.getRemainingAmount())
                .status(resolveActualStatus(receivable, today))
                .dueDate(receivable.getDueDate())
                .note(receivable.getNote())
                .overdue(overdue)
                .createdAt(receivable.getCreatedAt())
                .build();
    }

    private String blankToNull(String value) {
        return (value != null && !value.isBlank()) ? value.trim() : null;
    }
}
```

### 8.14 `controller/receivable/DebtReceivableController.java`

```java
package org.example.backend.controller.receivable;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.example.backend.dto.ApiResponse;
import org.example.backend.dto.request.receivable.DebtReceivableRepaymentRequest;
import org.example.backend.dto.request.receivable.DebtReceivableRequest;
import org.example.backend.dto.request.receivable.DebtReceivableUpdateRequest;
import org.example.backend.dto.response.receivable.DebtReceivableDetailResponse;
import org.example.backend.dto.response.receivable.DebtReceivableRepaymentResponse;
import org.example.backend.dto.response.receivable.DebtReceivableResponse;
import org.example.backend.dto.response.receivable.DebtReceivableSummaryResponse;
import org.example.backend.enums.ReceivableStatus;
import org.example.backend.service.receivable.DebtReceivableService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/debtReceivable")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Tag(name = "Receivable Management", description = "Quản lý khoản cho vay / phải thu (bạn bè, người thân) — không lãi suất")
public class DebtReceivableController {

    DebtReceivableService debtReceivableService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Tạo khoản cho vay mới")
    public ApiResponse<DebtReceivableResponse> createReceivable(@RequestBody @Valid DebtReceivableRequest request) {
        return ApiResponse.<DebtReceivableResponse>builder()
                .code(HttpStatus.CREATED.value())
                .message("Tạo khoản cho vay thành công")
                .result(debtReceivableService.createReceivable(request))
                .build();
    }

    @GetMapping("/summary")
    @Operation(summary = "Tổng quan số còn phải thu")
    public ApiResponse<DebtReceivableSummaryResponse> getSummary() {
        return ApiResponse.<DebtReceivableSummaryResponse>builder()
                .code(HttpStatus.OK.value())
                .result(debtReceivableService.getSummary())
                .build();
    }

    @GetMapping
    @Operation(summary = "Danh sách khoản cho vay (lọc theo trạng thái, từ khóa)")
    public ApiResponse<List<DebtReceivableResponse>> getMyReceivables(
            @RequestParam(required = false) ReceivableStatus status,
            @RequestParam(required = false) String search) {
        return ApiResponse.<List<DebtReceivableResponse>>builder()
                .code(HttpStatus.OK.value())
                .result(debtReceivableService.getMyReceivables(status, search))
                .build();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Chi tiết khoản cho vay kèm lịch sử thu hồi")
    public ApiResponse<DebtReceivableDetailResponse> getReceivableById(@PathVariable String id) {
        return ApiResponse.<DebtReceivableDetailResponse>builder()
                .code(HttpStatus.OK.value())
                .result(debtReceivableService.getReceivableDetail(id))
                .build();
    }

    @PutMapping("/{id}")
    @Operation(summary = "Cập nhật thông tin khoản cho vay")
    public ApiResponse<DebtReceivableResponse> updateReceivable(
            @PathVariable String id,
            @RequestBody @Valid DebtReceivableUpdateRequest request) {
        return ApiResponse.<DebtReceivableResponse>builder()
                .code(HttpStatus.OK.value())
                .message("Cập nhật khoản cho vay thành công")
                .result(debtReceivableService.updateReceivable(id, request))
                .build();
    }

    @PostMapping("/{id}/repayments")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Ghi nhận thu hồi tiền cho vay")
    public ApiResponse<DebtReceivableRepaymentResponse> recordRepayment(
            @PathVariable String id,
            @RequestBody @Valid DebtReceivableRepaymentRequest request) {
        return ApiResponse.<DebtReceivableRepaymentResponse>builder()
                .code(HttpStatus.CREATED.value())
                .message("Ghi nhận thu hồi thành công")
                .result(debtReceivableService.recordRepayment(id, request))
                .build();
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Xóa mềm khoản cho vay")
    public ApiResponse<Void> deleteReceivable(@PathVariable String id) {
        debtReceivableService.deleteReceivable(id);
        return ApiResponse.<Void>builder()
                .code(HttpStatus.OK.value())
                .message("Xóa khoản cho vay thành công")
                .build();
    }
}
```

---

## 9. Verify

```bash
mvn -B -q -DskipTests compile
```

Kỳ vọng `BUILD SUCCESS`.

Kiểm thử tay (Postman) các case:
1. Tạo khoản cho vay từ ví CASH → ví nguồn bị trừ đúng `principalAmount`, sinh 1 `TRANSFER`.
2. Tạo khoản cho vay từ ví CREDIT/SAVING → lỗi 1071.
3. Thu hồi `amount <= remainingAmount` → ví nhận cộng đúng, `remainingAmount` giảm; đủ thì `status = PAID`.
4. Thu hồi vượt số còn lại → lỗi 1070.

---

## 10. Việc còn lại (chưa làm)

| Việc | Người phụ trách | Ghi chú |
|------|----------------|---------|
| Apply 15 file + compile | (chưa thực hiện) | Code ở mục 8 chưa được tạo vào workspace |
| Frontend card "Người khác cần trả" | Frontend dev | Thêm `receivableService.ts` + dialog, gọi `/debtReceivable` |
| Unit test `DebtReceivableService` | (chưa có) | 0 test, giống module vay |

---

## 11. Ghi chú bảo vệ (defense)

- Module **cố ý không có lãi suất** — đây là sổ ghi chép cho mượn tiền giữa bạn bè/người thân,
  phân biệt rõ với module **Khoản vay & Tín dụng** (ngân hàng/tín dụng — có lãi suất).
- Hạch toán gốc bằng `TRANSFER` để không làm nhiễu báo cáo thu/chi tháng — nhất quán với module vay.
- Sử dụng `PESSIMISTIC_WRITE` lock khi thu hồi để tránh race condition trùng trừ số dư.
