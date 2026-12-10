package Ecommerce;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

import static org.junit.jupiter.api.Assertions.assertNotNull;

@SpringBootTest(classes = EcommerceApplication.class)
class EcommerceApplicationTests {

    @Test
    void contextLoads() {
    }

    @Test
    void analyzerPageIsPackaged() {
        assertNotNull(getClass().getResource("/static/index.html"));
        assertNotNull(getClass().getResource("/static/app.js"));
        assertNotNull(getClass().getResource("/static/styles.css"));
    }
}
