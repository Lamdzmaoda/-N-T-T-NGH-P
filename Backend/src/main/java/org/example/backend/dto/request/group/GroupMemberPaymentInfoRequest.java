package org.example.backend.dto.request.group;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class GroupMemberPaymentInfoRequest {
    @NotBlank(message = "Thiếu mã/tên ngân hàng nhận tiền")
    @Size(max = 32, message = "Mã ngân hàng tối đa 32 ký tự")
    String bankName;

    @NotBlank(message = "Thiếu số tài khoản nhận tiền")
    @Size(max = 32, message = "Số tài khoản tối đa 32 ký tự")
    String bankAccount;

    @Size(max = 100, message = "Tên chủ tài khoản tối đa 100 ký tự")
    String bankAccountName;
}