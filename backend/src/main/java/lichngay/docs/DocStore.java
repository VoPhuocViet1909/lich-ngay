package lichngay.docs;

import java.util.List;
import java.util.Optional;
import lichngay.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

/** Mỗi mục là một dòng: cfg, t_…, a_…, d_…. data là JSON dạng chữ, null khi đã xóa. */
@Repository
class DocStore {
    record Doc(String key, String data, long version) {}
    /** ok = false: mục đã bị máy khác sửa, current là bản đang có trên máy chủ (null nếu chưa có). */
    record Result(boolean ok, Doc current) {}

    private final JdbcClient db;

    DocStore(JdbcClient db) {
        this.db = db;
    }

    List<Doc> changedSince(long userId, long version) {
        return db.sql("select key, data::text as data, version from docs where user_id = ? and version > ? order by version")
            .params(userId, version).query(Doc.class).list();
    }

    /** data = null nghĩa là xóa. base là phiên bản mà máy gửi đã thấy, 0 nếu chưa từng thấy mục này. */
    @Transactional
    Result write(long userId, String key, String data, long base) {
        // Khóa dòng người dùng: các lần ghi của một người đi lần lượt, nên phiên bản luôn tăng theo đúng thứ tự
        long rev = db.sql("select rev from users where id = ? for update").param(userId).query(Long.class).optional()
            .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "no_user", "Tài khoản không còn. Đăng nhập lại."));
        Optional<Doc> old = db.sql("select key, data::text as data, version from docs where user_id = ? and key = ?")
            .params(userId, key).query(Doc.class).optional();

        if (old.map(Doc::version).orElse(0L) != base) {
            // Gửi lại đúng nội dung đã lưu (ví dụ mạng rớt trước khi nhận trả lời) thì không tính là lệch
            boolean same = old.isPresent() && db.sql("select data is not distinct from ?::jsonb from docs where user_id = ? and key = ?")
                .params(data, userId, key).query(Boolean.class).single();
            return new Result(same, old.orElse(null));
        }
        if (data == null && old.isEmpty()) return new Result(true, new Doc(key, null, 0));

        long version = rev + 1;
        db.sql("update users set rev = ? where id = ?").params(version, userId).update();
        db.sql("""
            insert into docs (user_id, key, data, version) values (?, ?, ?::jsonb, ?)
            on conflict (user_id, key) do update set data = excluded.data, version = excluded.version, updated_at = now()""")
            .params(userId, key, data, version).update();
        return new Result(true, new Doc(key, data, version));
    }
}
