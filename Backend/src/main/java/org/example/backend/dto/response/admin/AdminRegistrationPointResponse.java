package org.example.backend.dto.response.admin;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AdminRegistrationPointResponse {
    int year;
    int month;
    String period;   // "MM/yyyy"
    long total;
}