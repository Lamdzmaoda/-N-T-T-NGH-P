package org.example.backend.service.notification;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.example.backend.entity.analytics.SpendingAnomalyDispatch;
import org.example.backend.enums.NotificationType;
import org.example.backend.repository.analytics.SpendingAnomalyDispatchRepository;
import org.example.backend.repository.auth.UserRepository;
import org.example.backend.service.analytics.SpendingAnomalyService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.YearMonth;
import java.time.format.DateTimeFormatter;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class SpendingAnomalyAlertService {
    private static final DateTimeFormatter DISPLAY_DATE = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    UserRepository userRepository;
    SpendingAnomalyDispatchRepository dispatches;
    NotificationPushService notifications;

    @Transactional
    public void send(String userId, SpendingAnomalyService.Report report) {
        if (report.anomalies().isEmpty()) {
            return;
        }

        var user = userRepository.lockActiveUserForNotification(userId).orElse(null);
        if (user == null) {
            return;
        }

        var month = YearMonth.from(report.through());
        String cutoff = report.through().format(DISPLAY_DATE);
        for (var anomaly : report.anomalies()) {
            String key = "%s/%s/%s".formatted(userId, anomaly.categoryId(), month);
            if (dispatches.existsById(key)) {
                continue;
            }

            dispatches.save(new SpendingAnomalyDispatch(key));
            String prompt = """
                    Giải thích cảnh báo chi tiêu đã tạo đến hết ngày %s.
                    Số liệu cảnh báo là %s
                    Giải thích mức tăng dựa trên số liệu này. Nếu lấy thêm giao dịch mới,
                    hãy ghi rõ ngày chốt dữ liệu mới để tránh nhầm hai kỳ.
                    """.formatted(cutoff, anomaly.summary());

            notifications.notifyAfterCommit(
                    user,
                    "Chi tiêu tăng bất thường",
                    "Tính đến hết ngày %s. %s".formatted(cutoff, anomaly.summary()),
                    NotificationType.AI_SPENDING_ANOMALY,
                    "/ai-assistant",
                    prompt);
        }
    }
}
