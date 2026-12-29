package lichngay.auth;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import lichngay.ApiException;
import org.junit.jupiter.api.Test;

class AttemptLimiterTest {
    long now = 0;
    Clock clock = new Clock() {
        public ZoneId getZone() { return ZoneOffset.UTC; }
        public Clock withZone(ZoneId z) { return this; }
        public Instant instant() { return Instant.ofEpochMilli(now); }
    };

    @Test
    void khoaKhiThuQuaNhieuRoiMoLaiSau15Phut() {
        var l = new AttemptLimiter(3, clock);
        for (int i = 0; i < 3; i++) l.attempt("a");
        assertThatThrownBy(() -> l.attempt("a")).isInstanceOf(ApiException.class);
        l.attempt("b");
        now = AttemptLimiter.WINDOW_MS;
        l.attempt("a");
    }

    @Test
    void dangNhapDungThiDemLaiTuDau() {
        var l = new AttemptLimiter(2, clock);
        l.attempt("a");
        l.clear("a");
        l.attempt("a");
        l.attempt("a");
        assertThatThrownBy(() -> l.attempt("a")).isInstanceOf(ApiException.class);
    }
}
