package org.example.backend.dto.response.admin;

import lombok.*;
import lombok.experimental.FieldDefaults;
import org.example.backend.dto.response.auth.RoleResponse;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Set;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AdminUserResponse {
    String id;
    String username;
    String email;
    String phone;
    LocalDate dob;
    String full_name;
    Set<RoleResponse> roles;
    String avatarUrl;
    String bio;
    Boolean isActive;
    Boolean isEmailVerified;
    String provider;
    LocalDateTime create_at;
    LocalDateTime update_at;
}