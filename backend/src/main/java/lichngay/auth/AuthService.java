package lichngay.auth;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.UUID;
import lichngay.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

@Service
class AuthService {
    static final Duration TOKEN_LIFE = Duration.ofDays(30);
    private static final int BCRYPT_MAX_BYTES = 72;

    record Session(String token, String email, Instant expiresAt) {}
    private record User(long id, String email, String passwordHash) {}

    private final JdbcClient db;
    private final PasswordEncoder passwords;
    private final JwtEncoder jwt;
    private final String inviteCode;
    private final String dummyHash;
    private final AttemptLimiter logins = new AttemptLimiter(10, Clock.systemUTC());
    private final AttemptLimiter invites = new AttemptLimiter(20, Clock.systemUTC());

    AuthService(JdbcClient db, PasswordEncoder passwords, JwtEncoder jwt, @Value("${app.invite-code}") String inviteCode) {
        this.db = db;
        this.passwords = passwords;
        this.jwt = jwt;
        this.inviteCode = inviteCode.strip();
        this.dummyHash = passwords.encode(UUID.randomUUID().toString());
    }

    Session register(String email, String password, String code) {
        if (inviteCode.isEmpty()) throw new ApiException(HttpStatus.FORBIDDEN, "closed", "Hiện không nhận đăng ký mới.");
        invites.attempt("invite");
        if (!MessageDigest.isEqual(bytes(inviteCode), bytes(code.strip())))
            throw new ApiException(HttpStatus.FORBIDDEN, "bad_invite", "Mã mời không đúng.");
        invites.clear("invite");
        if (bytes(password).length > BCRYPT_MAX_BYTES) throw new ApiException(HttpStatus.BAD_REQUEST, "invalid", "Mật khẩu quá dài.");
        try {
            var user = db.sql("insert into users (email, password_hash) values (?, ?) returning id, email, password_hash")
                .params(normal(email), passwords.encode(password)).query(User.class).single();
            return session(user);
        } catch (DuplicateKeyException e) {
            throw new ApiException(HttpStatus.CONFLICT, "email_taken", "Email này đã có tài khoản.");
        }
    }

    Session login(String email, String password) {
        String name = normal(email);
        logins.attempt(name);
        var user = db.sql("select id, email, password_hash from users where email = ?").param(name).query(User.class).optional();
        // Vẫn băm khi không có email này, để thời gian trả lời không lộ ra email nào có tài khoản
        boolean ok = passwords.matches(password, user.map(User::passwordHash).orElse(dummyHash));
        if (!ok || user.isEmpty()) throw new ApiException(HttpStatus.UNAUTHORIZED, "bad_login", "Email hoặc mật khẩu không đúng.");
        logins.clear(name);
        return session(user.get());
    }

    private Session session(User u) {
        var now = Instant.now();
        var claims = JwtClaimsSet.builder().subject(Long.toString(u.id)).issuedAt(now).expiresAt(now.plus(TOKEN_LIFE)).build();
        var header = JwsHeader.with(MacAlgorithm.HS256).build();
        return new Session(jwt.encode(JwtEncoderParameters.from(header, claims)).getTokenValue(), u.email, claims.getExpiresAt());
    }

    private static String normal(String email) {
        return email.strip().toLowerCase(Locale.ROOT);
    }

    private static byte[] bytes(String s) {
        return s.getBytes(StandardCharsets.UTF_8);
    }
}
