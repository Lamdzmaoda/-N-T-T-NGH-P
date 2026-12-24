package org.example.backend.dto.request.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.example.backend.entity.RBAC.Role;
import org.example.backend.validator.DobConstraint;

import java.time.LocalDate;
import java.util.Set;

@Data
@AllArgsConstructor
@NoArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class  UserRequest {
    @Size(min = 3, message = "USER_INVALID")
    String username;
    @NotBlank(message = "Email không được để trống")
    @Email(message = "Địa chỉ email không hợp lệ")
    String email;
    @Size(min = 8, message = "PASSWORD_INVALID")
    @Pattern(regexp = "^(?=.*[0-9])(?=.*[^A-Za-z0-9\\s]).{8,}$", message = "PASSWORD_WEAK")
    String password;

    String phone;
    @DobConstraint(min = 18, message = "INVALID_DOB")
    LocalDate dob;
    String full_name;
}
