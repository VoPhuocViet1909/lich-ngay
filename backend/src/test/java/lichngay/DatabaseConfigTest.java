package lichngay;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class DatabaseConfigTest {
    @Test
    void doiChuoiCuaNeon() {
        for (var s : new String[] {
            "postgresql://viet:a%40b+c@ep-x-1-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require",
            "psql 'postgresql://viet:a%40b+c@ep-x-1.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require'"}) {
            var d = DatabaseConfig.parse(s);
            assertThat(d.url()).isEqualTo("jdbc:postgresql://ep-x-1.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channelBinding=require");
            assertThat(d.user()).isEqualTo("viet");
            assertThat(d.password()).isEqualTo("a@b+c");
        }
        assertThat(DatabaseConfig.parse("postgres://a:b@localhost:5432/x").url()).isEqualTo("jdbc:postgresql://localhost:5432/x");
    }

    @Test
    void baoLoiMaKhongLoMatKhau() {
        for (var s : new String[] {"", "postgresql://may-chu/db", "postgresql://a:bi-mat@may chu/db", "postgresql://a:bi-mat%zz@h/db", "postgresql://a:bi-mat@h"})
            assertThatThrownBy(() -> DatabaseConfig.parse(s)).isInstanceOf(IllegalStateException.class).message().doesNotContain("bi-mat").contains("DATABASE_URL");
    }
}
