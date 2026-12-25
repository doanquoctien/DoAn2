# Hướng dẫn Deploy ClinicBooking lên Cloud 24/7

Dự án hỗ trợ **song song cả PostgreSQL (Cloud miễn phí)** và **SQL Server (Local / Windows Cloud)** mà vẫn giữ nguyên luồng chạy local (`localhost:5173`, `localhost:5008`, và Wi-Fi LAN).

---

## Cách 1 (Khuyên dùng — Miễn phí 100%, không cần thẻ): Render.com + Neon.tech PostgreSQL

Không bị lỗi tenant Azure, không cần thẻ Visa, không chặn tài khoản Việt Nam. **1 link duy nhất** phục vụ cả Frontend + Backend API + SignalR WebSockets + PDF tiếng Việt.

### Bước 1: Đưa mã nguồn lên GitHub
Repo `origin` của bạn đang trỏ tới `https://github.com/doanquoctien/DoAn2.git`. Hãy commit & push các thay đổi mới nhất lên GitHub:
```powershell
git add .
git commit -m "Support PostgreSQL (Neon) and Docker deploy (Render)"
git push origin main
```
*(Đảm bảo `.env`, `appsettings.Development.json` và `publish/` đã nằm trong `.gitignore` — không đẩy secret lên GitHub.)*

### Bước 2: Tạo PostgreSQL miễn phí trên Neon.tech (~1 phút)
1. Truy cập https://neon.tech/ → đăng nhập bằng **GitHub** hoặc **Google**.
2. Bấm **Create project**:
   - **Project name:** `clinicbooking`
   - **Region:** `AWS Asia Pacific 1 (Singapore)` *(gần Việt Nam nhất)*
3. Sau khi tạo xong, bấm nút **Connect** → copy chuỗi kết nối dạng:
   ```text
   postgresql://neondb_owner:...@ep-....ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require
   ```
   *(Backend tự nhận diện `postgresql://...` và tự chuẩn hóa SSL cho Npgsql.)*

### Bước 3: Deploy Web lên Render.com (~3–5 phút)
1. Truy cập https://render.com/ → đăng nhập bằng **GitHub**.
2. Bấm **New + → Web Service** → chọn repo `DoAn2`.
3. Cấu hình dịch vụ *(hoặc dùng **New + → Blueprint** để đọc tự động file `render.yaml`)*:
   - **Name:** `clinicbooking`
   - **Language / Runtime:** `Docker`
   - **Region:** `Singapore (Southeast Asia)`
   - **Instance Type:** `Free`
   - **Health Check Path:** `/health`
4. Trong mục **Environment Variables**, thêm các biến sau:

| Key | Value |
|---|---|
| `ASPNETCORE_ENVIRONMENT` | `Production` |
| `Database__Provider` | `PostgreSql` |
| `Database__AutoCreateSchema` | `true` |
| `Database__AutoSeed` | `true` |
| `DATABASE_URL` | *(Dán chuỗi `postgresql://...` từ Neon.tech)* |
| `Jwt__Key` | *(Tự đặt chuỗi bí mật ngẫu nhiên **tối thiểu 32 ký tự**, hoặc dùng Blueprint để Render tự sinh)* |
| `Gemini__ApiKey` | *(Dán Gemini API Key mới nếu muốn bật chatbot AI)* |

5. Bấm **Deploy Web Service**. Chờ ~3–5 phút build Docker lần đầu.

### Bước 4: Kiểm tra sau khi deploy
1. Mở `https://<ten-app>.onrender.com/health` → xác nhận trả về `{"status":"ok",...}`.
2. Mở `https://<ten-app>.onrender.com/` → ở lần khởi động đầu tiên trên DB trống, hệ thống **tự tạo đủ 18 bảng** và **nạp sẵn dữ liệu mẫu** (`admin@clinic.local`, `letan1@clinic.local`, bác sĩ, bệnh nhân — mật khẩu mẫu `Password@123`).

> [!TIP]
> **Lưu ý gói Render Free:** Web tự "ngủ" sau 15 phút không có người truy cập; lần mở lại đầu tiên sẽ chờ ~30–50 giây để thức dậy. Khi chuẩn bị thuyết trình/bảo vệ đồ án, bạn có thể mở sẵn link trước 1 phút hoặc dùng **UptimeRobot** ping `/health` mỗi 10 phút.

---

## Cách 2 (Dự phòng — SQL Server): MonsterASP.NET / Azure App Service / Somee

### Đóng gói bằng 1 lệnh PowerShell
Tại thư mục gốc `E:\DoAn_2`:
```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\dong_goi_deploy.ps1
```
Script sẽ:
1. Publish Backend `.NET 9` bản `Release` vào `E:\DoAn_2\publish\clinicbooking`.
2. Tự động loại bỏ `appsettings.Development.json` để không mang cấu hình/secret local lên Cloud.
3. Build Frontend với `VITE_API_URL=/api` và gộp toàn bộ vào `publish\clinicbooking\wwwroot`.

### Biến môi trường cần đặt trên SQL Server Cloud host
| Biến môi trường | Ví dụ / Ghi chú |
|---|---|
| `ASPNETCORE_ENVIRONMENT` | `Production` |
| `ConnectionStrings__DefaultConnection` | `Server=...;Database=...;User Id=...;Password=...;TrustServerCertificate=True;` |
| `Jwt__Key` | Chuỗi bí mật ngẫu nhiên **tối thiểu 32 ký tự** |
| `Gemini__ApiKey` | API key Gemini mới (nếu muốn bật chatbot AI) |
| `Database__AutoCreateSchema` | `true` |
| `Database__AutoSeed` | `true` |

Tùy chọn:
| Biến môi trường | Ghi chú |
|---|---|
| `Security__UseHttpsRedirection` | Mặc định `false` (vì reverse proxy Cloud đã xử lý HTTPS) |
| `Smtp__Host`, `Smtp__Port`, `Smtp__Username`, `Smtp__Password`, `Smtp__FromEmail` | Gửi email nhắc lịch và xác nhận |

---

## Cách 3 (Tách riêng Frontend lên Vercel / Netlify / Cloudflare Pages)
1. Deploy Backend theo Cách 1 hoặc Cách 2 (thêm `-KhongGopFrontend` nếu dùng script PowerShell), đặt thêm:
   - `Cors__AllowedOriginsCsv=https://<ten-mien-frontend-cua-ban>`
2. Deploy Frontend:
   - Root directory: `frontend`, Build command: `npm run build`, Output directory: `dist`
   - Biến môi trường: `VITE_API_URL=https://<ten-mien-backend-cua-ban>/api`
   - SPA fallback đã có sẵn trong `frontend/vercel.json` và `frontend/public/_redirects`.

---

## Checklist bảo mật trước khi đẩy lên GitHub công khai / nộp đồ án
- [ ] **Đổi (rotate) Gemini API Key cũ** ngay trên Google AI Studio nếu chưa thu hồi.
- [ ] Không bao giờ commit `frontend/.env`, `backend/ClinicBooking.Api/.env`, `backend/ClinicBooking.Api/appsettings.Development.json`, hoặc thư mục `publish/`.
- [ ] Trên môi trường triển khai thật, đổi mật khẩu các tài khoản mẫu (`Password@123`) sau khi kiểm tra xong.
- [ ] Dùng `Jwt__Key` riêng biệt, ngẫu nhiên, tối thiểu 32 ký tự.
