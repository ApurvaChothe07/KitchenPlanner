package com.kitchencraft.layout;

import com.kitchencraft.exception.RateLimitExceededException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Per-user sliding-window rate limiter to protect backend AI quotas and prevent abuse.
 */
@Component
@RequiredArgsConstructor
public class AiRateLimiter {

    private final AiProviderProperties properties;
    private final Map<String, Deque<Instant>> requestTimestamps = new ConcurrentHashMap<>();

    public void checkRateLimit(String userEmail) {
        int limit = Math.max(1, properties.getRateLimitPerMinute());
        String key = userEmail.toLowerCase().trim();
        Instant now = Instant.now();
        Instant windowStart = now.minusSeconds(60);

        Deque<Instant> timestamps = requestTimestamps.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (timestamps) {
            while (!timestamps.isEmpty() && timestamps.peekFirst().isBefore(windowStart)) {
                timestamps.pollFirst();
            }
            if (timestamps.size() >= limit) {
                throw new RateLimitExceededException(
                        "AI layout request limit reached (" + limit + " requests/minute). Please wait a moment and try again.");
            }
            timestamps.addLast(now);
        }
    }
}
