package lichngay;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
class ApiErrors {
    record Body(String error, String message) {}

    @ExceptionHandler
    ResponseEntity<Body> known(ApiException e) {
        return ResponseEntity.status(e.status).body(new Body(e.code, e.getMessage()));
    }

    @ExceptionHandler
    ResponseEntity<Body> invalid(MethodArgumentNotValidException e) {
        var first = e.getBindingResult().getAllErrors().getFirst();
        return ResponseEntity.badRequest().body(new Body("invalid", first.getDefaultMessage()));
    }

    @ExceptionHandler({HttpMessageNotReadableException.class, DataIntegrityViolationException.class})
    ResponseEntity<Body> unreadable(Exception e) {
        return ResponseEntity.badRequest().body(new Body("invalid", "Dữ liệu gửi lên không đúng."));
    }
}
