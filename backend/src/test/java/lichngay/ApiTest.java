package lichngay;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.ArrayList;
import java.util.concurrent.Callable;
import java.util.concurrent.Executors;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.simple.JdbcClient;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Chạy cả ứng dụng với PostgreSQL thật. Các bài này XÓA HẾT dữ liệu, nên cần một database riêng để thử. */
@EnabledIfEnvironmentVariable(named = "TEST_DB_URL", matches = ".+", disabledReason = "Cần TEST_DB_URL trỏ tới một database trống để thử")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
    "spring.config.import=", "spring.datasource.url=${TEST_DB_URL}", "spring.datasource.username=${TEST_DB_USER}", "spring.datasource.password=${TEST_DB_PASSWORD}",
    "app.jwt-secret=chi-dung-khi-kiem-thu-0123456789abcdef", "app.invite-code=ma-moi-thu", "app.frontend-origin=http://web.test"})
class ApiTest {
    record Res(int status, JsonNode body) {}

    @Value("${local.server.port}") int port;
    @Autowired JdbcClient db;
    final HttpClient http = HttpClient.newHttpClient();
    final JsonMapper json = new JsonMapper();

    @BeforeEach
    void clean() {
        db.sql("delete from users").update();
    }

    HttpResponse<String> send(String method, String path, String token, String body, String... headers) throws Exception {
        var r = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path)).header("Content-Type", "application/json")
            .method(method, body == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(body));
        if (token != null) r.header("Authorization", "Bearer " + token);
        if (headers.length > 0) r.headers(headers);
        return http.send(r.build(), HttpResponse.BodyHandlers.ofString());
    }

    Res call(String method, String path, String token, String body) throws Exception {
        var r = send(method, path, token, body);
        return new Res(r.statusCode(), r.body().isEmpty() ? null : json.readTree(r.body()));
    }

    Res register(String email, String password, String code) throws Exception {
        return call("POST", "/api/auth/register", null, json.writeValueAsString(java.util.Map.of("email", email, "password", password, "inviteCode", code)));
    }

    String user(String email) throws Exception {
        var r = register(email, "mat-khau-dai", "ma-moi-thu");
        assertThat(r.status).isEqualTo(201);
        return r.body.get("token").asString();
    }

    Res login(String email, String password) throws Exception {
        return call("POST", "/api/auth/login", null, json.writeValueAsString(java.util.Map.of("email", email, "password", password)));
    }

    Res put(String token, String key, String data, long base) throws Exception {
        return call("PUT", "/api/docs/" + key, token, "{\"data\":" + data + ",\"baseVersion\":" + base + "}");
    }

    @Test
    void dangKyRoiDangNhap() throws Exception {
        user("Viet@Example.com ".strip());
        var r = login("viet@example.com", "mat-khau-dai");
        assertThat(r.status).isEqualTo(200);
        assertThat(call("GET", "/api/docs", r.body.get("token").asString(), null).status).isEqualTo(200);
        assertThat(login("viet@example.com", "sai-mat-khau").status).isEqualTo(401);
        assertThat(login("khongco@example.com", "mat-khau-dai").status).isEqualTo(401);
        assertThat(db.sql("select password_hash from users").query(String.class).single()).startsWith("$2").doesNotContain("mat-khau");
    }

    @Test
    void dangKySai() throws Exception {
        assertThat(register("a@example.com", "mat-khau-dai", "sai").status).isEqualTo(403);
        assertThat(register("a@example.com", "ngan", "ma-moi-thu").status).isEqualTo(400);
        assertThat(register("khong-phai-email", "mat-khau-dai", "ma-moi-thu").status).isEqualTo(400);
        assertThat(register("a@example.com", "ậ".repeat(40), "ma-moi-thu").status).isEqualTo(400);
        user("a@example.com");
        assertThat(register("A@example.com", "mat-khau-dai", "ma-moi-thu").status).isEqualTo(409);
    }

    @Test
    void thuMatKhauQuaNhieuThiBiKhoa() throws Exception {
        user("khoa@example.com");
        for (int i = 0; i < 10; i++) assertThat(login("khoa@example.com", "sai").status).isEqualTo(401);
        assertThat(login("khoa@example.com", "mat-khau-dai").status).isEqualTo(429);
    }

    @Test
    void khongCoTokenThiKhongVao() throws Exception {
        String t = user("a@example.com");
        assertThat(call("GET", "/api/docs", null, null).status).isEqualTo(401);
        assertThat(call("GET", "/api/docs", t.substring(0, t.length() - 6) + "AAAAAA", null).status).isEqualTo(401);
        assertThat(call("GET", "/api/health", null, null).status).isEqualTo(200);
    }

    @Test
    void luuLayXoaVaChiLayPhanMoi() throws Exception {
        String t = user("a@example.com");
        assertThat(put(t, "cfg", "{\"wake\":360}", 0).body.get("version").asLong()).isEqualTo(1);
        assertThat(put(t, "t_a", "{\"n\":\"Đồ án\",\"days\":[0,1]}", 0).body.get("version").asLong()).isEqualTo(2);
        var all = call("GET", "/api/docs", t, null).body;
        assertThat(all.get("rev").asLong()).isEqualTo(2);
        assertThat(all.get("docs").get(1).get("data").get("n").asString()).isEqualTo("Đồ án");

        assertThat(call("DELETE", "/api/docs/t_a?baseVersion=2", t, null).body.get("version").asLong()).isEqualTo(3);
        var news = call("GET", "/api/docs?since=2", t, null).body;
        assertThat(news.get("docs").size()).isEqualTo(1);
        assertThat(news.get("docs").get(0).get("data").isNull()).isTrue();
        assertThat(call("GET", "/api/docs?since=3", t, null).body.toString()).isEqualTo("{\"rev\":3,\"docs\":[]}");
    }

    @Test
    void haiMayCungSuaThiBaoLech() throws Exception {
        String t = user("a@example.com");
        put(t, "cfg", "{\"wake\":360}", 0);
        assertThat(put(t, "cfg", "{\"wake\":400}", 1).status).isEqualTo(200);
        var r = put(t, "cfg", "{\"wake\":420}", 1);
        assertThat(r.status).isEqualTo(409);
        assertThat(r.body.get("current").get("data").get("wake").asInt()).isEqualTo(400);
        assertThat(r.body.get("current").get("version").asLong()).isEqualTo(2);
        assertThat(call("DELETE", "/api/docs/cfg?baseVersion=1", t, null).status).isEqualTo(409);
        // Gửi lại đúng bản đã lưu thì không tính là lệch
        var again = put(t, "cfg", "{ \"wake\": 400 }", 1);
        assertThat(again.status).isEqualTo(200);
        assertThat(again.body.get("version").asLong()).isEqualTo(2);
    }

    @Test
    void ghiCungLucThiChiMotBanThang() throws Exception {
        String t = user("a@example.com");
        try (var pool = Executors.newFixedThreadPool(8)) {
            var jobs = new ArrayList<Callable<Integer>>();
            for (int i = 0; i < 8; i++) { int n = i; jobs.add(() -> put(t, "cfg", "{\"n\":" + n + "}", 0).status); }
            var codes = new ArrayList<Integer>();
            for (var f : pool.invokeAll(jobs)) codes.add(f.get());
            assertThat(codes).filteredOn(c -> c == 200).hasSize(1);
            assertThat(codes).filteredOn(c -> c == 409).hasSize(7);
        }
    }

    @Test
    void nguoiNayKhongThayDuLieuNguoiKia() throws Exception {
        String a = user("a@example.com"), b = user("b@example.com");
        put(a, "cfg", "{\"cua\":\"a\"}", 0);
        assertThat(call("GET", "/api/docs", b, null).body.get("docs").size()).isZero();
        assertThat(put(b, "cfg", "{\"cua\":\"b\"}", 0).status).isEqualTo(200);
        assertThat(call("DELETE", "/api/docs/cfg?baseVersion=1", b, null).status).isEqualTo(200);
        assertThat(call("GET", "/api/docs", a, null).body.get("docs").get(0).get("data").get("cua").asString()).isEqualTo("a");
    }

    @Test
    void tuChoiDuLieuSai() throws Exception {
        String t = user("a@example.com");
        assertThat(put(t, "la_1", "{}", 0).status).isEqualTo(400);
        assertThat(put(t, "cfg", "[1]", 0).status).isEqualTo(400);
        assertThat(put(t, "cfg", "null", 0).status).isEqualTo(400);
        assertThat(put(t, "cfg", "{\"n\":\"\\u0000\"}", 0).status).isEqualTo(400);
        assertThat(call("PUT", "/api/docs/cfg", t, "{hỏng").status).isEqualTo(400);
        assertThat(send("PUT", "/api/docs/cfg", t, "{\"data\":{\"n\":\"" + "x".repeat(300_000) + "\"},\"baseVersion\":0}").statusCode()).isEqualTo(413);
        assertThat(call("GET", "/api/docs", t, null).body.get("docs").size()).isZero();
    }

    @Test
    void taiKhoanDaXoaThiPhaiDangNhapLai() throws Exception {
        String t = user("a@example.com");
        db.sql("delete from users").update();
        assertThat(put(t, "cfg", "{}", 0).status).isEqualTo(401);
    }

    @Test
    void chiNhanYeuCauTuDiaChiFrontend() throws Exception {
        for (var x : new String[][] {{"http://web.test", "200"}, {"http://la.test", "403"}}) {
            var r = sendPreflight(x[0]);
            assertThat(r.statusCode()).isEqualTo(Integer.parseInt(x[1]));
        }
    }

    HttpResponse<String> sendPreflight(String origin) throws Exception {
        return send("OPTIONS", "/api/docs/cfg", null, null, "Origin", origin, "Access-Control-Request-Method", "PUT", "Access-Control-Request-Headers", "authorization,content-type");
    }
}
