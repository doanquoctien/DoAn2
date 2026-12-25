# Sơ đồ ERD – Cơ sở dữ liệu `ClinicBookingDb` (Tên bảng & cột Tiếng Việt)

Cơ sở dữ liệu SQL Server `ClinicBookingDb` gồm 7 bảng chuẩn hóa Tiếng Việt không dấu (`VaiTro`, `NguoiDung`, `ChuyenKhoa`, `BacSi`, `CaLamViec`, `LichHen`, `HoSoBenhAn`), được ánh xạ đầy đủ với các lớp thực thể C# qua Fluent API trong `ClinicDbContext`.

## 1. Danh sách Ràng buộc Toàn vẹn & Chỉ mục Duy nhất (Constraints & Indexes)

| Tên ràng buộc / Chỉ mục | Bảng áp dụng | Mục đích nghiệp vụ |
|---|---|---|
| `UX_VaiTro_TenVaiTro` | `VaiTro(TenVaiTro)` | Đảm bảo không trùng tên vai trò (`Patient`, `Doctor`, `Admin`). |
| `UX_NguoiDung_Email` | `NguoiDung(Email)` | Đảm bảo mỗi địa chỉ email đăng ký chỉ thuộc duy nhất một tài khoản. |
| `UX_ChuyenKhoa_TenChuyenKhoa` | `ChuyenKhoa(TenChuyenKhoa)` | Tránh trùng lặp tên chuyên khoa trong danh mục. |
| `UX_BacSi_MaNguoiDung` | `BacSi(MaNguoiDung)` | Quan hệ 1–0..1 giữa tài khoản người dùng và hồ sơ bác sĩ. |
| `UX_CaLamViec_BacSi_Ngay_GioBatDau` | `CaLamViec(MaBacSi, NgayLamViec, GioBatDau)` | Ngăn tạo trùng khung giờ bắt đầu trong cùng ngày của một bác sĩ. |
| `CK_CaLamViec_GioHopLe` | `CaLamViec` | Ràng buộc `GioKetThuc > GioBatDau`. |
| `UX_LichHen_MaSoLichHen` / `UX_LichHen_MaQR` | `LichHen(MaSoLichHen)`, `LichHen(MaQR)` | Đảm bảo mã lịch hẹn (`APT-YYYYMMDD-XXX`) và mã QR duy nhất toàn hệ thống. |
| `UX_LichHen_MaCaLamViec_HoatDong` | `LichHen(MaCaLamViec) WHERE TrangThai <> N'Cancelled'` | Filtered Unique Index chống đặt trùng khung giờ ở mức CSDL khi có đồng thời nhiều yêu cầu. |
| `UX_HoSoBenhAn_MaLichHen` | `HoSoBenhAn(MaLichHen)` | Quan hệ 1–0..1 đảm bảo mỗi ca khám chỉ lập tối đa 1 hồ sơ bệnh án. |

## 2. Biểu đồ Thực thể – Liên kết (ERD – Toàn trang A4)

```mermaid
%%{init: {'theme': 'default', 'themeVariables': {'fontSize': '19px'}, 'er': {'entityPadding': 15, 'minEntityWidth': 150, 'nodeSpacing': 40, 'rankSpacing': 42}}}%%
erDiagram
    NguoiDung }o--|| VaiTro : "phan_quyen"
    NguoiDung ||--o| BacSi : "ho_so_chuyen_mon"
    ChuyenKhoa ||--o{ BacSi : "thuoc_chuyen_khoa"
    BacSi ||--o{ CaLamViec : "co_khung_gio"
    NguoiDung ||--o{ LichHen : "benh_nhan_dat"
    LichHen }o--|| CaLamViec : "gan_khung_gio"
    BacSi ||--o{ LichHen : "bac_si_kham"
    LichHen ||--o| HoSoBenhAn : "co_ket_qua_kham"

    VaiTro {
        int MaVaiTro PK
        nvarchar TenVaiTro UK "Patient | Doctor | Admin"
        nvarchar MoTa
    }
    NguoiDung {
        int MaNguoiDung PK
        int MaVaiTro FK
        nvarchar HoTen
        nvarchar Email UK
        nvarchar MatKhauMaHoa
        nvarchar SoDienThoai
        nvarchar GioiTinh
        date NgaySinh
        nvarchar DiaChi
        bit DangHoatDong
        datetime2 NgayTao
        datetime2 NgayCapNhat
    }
    ChuyenKhoa {
        int MaChuyenKhoa PK
        nvarchar TenChuyenKhoa UK
        nvarchar MoTa
        bit DangHoatDong
        datetime2 NgayTao
        datetime2 NgayCapNhat
    }
    BacSi {
        int MaBacSi PK
        int MaNguoiDung FK,UK
        int MaChuyenKhoa FK
        nvarchar HocViChucDanh
        nvarchar PhongKham
        decimal PhiKham
        int SoNamKinhNghiem
        nvarchar GioiThieu
        nvarchar DuongDanAnh
        bit DangHoatDong
        datetime2 NgayTao
        datetime2 NgayCapNhat
    }
    CaLamViec {
        int MaCaLamViec PK
        int MaBacSi FK
        date NgayLamViec
        time GioBatDau
        time GioKetThuc
        bit ConTrong
        datetime2 NgayTao
        datetime2 NgayCapNhat
    }
    LichHen {
        int MaLichHen PK
        nvarchar MaSoLichHen UK "APT-YYYYMMDD-XXX"
        int MaBenhNhan FK
        int MaCaLamViec FK "UX_LichHen_MaCaLamViec_HoatDong"
        int MaBacSi FK
        decimal PhiKham
        nvarchar TrangThai "Pending | Confirmed | CheckedIn | Completed | Cancelled | NoShow"
        nvarchar MaQR UK
        nvarchar TrieuChung
        nvarchar LyDoHuy
        datetime2 ThoiGianHuy
        datetime2 ThoiGianDaKham
        datetime2 NgayTao
        datetime2 NgayCapNhat
    }
    HoSoBenhAn {
        int MaHoSoBenhAn PK
        int MaLichHen FK,UK "UX_HoSoBenhAn_MaLichHen"
        nvarchar ChanDoan
        nvarchar DonThuoc
        nvarchar LoiDanGhiChu
        date NgayTaiKham
        datetime2 NgayTao
        datetime2 NgayCapNhat
    }
```
