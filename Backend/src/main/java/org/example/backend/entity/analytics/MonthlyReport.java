package org.example.backend.entity.analytics;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(name = "monthly_financial_reports", uniqueConstraints =
        @UniqueConstraint(name = "uk_monthly_report_user_period", columnNames = {"user_id", "report_month"}))
public class MonthlyReport {
    @Id
    @Column(length = 80)
    private String id;

    @Column(name = "user_id", nullable = false, length = 36)
    private String userId;

    @Column(name = "report_month", nullable = false, length = 7)
    private String period;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String payload;

    public MonthlyReport(String userId, String period, String payload) {
        this.id = userId + "/" + period;
        this.userId = userId;
        this.period = period;
        this.payload = payload;
    }
}
