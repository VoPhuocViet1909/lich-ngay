package lichngay;

import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.jdbc.autoconfigure.JdbcConnectionDetails;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Nhận nguyên chuỗi kết nối chép từ Neon (postgresql://tên:mật-khẩu@máy-chủ/database?...) và đổi sang dạng Java cần. */
@Configuration
class DatabaseConfig {
    record Details(String url, String user, String password) {}

    // Neon có thể cho chép cả lệnh: psql 'postgresql://...'
    private static final Pattern URL = Pattern.compile("postgres(?:ql)?://[^\\s'\"]+");

    @Bean
    JdbcConnectionDetails jdbcConnectionDetails(@Value("${DATABASE_URL:}") String text) {
        var d = parse(text);
        return new JdbcConnectionDetails() {
            @Override public String getJdbcUrl() { return d.url(); }
            @Override public String getUsername() { return d.user(); }
            @Override public String getPassword() { return d.password(); }
        };
    }

    // Không đưa chuỗi gốc vào thông báo lỗi, vì trong đó có mật khẩu
    static Details parse(String text) {
        var m = URL.matcher(text);
        if (!m.find()) throw bad();
        URI u;
        try {
            u = URI.create(m.group());
        } catch (IllegalArgumentException e) {
            throw bad();
        }
        String login = u.getRawUserInfo(), path = u.getRawPath();
        int colon = login == null ? -1 : login.indexOf(':');
        if (colon < 1 || u.getHost() == null || path == null || path.length() < 2) throw bad();
        // Địa chỉ "-pooler" của Neon không hợp với bước tạo bảng, nên luôn nối trực tiếp
        String host = u.getHost().endsWith(".neon.tech") ? u.getHost().replaceFirst("-pooler\\.", ".") : u.getHost();
        String query = u.getRawQuery() == null ? "" : "?" + u.getRawQuery().replace("channel_binding=", "channelBinding=");
        String jdbc = "jdbc:postgresql://" + host + (u.getPort() < 0 ? "" : ":" + u.getPort()) + path + query;
        return new Details(jdbc, decode(login.substring(0, colon)), decode(login.substring(colon + 1)));
    }

    private static String decode(String s) {
        return URLDecoder.decode(s.replace("+", "%2B"), StandardCharsets.UTF_8);
    }

    private static IllegalStateException bad() {
        return new IllegalStateException("DATABASE_URL chưa đúng. Cần dạng postgresql://tên:mật-khẩu@máy-chủ/database?sslmode=require");
    }
}
