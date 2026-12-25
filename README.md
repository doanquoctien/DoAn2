# ĐỒ ÁN 2 – Website Quản lý & Đặt lịch Khám bệnh Trực tuyến

Online Clinic & Doctor Appointment Management System  
Môn: Đồ án 2 – Chuyên ngành CNTT – Lớp DH23TIN – Trường ĐH Nam Cần Thơ

| Mục | Giá trị |
|---|---|
| Sinh viên | Đoàn Quốc Tiến – Lớp DH23TIN |
| Backend | ASP.NET Core Web API (.NET 9.0) + EF Core 9.0 + SignalR (xem `docs/quy_dinh/01_cong_nghe_va_phien_ban.md`) |
| Database | SQL Server (`ClinicBookingDb` - local) **hoặc** PostgreSQL (`Neon.tech` - Cloud miễn phí, tự nhận diện qua `DATABASE_URL`) |
| Frontend | React 18.3 + Vite 6 + TailwindCSS 4 (hỗ trợ đầy đủ thiết bị di động) |
| Deploy Cloud | Docker (`Dockerfile` + `render.yaml`) cho **Render.com + Neon.tech**, hoặc `scripts/dong_goi_deploy.ps1` cho host Windows/SQL Server |

## Cấu trúc thư mục

```
DoAn_2/
├── README.md
├── Dockerfile             # Build multi-stage (Frontend + Backend .NET 9 + font tiếng Việt)
├── render.yaml            # Blueprint triển khai miễn phí trên Render.com
├── .gitignore / .dockerignore
├── docs/                  # Tài liệu: quy định, phân tích thiết kế, báo cáo, test case, hướng dẫn deploy
│   ├── HUONG_DAN_DEPLOY_CLOUD.md
│   ├── bao_cao/
│   │   ├── MUC_LUC_TAI_LIEU_BAO_CAO.md   # ★ Mục lục tổng hợp viết báo cáo & làm slide
│   │   └── ban_ve_uml_a3.html
│   └── quy_dinh/          # ★ ĐỌC TRƯỚC KHI CODE
├── database/              # Script SQL (InitDatabase, V002, V003) & dữ liệu mẫu
├── backend/               # ASP.NET Core Web API + project test (29/29 passed)
├── frontend/              # React SPA (Mẫu 3 Soft Family Care, responsive mobile)
├── scripts/               # Script đóng gói deploy PowerShell
└── deliverables/          # Sản phẩm đóng gói nộp (báo cáo, slide, mã nguồn sạch)
```

- **Tổng hợp tài liệu viết báo cáo & 14 sơ đồ:** [docs/bao_cao/MUC_LUC_TAI_LIEU_BAO_CAO.md](docs/bao_cao/MUC_LUC_TAI_LIEU_BAO_CAO.md)
- **Hướng dẫn đưa web lên Cloud 24/7 (Render + Neon / MonsterASP / Vercel):** [docs/HUONG_DAN_DEPLOY_CLOUD.md](docs/HUONG_DAN_DEPLOY_CLOUD.md)

## Bộ quy định (bắt buộc tuân thủ)

| File | Nội dung |
|---|---|
| `01_cong_nghe_va_phien_ban.md` | Phiên bản công nghệ, thư viện được dùng |
| `02_cau_truc_thu_muc.md` | Vai trò từng thư mục, nơi đặt file |
| `03_quy_uoc_dat_ten.md` | ★ Đặt tên hàm/biến: tiếng Việt không dấu `abcd_abcd` |
| `04_quy_uoc_code_backend.md` | Phân tầng, DTO, xử lý lỗi, async |
| `05_quy_uoc_code_frontend.md` | Component, gọi API, state |
| `06_quy_uoc_database.md` | Tên bảng/cột, ràng buộc, chống đặt trùng |
| `07_quy_uoc_api.md` | Route, mã trạng thái, định dạng JSON |
| `08_git_va_commit.md` | Nhánh, commit message |
| `09_kiem_thu.md` | Test case, đặt tên test |
| `10_bao_mat.md` | JWT, mật khẩu, QR, dữ liệu y tế |
| `11_tu_dien_thuat_ngu.md` | Bảng dịch thuật ngữ Anh–Việt để đặt tên thống nhất |
| `12_checklist_truoc_khi_commit.md` | Danh sách tự kiểm tra |

> Khi hai tài liệu mâu thuẫn: **file trong `docs/quy_dinh/` được ưu tiên**.

## Hướng dẫn cài đặt và chạy local

### 1. Cơ sở dữ liệu (SQL Server hoặc PostgreSQL)
- **Local SQL Server:** Khởi tạo tự động bởi `DatabaseSchemaUpdater` & `DatabaseSeeder` ngay khi API chạy lần đầu, hoặc chạy thủ công `database/scripts/InitDatabase.sql` + `database/seed_data/SeedData.sql` (nếu dùng `sqlcmd`, thêm cờ `-f 65001`).
- **Cloud PostgreSQL (Neon.tech):** Chỉ cần đặt biến môi trường `DATABASE_URL=postgresql://...` — hệ thống tự nhận diện, tự tạo 18 bảng và nạp dữ liệu mẫu lần đầu.

> Thư viện xuất tệp phía server: **QuestPDF** (Bệnh án PDF & Hóa đơn PDF) và **ClosedXML** (Báo cáo thống kê Excel `.xlsx`).

### 2. Backend (`backend/ClinicBooking.Api`)
1. Cấu hình `ConnectionStrings:DefaultConnection`, `Jwt:Key` (tối thiểu 32 ký tự), và `Gemini:ApiKey` (tùy chọn) trong `appsettings.Development.json` (file đã nằm trong `.gitignore`).
2. Chạy API:
   ```powershell
   cd backend/ClinicBooking.Api
   dotnet run --launch-profile http
   ```
   API chạy tại `http://localhost:5008`, healthcheck tại `http://localhost:5008/health`, tài liệu Scalar tại `http://localhost:5008/scalar/v1`.
3. Chạy kiểm thử tự động (**29/29 passed**):
   ```powershell
   cd backend
   dotnet test ClinicBooking.sln --nologo
   ```

### 3. Frontend (`frontend`)
1. Tạo file `.env` từ `.env.example` (`VITE_API_URL=http://localhost:5008/api`).
2. Cài đặt và khởi chạy (hỗ trợ cả truy cập điện thoại qua Wi-Fi LAN):
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
   Truy cập ứng dụng tại `http://localhost:5173`.

### Tài khoản mẫu & Phân hệ (mật khẩu chung: `Password@123`)
- **Quản trị viên (`/quan-tri`):** `admin@clinic.local`
- **Lễ tân (`/le-tan`):** `letan1@clinic.local` (Tiếp đón QR, Walk-in & Thu phí hóa đơn)
- **Bác sĩ (`/bac-si`):** `bs.tam@clinic.local`, `bs.nam@clinic.local`, `bs.ha@clinic.local`, `bs.lan@clinic.local`, `bs.huy@clinic.local`
- **Bệnh nhân (`/benh-nhan/lich-su`):** `benhnhan1@example.com`, `benhnhan2@example.com`
