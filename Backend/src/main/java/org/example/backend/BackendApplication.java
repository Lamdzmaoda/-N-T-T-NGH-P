package org.example.backend;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;

import java.net.InetSocketAddress;
import java.net.Socket;

@SpringBootApplication
@EnableAsync
@EnableScheduling
public class BackendApplication {
    public static void main(String[] args) {
        freePortOnWindowsDev(8083);
        SpringApplication.run(BackendApplication.class, args);
    }

    /** Tự giải phóng cổng 8083 trên Windows nếu còn tiến trình cũ đang chạy khi bấm Run lại. */
    private static void freePortOnWindowsDev(int port) {
        String os = System.getProperty("os.name", "").toLowerCase();
        if (!os.contains("win")) return;

        try (Socket probe = new Socket()) {
            probe.connect(new InetSocketAddress("127.0.0.1", port), 300);
        } catch (Exception ignored) {
            return; // Cổng đang trống, không cần làm gì
        }

        try {
            long selfPid = ProcessHandle.current().pid();
            String cmd = String.format(
                    "Get-NetTCPConnection -LocalPort %d -State Listen -ErrorAction SilentlyContinue | " +
                            "Where-Object { $_.OwningProcess -ne %d } | " +
                            "ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }",
                    port, selfPid);
            new ProcessBuilder("powershell", "-NoProfile", "-Command", cmd)
                    .redirectErrorStream(true)
                    .start()
                    .waitFor();
            Thread.sleep(600);
        } catch (Exception ignored) {
            // Bỏ qua nếu không thể dừng tiến trình cũ
        }
    }

}
