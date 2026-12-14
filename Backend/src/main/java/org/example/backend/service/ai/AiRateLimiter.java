package org.example.backend.service.ai;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.example.backend.dto.response.ai.AiQuotaResponse;
import org.example.backend.entity.ai.AiDailyUsage;
import org.example.backend.exception.AppException;
import org.example.backend.exception.ErrorCode;
import org.example.backend.repository.ai.AiDailyUsageRepository;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Component
@RequiredArgsConstructor
public class AiRateLimiter {
    private static final ZoneId QUOTA_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final LocalTime RESET_TIME = LocalTime.of(7, 0);
    private static final long WINDOW_MS = 60_000L;
    private static final int MAX_CHAT_PER_MINUTE = 10;
    private static final int MAX_SCAN_PER_MINUTE = 5;
    private static final int MAX_CHAT_PER_DAY = 30;
    private static final int MAX_SCAN_PER_DAY = 10;

    private final AiDailyUsageRepository aiDailyUsageRepository;
    @Value("${finflow.ai.daily-token-limit:100000}")
    private long dailyTokenLimit;

    private final Map<String, Deque<Long>> requestBuckets = new ConcurrentHashMap<>();
    @Transactional
    public LocalDate checkChatLimit(String userId){
        checkMinuteLimit("CHAT: " + userId, MAX_CHAT_PER_MINUTE);
        return consumeDailyQuota(userId, true);
    }
    @Transactional
    public LocalDate checkScanLimit(String userId){
        checkMinuteLimit("SCAN: " + userId, MAX_SCAN_PER_MINUTE);
        return consumeDailyQuota(userId, false);
    }
    public AiQuotaResponse getQuotaStatus(String userId){
        LocalDate usageDate = quotaDate(Instant.now());
        AiDailyUsage usage = aiDailyUsageRepository.findByUserIdAndUsageDate(userId, usageDate)
                .orElseGet(() -> AiDailyUsage.builder()
                        .userId(userId)
                        .usageDate(usageDate)
                        .chatCount(0)
                        .scanCount(0)
                        .build());
        return AiQuotaResponse.builder()
                .usageDate(usageDate)
                .dailyChatLimit(MAX_CHAT_PER_DAY)
                .dailyChatUsed(usage.getChatCount())
                .dailyChatRemaining(Math.max(0, MAX_CHAT_PER_DAY - usage.getChatCount()))
                .dailyScanLimit(MAX_SCAN_PER_DAY)
                .dailyScanUsed(usage.getScanCount())
                .dailyScanRemaining(Math.max(0, MAX_SCAN_PER_DAY - usage.getScanCount()))
                .dailyTokenUsagePercent((int) Math.min(100, Math.floor(usage.getTokenCount() * 100.0 / tokenLimit())))
                .resetsAt(usageDate.plusDays(1).atTime(RESET_TIME).atZone(QUOTA_ZONE).toOffsetDateTime())
                .build();
    }
    private void  checkMinuteLimit(String key, int limit){
        long now = System.currentTimeMillis();
        Deque<Long> timestamps = requestBuckets.computeIfAbsent(key, k -> new ArrayDeque<>());

        synchronized (timestamps){
            while (!timestamps.isEmpty() && (now - timestamps.peekFirst() > WINDOW_MS)){
                timestamps.pollFirst();
            }
            if(timestamps.size() >= limit){
                throw new AppException(ErrorCode.AI_RATE_LIMIT_EXCEEDED);
            }
            timestamps.addLast(now);
        }
    }
    @Transactional
    public void recordTokens(String userId, LocalDate usageDate, long tokens) {
        if (tokens > 0) aiDailyUsageRepository.addTokens(userId, usageDate, tokens);
    }

    private long tokenLimit() {
        return Math.max(1, dailyTokenLimit);
    }

    private LocalDate consumeDailyQuota(String userId, boolean isChat) {
        LocalDate usageDate = quotaDate(Instant.now());
        aiDailyUsageRepository.ensureDailyUsage(UUID.randomUUID().toString(), userId, usageDate);
        AiDailyUsage usage = aiDailyUsageRepository.findByUserIdAndUsageDateForUpdate(userId, usageDate)
                .orElseThrow();
        if (usage.getTokenCount() >= tokenLimit()) {
            throw new AppException(ErrorCode.AI_DAILY_TOKEN_LIMIT_EXCEEDED);
        }
        if(isChat){
            if (usage.getChatCount() >= MAX_CHAT_PER_DAY) {
                throw new AppException(ErrorCode.AI_DAILY_CHAT_LIMIT_EXCEEDED);
            }
            usage.setChatCount(usage.getChatCount() + 1);
        } else  {
            if(usage.getScanCount() >= MAX_SCAN_PER_DAY){
                throw new AppException(ErrorCode.AI_DAILY_SCAN_LIMIT_EXCEEDED);
            }
            usage.setScanCount(usage.getScanCount() + 1);
        }
        aiDailyUsageRepository.save(usage);
        return usageDate;
    }

    static LocalDate quotaDate(Instant now) {
        var local = now.atZone(QUOTA_ZONE);
        var day = local.toLocalDate();
        return local.toLocalTime().isBefore(RESET_TIME) ? day.minusDays(1) : day;
    }
}
