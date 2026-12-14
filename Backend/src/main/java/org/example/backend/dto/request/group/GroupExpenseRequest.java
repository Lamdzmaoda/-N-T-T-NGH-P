package org.example.backend.dto.request.group;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.example.backend.enums.GroupSplitMode;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class GroupExpenseRequest {
    @NotNull(message = "Thiếu requestId")
    UUID requestId;

    @NotBlank(message = "Tên khoản chi không được để trống")
    @Size(max = 120, message = "Tên khoản chi tối đa 120 ký tự")
    String name;

    @NotNull(message = "Thiếu ngày chi")
    LocalDate spentOn;

    @NotNull(message = "Thiếu tổng tiền")
    @Positive(message = "Tổng tiền phải lớn hơn 0")
    @Digits(integer = 19, fraction = 0, message = "Nhập tổng tiền bằng đồng, không có phần lẻ")
    BigDecimal amount;

    @NotNull(message = "Chọn cách chia")
    GroupSplitMode splitMode;

    @NotEmpty(message = "Chọn ít nhất một người chịu chi phí")
    List<@NotNull @Valid GroupExpenseShareRequest> shares;
}