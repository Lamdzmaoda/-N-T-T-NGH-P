package org.example.backend.dto.request.group;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.UUID;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class GroupSettlementRequest {
    @NotNull(message = "Thiếu requestId")
    UUID requestId;

    @NotBlank(message = "Chọn người nhận hoàn trả")
    String toMemberId;

    @NotNull(message = "Thiếu số tiền hoàn trả")
    @Positive(message = "Số tiền hoàn trả phải lớn hơn 0")
    @Digits(integer = 19, fraction = 0, message = "Nhập số tiền hoàn trả bằng đồng, không có phần lẻ")
    BigDecimal amount;

    String fromWalletId;
}