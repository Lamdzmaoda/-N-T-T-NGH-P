package org.example.backend.dto.request.admin;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.*;
import lombok.experimental.FieldDefaults;
import org.example.backend.validator.DobConstraint;

import java.time.LocalDate;
import java.util.Set;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AdminUserCreateRequest {
    @NotBlank(message = "Tên đăng nhập không được để trống")
    @Size(min = 3, message = "USER_INVALID")
    String username;

    @NotBlank(message = "Email không được để trống")
    @Email(message = "Địa chỉ email không hợp lệ")
    String email;

    @NotBlank(message = "Mật khẩu không được để trống")
    @Size(min = 8, message = "PASSWORD_INVALID")
    @Pattern(regexp = "^(?=.*[0-9])(?=.*[^A-Za-z0-9\\s]).{8,}$", message = "PASSWORD_WEAK")
    String password;

    String phone;

    @DobConstraint(min = 18, message = "INVALID_DOB")
    LocalDate dob;

    String full_name;

    // null/rỗng => mặc định USER
    Set<String> roles;

    // true: gửi OTP như đăng ký thường, false: đánh dấu đã xác thực email
    @Builder.Default
    boolean sendVerificationEmail = true;
}