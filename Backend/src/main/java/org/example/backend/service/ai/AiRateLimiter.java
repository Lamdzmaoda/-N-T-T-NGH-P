package org.example.backend.service.ai;

import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.example.backend.dto.response.ai.AiQuotaResponse;
import org.example.backend.entity.ai.AiDailyUsage;
import org.example.backend.exception.AppException;
import org.example.backend.exception.ErrorCode;
import org.example.backend.repository.ai.AiDailyUsageRepository;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
@RequiredArgsConstructor
@FieldDefaults(makeFinal = true)
public class AiRateLimiter {
    private static final long WINDOW_MS = 60_000L;
    private static final int MAX_CHAT_PER_MINUTE = 10;
    private static final int MAX_SCAN_PER_MINUTE = 5;
    private static final int MAX_CHAT_PER_DAY = 30;
    private static final int MAX_SCAN_PER_DAY = 10;

    AiDailyUsageRepository aiDailyUsageRepository;


    private final Map<String, Deque<Long>> requestBuckets = new ConcurrentHashMap<>();
    @Transactional
    public void checkChatLimit(String userId){
        checkMinuteLimit("CHAT: " + userId, MAX_CHAT_PER_MINUTE);
        consumeDailyQuota(userId, true);

    }
    @Transactional
    public void checkScanLimit(String userId){
        checkMinuteLimit("SCAN: " + userId, MAX_SCAN_PER_MINUTE);
        consumeDailyQuota(userId, false);
    }
    public AiQuotaResponse getQuotaStatus(String userId){
        LocalDate today = LocalDate.now();
        AiDailyUsage usage = aiDailyUsageRepository.findByUserIdAndUsageDate(userId, today)
                .orElseGet(() -> AiDailyUsage.builder()
                        .userId(userId)
                        .usageDate(today)
                        .chatCount(0)
                        .scanCount(0)
                        .build());
        return AiQuotaResponse.builder()
                .usageDate(today)
                .dailyChatLimit(MAX_CHAT_PER_DAY)
                .dailyChatUsed(usage.getChatCount())
                .dailyChatRemaining(Math.max(0, MAX_CHAT_PER_DAY - usage.getChatCount()))
                .dailyScanLimit(MAX_SCAN_PER_DAY)
                .dailyScanUsed(usage.getScanCount())
                .dailyScanRemaining(Math.max(0, MAX_SCAN_PER_DAY - usage.getScanCount()))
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
    private void consumeDailyQuota(String userId, boolean isChat) {
        LocalDate today = LocalDate.now();
        AiDailyUsage usage = aiDailyUsageRepository.findByUserIdAndUsageDateForUpdate(userId, today)
                .orElseGet(() -> aiDailyUsageRepository.save(AiDailyUsage.builder()
                        .userId(userId)
                        .usageDate(today)
                        .chatCount(0)
                        .scanCount(0)
                        .build()));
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
    }
}
