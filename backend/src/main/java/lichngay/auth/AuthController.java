package lichngay.auth;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
class AuthController {
    record Register(
        @NotBlank(message = "Chưa nhập email.") @Email(message = "Email chưa đúng.") @Size(max = 254, message = "Email quá dài.") String email,
        @NotNull(message = "Chưa nhập mật khẩu.") @Size(min = 10, message = "Mật khẩu cần ít nhất 10 ký tự.") String password,
        @NotBlank(message = "Chưa nhập mã mời.") String inviteCode) {}

    record Login(@NotBlank(message = "Chưa nhập email.") String email, @NotBlank(message = "Chưa nhập mật khẩu.") String password) {}

    private final AuthService auth;

    AuthController(AuthService auth) {
        this.auth = auth;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    AuthService.Session register(@Valid @RequestBody Register r) {
        return auth.register(r.email(), r.password(), r.inviteCode());
    }

    @PostMapping("/login")
    AuthService.Session login(@Valid @RequestBody Login r) {
        return auth.login(r.email(), r.password());
    }
}
