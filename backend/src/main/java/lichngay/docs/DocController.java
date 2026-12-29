package lichngay.docs;

import com.fasterxml.jackson.annotation.JsonRawValue;
import java.util.List;
import java.util.regex.Pattern;
import lichngay.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.JsonNode;

@RestController
@RequestMapping("/api/docs")
class DocController {
    // Giống quy tắc trong frontend/src/backup.js
    private static final Pattern KEY = Pattern.compile("cfg|[tad]_[A-Za-z0-9_-]{1,80}");

    record DocView(String key, @JsonRawValue String data, long version) {}
    /** rev: gửi lại số này ở tham số since để lần sau chỉ lấy phần mới. */
    record Changes(long rev, List<DocView> docs) {}
    record Write(JsonNode data, long baseVersion) {}
    record Saved(long version) {}
    record Conflict(String error, String message, DocView current) {}

    private final DocStore store;

    DocController(DocStore store) {
        this.store = store;
    }

    @GetMapping
    Changes changes(@AuthenticationPrincipal Jwt me, @RequestParam(defaultValue = "0") long since) {
        var docs = store.changedSince(id(me), since).stream().map(DocController::view).toList();
        return new Changes(docs.isEmpty() ? since : docs.getLast().version(), docs);
    }

    @PutMapping("/{key}")
    ResponseEntity<?> put(@AuthenticationPrincipal Jwt me, @PathVariable String key, @RequestBody Write w) {
        if (w.data() == null || !w.data().isObject()) throw new ApiException(HttpStatus.BAD_REQUEST, "invalid", "Dữ liệu gửi lên không đúng.");
        return write(me, key, w.data().toString(), w.baseVersion());
    }

    @DeleteMapping("/{key}")
    ResponseEntity<?> delete(@AuthenticationPrincipal Jwt me, @PathVariable String key, @RequestParam long baseVersion) {
        return write(me, key, null, baseVersion);
    }

    private ResponseEntity<?> write(Jwt me, String key, String data, long base) {
        if (!KEY.matcher(key).matches()) throw new ApiException(HttpStatus.BAD_REQUEST, "invalid", "Tên mục không đúng.");
        var r = store.write(id(me), key, data, base);
        if (r.ok()) return ResponseEntity.ok(new Saved(r.current().version()));
        return ResponseEntity.status(HttpStatus.CONFLICT)
            .body(new Conflict("conflict", "Mục này đã được sửa ở máy khác.", r.current() == null ? null : view(r.current())));
    }

    private static DocView view(DocStore.Doc d) {
        return new DocView(d.key(), d.data(), d.version());
    }

    private static long id(Jwt me) {
        return Long.parseLong(me.getSubject());
    }
}
