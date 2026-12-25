# 01. Công nghệ và phiên bản

## Bộ công nghệ

| Thành phần | Công nghệ | Ghi chú |
|---|---|---|
| Backend | ASP.NET Core Web API (C#) | **Khuyến nghị .NET 10 (LTS)**. .NET 9 đã hết hỗ trợ ngày 10/11/2026 |
| ORM | Entity Framework Core (cùng major với .NET) | Code-first hoặc Database-first, thống nhất 1 cách |
| Database | Microsoft SQL Server | DB: `ClinicBookingDb` |
| Xác thực | JWT Bearer | Mật khẩu băm bằng BCrypt |
| QR | QRCoder | Sinh ảnh QR phía server |
| Email | MailKit (SMTP) | **Không dùng Nodemailer** (thư viện Node.js) |
| Tài liệu API | Scalar / OpenAPI | `/scalar/v1` |
| Frontend | React + Vite + TailwindCSS | SPA |
| Gọi API | Axios | Cấu hình tập trung ở `src/services/` |
| Test | xUnit (backend), Postman/Scalar (thủ công) | |

## Quy tắc chung
1. **Ghi phiên bản chính xác** vào báo cáo (ví dụ `.NET 10.0.x`, `EF Core 10.0.x`, `React 18.x`).
2. Mọi gói NuGet/npm mới phải ghi vào bảng ở cuối file này trước khi dùng.
3. Không dùng gói đã bị đánh dấu deprecated hoặc không còn bảo trì.
4. Không commit khóa bí mật (SMTP, JWT secret, chuỗi kết nối). Dùng **User Secrets** (backend) và `.env` (frontend, đã nằm trong `.gitignore`).

## Danh sách gói đã dùng

| Gói | Phiên bản | Mục đích | Ngày thêm |
|---|---|---|---|
| `Microsoft.EntityFrameworkCore.SqlServer` | 9.0.3 | ORM kết nối SQL Server (.NET 9.0.201 SDK) | 2026-11-12 |
| `Microsoft.AspNetCore.Authentication.JwtBearer` | 9.0.3 | Xác thực JWT Bearer | 2026-11-12 |
| `Microsoft.AspNetCore.OpenApi` | 9.0.3 | Sinh tài liệu OpenAPI | 2026-11-12 |
| `Scalar.AspNetCore` | 2.20.0 | Giao diện tài liệu API `/scalar/v1` | 2026-11-12 |
| `BCrypt.Net-Next` | 4.2.0 | Băm và kiểm tra mật khẩu | 2026-11-12 |
| `QRCoder` | 1.8.1 | Sinh ảnh QR PNG phía server | 2026-11-12 |
| `MailKit` | 4.11.0 | Gửi email SMTP qua tác vụ nền | 2026-11-12 |
| `QuestPDF` | 2026.9.2 | Sinh file PDF bệnh án (UC-08) và hóa đơn (UC-10) phía server | 2026-12-10 |
| `ClosedXML` | 0.105.1 | Xuất báo cáo thống kê Excel (.xlsx) theo khoảng ngày (UC-15b) | 2026-12-10 |
| `Moq` / `Microsoft.EntityFrameworkCore.Sqlite` | 4.20.x / 9.0.3 | Unit test & Integration test (xUnit) | 2026-11-12 |
| `react` / `react-dom` | 18.3.1 | Thư viện giao diện SPA | 2026-11-12 |
| `react-router-dom` | 7.4.0 | Định tuyến & bảo vệ route theo vai trò | 2026-11-12 |
| `axios` | 1.8.4 | Gọi API tập trung | 2026-11-12 |
| `tailwindcss` / `@tailwindcss/vite` | 4.1.3 | Giao diện responsive mobile-first | 2026-11-12 |
| `lucide-react` | 0.487.0 | Bộ biểu tượng giao diện | 2026-11-12 |
| `html5-qrcode` | 2.3.8 | Quét mã QR bằng camera trình duyệt | 2026-11-12 |
