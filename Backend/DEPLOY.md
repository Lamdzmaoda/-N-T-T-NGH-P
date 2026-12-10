# Deploy PFT Backend lên VPS + gửi OTP qua Gmail

Tài liệu này hướng dẫn chạy backend thật trên VPS, gửi mã OTP về email khi đăng ký.

## 1. Tạo Gmail App Password

1. Bật **2-Step Verification**: https://myaccount.google.com/security
2. Vào https://myaccount.google.com/apppasswords
3. Tạo mật khẩu ứng dụng (ví dụ tên `PFT Backend`), copy **16 ký tự** và bỏ khoảng trắng.
4. Dùng App Password này, **không** dùng mật khẩu đăng nhập Gmail.

## 2. Build jar

```powershell
cd Backend
.\mvnw.cmd -DskipTests package
```

File jar nằm trong `Backend/target/` (ví dụ `Backend-0.0.1-SNAPSHOT.jar`).

## 3. Chuẩn bị VPS

Cần: Java 21, MySQL 8.

```bash
sudo apt update
sudo apt install -y openjdk-21-jre-headless mysql-server
```

Tạo database + user:

```sql
CREATE DATABASE personal_finance CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'pft'@'localhost' IDENTIFIED BY 'mat-khau-manh';
GRANT ALL PRIVILEGES ON personal_finance.* TO 'pft'@'localhost';
FLUSH PRIVILEGES;
```

Copy jar:

```bash
sudo mkdir -p /opt/pft
sudo cp Backend-0.0.1-SNAPSHOT.jar /opt/pft/backend.jar
sudo useradd -r -s /usr/sbin/nologin pft || true
sudo chown -R pft:pft /opt/pft
```

## 4. File biến môi trường

```bash
sudo mkdir -p /etc/pft
sudo nano /etc/pft/backend.env
sudo chmod 600 /etc/pft/backend.env
```

```env
# Database
DBMS_CONNECTION=jdbc:mysql://127.0.0.1:3306/personal_finance
DBMS_USERNAME=pft
DBMS_PASSWORD=mat-khau-manh

# Gmail SMTP (App Password)
SPRING_MAIL_HOST=smtp.gmail.com
SPRING_MAIL_PORT=587
SPRING_MAIL_USERNAME=your-email@gmail.com
SPRING_MAIL_PASSWORD=abcdefghijklmnop

# Production
SPRING_PROFILES_ACTIVE=prod
SPRING_DOCKER_COMPOSE_ENABLED=false
SERVER_PORT=8083
JWT_SIGNER_KEY=thay-bang-chuoi-ngau-nhien-dai

# Nếu có web domain thì khai báo CORS
CORS_ALLOWED_ORIGINS=https://api.ten-mien-cua-ban.com

# Các API khác
GEMINI_API_KEY=...
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
```

> Không commit file này. Quyền `600`, chỉ root/pft đọc được.

## 5. systemd service

```bash
sudo nano /etc/systemd/system/pft-backend.service
```

```ini
[Unit]
Description=PFT Backend
After=network.target mysql.service

[Service]
User=pft
EnvironmentFile=/etc/pft/backend.env
ExecStart=/usr/bin/java -Xms256m -Xmx512m -jar /opt/pft/backend.jar
Restart=always
RestartSec=5
SuccessExitStatus=143

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now pft-backend
sudo journalctl -u pft-backend -f
```

Khi khởi động, log sẽ báo:

- `✅ SMTP đã cấu hình cho tài khoản: ...` → OK.
- `⚠️ SMTP CHƯA ĐƯỢC CẤU HÌNH THẬT!` → kiểm tra lại env.

## 6. Reverse proxy + HTTPS (Caddy)

```bash
sudo apt install -y caddy
sudo nano /etc/caddy/Caddyfile
```

```caddyfile
api.ten-mien-cua-ban.com {
    reverse_proxy 127.0.0.1:8083
}
```

```bash
sudo systemctl reload caddy
```

Mở firewall chỉ 80/443:

```bash
sudo ufw allow 80
sudo ufw allow 443
sudo ufw enable
```

Không mở 8083 và 3306 ra Internet.

## 7. Cấu hình app mobile

Tạo `Mobile/.env`:

```env
EXPO_PUBLIC_API_URL=https://api.ten-mien-cua-ban.com/api
```

Chạy dev:

```bash
npx expo start --clear
```

Build bằng EAS: khai báo biến trong `eas.json`:

```json
{
  "build": {
    "preview": {
      "env": {
        "EXPO_PUBLIC_API_URL": "https://api.ten-mien-cua-ban.com/api"
      }
    }
  }
}
```

```bash
npx eas-cli@latest build --platform android --profile preview
```

## 8. Kiểm tra luồng OTP

1. Mở app, đăng ký tài khoản mới.
2. Xem log backend: `✅ Đã gửi email OTP thành công tới: ...`
3. Kiểm tra hộp thư (cả Spam). Mã có hiệu lực **10 phút**.
4. Nhập mã ở màn **Xác thực OTP** → vào app.
5. Nếu quên, đăng nhập lại bằng tài khoản chưa xác thực: app tự mở màn OTP.

## 9. Lỗi thường gặp

| Log / hiện tượng | Nguyên nhân | Cách xử lý |
|---|---|---|
| `MailAuthenticationException` / `Username and Password not accepted` | Sai App Password, chưa bật 2FA, hoặc dùng mật khẩu Gmail thường | Tạo lại App Password 16 ký tự |
| `Could not connect to SMTP host` | VPS chặn port 587 | Nhờ nhà cung cấp mở 587, hoặc đổi sang 465 + SSL |
| Gửi OK nhưng không thấy mail | Vào Spam / Gmail lọc | Kiểm tra Spam, thêm domain gửi |
| App báo `Network Error` | `EXPO_PUBLIC_API_URL` sai hoặc HTTPS lỗi | Kiểm tra domain, chứng chỉ, gọi thử `curl https://.../api/api-docs` |
| `⚠️ SMTP CHƯA ĐƯỢC CẤU HÌNH THẬT!` | Chưa set env hoặc chưa restart | Sửa `/etc/pft/backend.env`, `systemctl restart pft-backend` |

## 10. Lưu ý production

- Gmail cá nhân phù hợp demo/ít người dùng (~500 mail/ngày, dễ vào Spam).
- Khi có nhiều người dùng, chuyển sang **Brevo/Resend + domain riêng**. Chỉ cần đổi 4 biến `SPRING_MAIL_*`, không sửa code Java.
- Nên sao lưu MySQL định kỳ và không dùng `ddl-auto: update` lâu dài; chuyển sang Flyway/Liquibase khi ổn định.
