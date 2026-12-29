package lichngay;

import org.springframework.http.HttpStatus;

/** Lỗi báo cho người dùng. code dành cho frontend, message để hiện lên màn hình. */
public class ApiException extends RuntimeException {
    final HttpStatus status;
    final String code;

    public ApiException(HttpStatus status, String code, String message) {
        super(message);
        this.status = status;
        this.code = code;
    }
}
