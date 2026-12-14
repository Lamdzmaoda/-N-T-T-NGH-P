package org.example.backend.entity.ai;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.annotations.ColumnDefault;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "ai_daily_usage",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_ai_usage_user_date", columnNames = {"user_id", "usage_date"})
        }
)
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AiDailyUsage {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String id;

    @Column(name = "user_id", nullable = false, length = 36)
    String userId;

    @Column(name = "usage_date", nullable = false)
    LocalDate usageDate;

    @Builder.Default
    @Column(name = "chat_count", nullable = false)
    int chatCount = 0;

    @Builder.Default
    @Column(name = "scan_count", nullable = false)
    int scanCount = 0;

    @Column(name = "token_count", nullable = false)
    @ColumnDefault("0")
    long tokenCount;

    @UpdateTimestamp
    @Column(name = "updated_at")
    LocalDateTime updatedAt;
}
