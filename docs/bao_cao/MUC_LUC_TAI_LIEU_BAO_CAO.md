# Mục lục Tổng hợp Tài liệu Báo cáo — Đồ án 2: ClinicBooking

**Đề tài:** Website Quản lý & Đặt lịch Khám bệnh Trực tuyến (`Online Clinic & Doctor Appointment Management System`)  
**Môn học:** Đồ án 2 – Chuyên ngành CNTT – Lớp DH23TIN – Trường ĐH Nam Cần Thơ

---

## 1. Công nghệ & Kiến trúc thực tế

| Tầng | Công nghệ |
|---|---|
| **Backend** | ASP.NET Core Web API (.NET 9.0), EF Core 9.0, SignalR, JWT Bearer, BCrypt, QRCoder, MailKit, Scalar/OpenAPI |
| **Xuất báo cáo** | **QuestPDF 2026.9.2** (Bệnh án PDF & Hóa đơn PDF, có cài font tiếng Việt trên Linux Docker) và **ClosedXML 0.105.1** (Excel `.xlsx`) |
| **Frontend** | React 18.3 + Vite 6 + TailwindCSS 4 + React Router 7 + Axios + Lucide Icons + `@microsoft/signalr` + `html5-qrcode` |
| **Cơ sở dữ liệu** | **Song song 2 provider:** Microsoft SQL Server (local / Windows Cloud) & **PostgreSQL** (`Npgsql.EntityFrameworkCore.PostgreSQL 9.0.4` cho Neon.tech) |
| **Triển khai Cloud** | Multi-stage `Dockerfile` + `render.yaml` (Render.com + Neon.tech PostgreSQL) & script PowerShell (`scripts/dong_goi_deploy.ps1`) cho Windows host |
| **Giao diện** | Mẫu 3 (**Soft Family Care**), hỗ trợ đầy đủ **responsive di động** (thanh điều hướng dưới cho mobile, ngăn kéo menu, bảng cuộn ngang, lịch tuần dạng thẻ trên màn hình nhỏ) |

---

## 2. Cơ sở dữ liệu (18 bảng quan hệ)

- **Nhóm người dùng & phân quyền (TPT):** `VaiTro`, `NguoiDung`, `BenhNhan`, `NhanVien`, `LeTan`, `QuanTriVien`, `BacSi`
- **Nhóm danh mục & cấu hình:** `ChuyenKhoa`, `CauHinhHeThong` (`BR01`–`BR10`)
- **Nhóm lịch làm việc & đặt khám:** `MauLichDinhKy`, `CaLamViec`, `LichHen`, `LichSuLichHen`, `HoSoNguoiThan`
- **Nhóm khám bệnh, đánh giá & thanh toán:** `HoSoBenhAn`, `DanhGiaBacSi`, `HoaDon`, `ThanhToan`

**Tệp nguồn CSDL:**
- `database/scripts/InitDatabase.sql` — Tạo CSDL SQL Server 18 bảng
- `database/scripts/V002__nang_cap_he_thong.sql`, `database/scripts/V003__nang_cap_he_thong_v3.sql` — Kịch bản nâng cấp
- `database/seed_data/SeedData.sql` — Dữ liệu mẫu
- `backend/ClinicBooking.Api/Data/DatabaseSchemaUpdater.cs` — Tự đồng bộ/khởi tạo bảng lần đầu cho cả SQL Server & PostgreSQL
- `backend/ClinicBooking.Api/Data/DatabaseSeeder.cs` — Tự nạp `BR01`–`BR10`, 4 vai trò và dữ liệu mẫu idempotent

---

## 3. Phân quyền 4 phân hệ & quy tắc nghiệp vụ nổi bật

| Phân hệ | Đường dẫn | Chức năng chính |
|---|---|---|
| **Bệnh nhân** | `/`, `/bac-si`, `/benh-nhan/lich-su` | Tìm bác sĩ theo chuyên khoa/triệu chứng, chatbot AI tư vấn sức khỏe, đặt lịch cho bản thân & người thân, thanh toán online, theo dõi lịch sử, đánh giá bác sĩ, tải bệnh án/hóa đơn PDF. *(Phí khám được ẩn trước bước thanh toán; chỉ hiển thị rõ ở bước thanh toán và sau khi hóa đơn `Paid` / `Refunded`.)* |
| **Lễ tân** | `/le-tan` | Tiếp đón bệnh nhân bằng mã QR (`html5-qrcode`), tạo lịch Walk-in, thu phí & quản lý hóa đơn |
| **Bác sĩ** | `/bac-si` | Xem lịch khám trong ngày, ghi hồ sơ bệnh án & hẹn tái khám, **xem ca làm việc và đăng ký lịch rảnh / xin nghỉ** (việc điều phối lịch chính thức do Admin thực hiện) |
| **Quản trị viên** | `/quan-tri` | Dashboard thống kê & xuất Excel/PDF, quản lý chuyên khoa/bác sĩ/người dùng, **duyệt & điều phối lịch làm việc / chuyển ca**, cấu hình tham số nghiệp vụ `BR01`–`BR10` |

---

## 4. Danh mục Sơ đồ & Tài liệu dùng viết Báo cáo / Slide

### Bộ PDF mới nhất (tháng 12/2026)
- `docs/phan_tich_thiet_ke/PhanTichThietKe_ClinicBooking.pdf` (5.0 MB) — Tài liệu phân tích thiết kế tổng hợp
- `docs/phan_tich_thiet_ke/Bo_14_SoDo_ClinicBooking.pdf` (3.66 MB) — Trọn bộ 14 sơ đồ ClinicBooking
- `docs/phan_tich_thiet_ke/SoDo_UseCase_Class_Sequence_ClinicBooking.pdf` (3.0 MB) — Bộ sơ đồ Use Case, Class, Sequence

### Bộ 14 ảnh PNG sẵn sàng chèn Word / PowerPoint
Đường dẫn: `docs/phan_tich_thiet_ke/drawio/anh_xuat/`
1. `01_UseCase_TongQuat.png`
2. `02_ClassDiagram_12Bang_TPT.png`
3. `03_SD01_DangKyTaiKhoan.png`
4. `04_SD02_DangNhapJWT.png`
5. `05_SD03_DatLichKham.png`
6. `06_SD04_HuyLichKham.png`
7. `07_SD05_TuVanSucKhoeChatbotAI.png`
8. `08_SD06_TiepDonBenhNhanQR.png`
9. `09_SD07_GhiBenhAnVaHenTaiKham.png`
10. `10_SD08_BacSiDoiLichKham12Gio.png`
11. `11_SD09_AdminDieuPhoiChuyenCa.png`
12. `12_SD10_TuDongNhacLichVaXuLyVangMat.png`
13. `13_ERD_CrowsFoot_12Bang_TPT.png`
14. `14_Activity_KhamChuaBenh_3Lan.png`

### Tệp nguồn chỉnh sửa sơ đồ & đặc tả
- `docs/phan_tich_thiet_ke/ClinicBooking_drawio/` — Bộ file `.drawio` đã tách gọn theo từng sơ đồ
- `docs/phan_tich_thiet_ke/drawio/` — Bộ file `.drawio` đầy đủ + `HUONG_DAN_SU_DUNG_DRAWIO.md`
- `docs/bao_cao/ban_ve_uml_a3.html` — Bản vẽ UML khổ A3 mở bằng trình duyệt để xem/in
- `docs/phan_tich_thiet_ke/use_case/` — Đặc tả Use Case tổng quát & chi tiết (`.md`)
- `docs/phan_tich_thiet_ke/class/class_diagram_v1.md` — Đặc tả Class Diagram
- `docs/phan_tich_thiet_ke/erd/erd_clinic_booking_v1.md` — Đặc tả ERD
- `docs/phan_tich_thiet_ke/sequence/` — Đặc tả 9 Sequence Diagram (`.md`)
- `docs/phan_tich_thiet_ke/activity/activity_check_in_kham_benh_v1.md` — Đặc tả Activity Check-in & khám bệnh
- `docs/test_case/bang_test_case.md` — Bảng test case nghiệp vụ
- `docs/quy_dinh/` — 12 tài liệu quy ước dự án

---

## 5. Kết quả kiểm thử & Tài liệu triển khai

- **Kiểm thử tự động Backend** (`dotnet test ClinicBooking.sln --nologo`): **`29/29 passed`** (`Failed: 0, Skipped: 0`) — bao gồm Unit Test (Auth, Appointment, DatabaseProvider Neon/SQL Server/PostgreSQL DDL) và Integration Test (API, Diagram V3, Upgrade Features trên SQLite).
- **Kiểm tra Frontend** (`npm.cmd run lint` & `npm.cmd run build`): **0 lỗi ESLint**, build production sạch (đã loại bỏ chuỗi `localhost:5008` khỏi bundle).
- **Hướng dẫn triển khai Cloud:** `docs/HUONG_DAN_DEPLOY_CLOUD.md` (Render.com + Neon.tech PostgreSQL, hoặc MonsterASP/Azure/Somee SQL Server, hoặc tách Vercel/Netlify).

---

## 6. Tài khoản demo mặc định (mật khẩu chung: `Password@123`)

- **Quản trị viên (`/quan-tri`):** `admin@clinic.local`
- **Lễ tân (`/le-tan`):** `letan1@clinic.local`
- **Bác sĩ (`/bac-si`):** `bs.tam@clinic.local`, `bs.nam@clinic.local`, `bs.ha@clinic.local`, `bs.lan@clinic.local`, `bs.huy@clinic.local`
- **Bệnh nhân (`/benh-nhan/lich-su`):** `benhnhan1@example.com`, `benhnhan2@example.com`
