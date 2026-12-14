package org.example.backend.dto.request.admin;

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
public class AdminUserUpdateRequest {
    @Size(min = 10, message = "PHONE_INVALID")
    String phone;

    @DobConstraint(min = 18, message = "INVALID_DOB")
    LocalDate dob;

    String full_name;
    String bio;

    // null = giữ nguyên role hiện tại
    Set<String> roles;

    // null = giữ nguyên trạng thái xác thực
    Boolean emailVerified;
}