package lichngay.auth;

import java.time.Clock;
import java.util.HashMap;
import java.util.Map;
import org.springframework.http.HttpStatus;
import lichngay.ApiException;

/**
 * Giới hạn số lần thử trong 15 phút. Đếm theo tên (email), không theo địa chỉ IP,
 * vì sau máy chủ trung gian thì người gọi có thể giả địa chỉ.
 */
class AttemptLimiter {
    static final long WINDOW_MS = 15 * 60 * 1000;
    private static final int MAX_NAMES = 10_000;

    private record Count(int n, long until) {}

    private final int max;
    private final Clock clock;
    private final Map<String, Count> counts = new HashMap<>();

    AttemptLimiter(int max, Clock clock) {
        this.max = max;
        this.clock = clock;
    }

    /** Gọi trước khi kiểm tra mật khẩu, để nhiều lần thử cùng lúc vẫn bị đếm đủ. */
    synchronized void attempt(String name) {
        long now = clock.millis();
        if (counts.size() >= MAX_NAMES) counts.values().removeIf(c -> c.until <= now);
        var c = counts.get(name);
        if (c == null || c.until <= now) c = new Count(0, now + WINDOW_MS);
        if (c.n >= max || (counts.size() >= MAX_NAMES && !counts.containsKey(name)))
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "too_many", "Thử sai quá nhiều lần. Đợi 15 phút rồi thử lại.");
        counts.put(name, new Count(c.n + 1, c.until));
    }

    synchronized void clear(String name) {
        counts.remove(name);
    }
}
