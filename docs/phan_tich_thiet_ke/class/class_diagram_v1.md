# Sơ đồ Lớp (Class Diagram) – Hệ thống ClinicBooking

Tài liệu thiết kế **duy nhất 01 Sơ đồ Lớp tổng thể** ở mức trừu tượng hướng đối tượng (Conceptual / Structural Class Model), trích xuất trực tiếp từ cấu trúc nghiệp vụ của hệ thống **ClinicBooking** và tuân thủ chặt chẽ chuẩn **UML 2.x** (*Structural Modeling – From Object to Class*):

- **Đầy đủ 3 ngăn (3 Compartments) cho mọi lớp**:
  1. **Ngăn 1 – Tên lớp trừu tượng**: Đặt tên theo khái niệm lớp nghiệp vụ (`{abstract} NguoiDung`, `BenhNhan`, `BacSi`, `QuanTriVien`, `ChuyenKhoa`, `CaLamViec`, `LichHen`, `HoSoBenhAn`, `ThongBaoEmail`, `TroLySucKhoe`) kèm 2 kiểu liệt kê `«enumeration» VaiTro` và `«enumeration» TrangThaiLichHen`.
  2. **Ngăn 2 – Các biến lưu trữ (Attributes)**: Chuẩn cú pháp `[Visibility] [/] name : Type [Multiplicity] [= Default] [«Property»]` (`-` private, `/` thuộc tính suy dẫn, `«key»`, `«unique»`, `«readOnly»`).
  3. **Ngăn 3 – Các hàm thực thi (Operations)**: Chuẩn cú pháp `[Visibility] name(param : Type) : ReturnType`, được **đồng bộ 1–1 tuyệt đối** với các thông điệp (Messages) thực sự được gọi trong **09 Biểu đồ Tuần tự (Sequence Diagrams)** ở Chương 3.
- **Quan hệ cấu trúc chuẩn UML**: Kế thừa tổng quát hóa (**Generalization** `<|--`), Hợp thành phụ thuộc tồn tại (**Composition** `*--`), Tập hợp yếu (**Shared Aggregation** `o--`), Liên kết nhị phân (**Association** kèm bội số & vai trò) và Phụ thuộc (**Dependency** `..>`).

---

## 1. Sơ đồ Lớp Tổng thể Hệ thống ClinicBooking

```mermaid
%%{init: {'theme': 'default', 'themeVariables': {'fontSize': '15px'}, 'class': {'nodeSpacing': 26, 'rankSpacing': 26}}}%%
classDiagram
    direction TB

    class VaiTro {
        <<enumeration>>
        Patient
        Doctor
        Admin
    }

    class TrangThaiLichHen {
        <<enumeration>>
        Pending
        Confirmed
        CheckedIn
        Completed
        Cancelled
        NoShow
    }

    class NguoiDung {
        <<abstract>>
        -maNguoiDung : int «key»
        -hoTen : String
        -email : String «unique»
        -matKhauBam : String
        -soDienThoai : String[0..1]
        -vaiTro : VaiTro
        -dangHoatDong : bool = true
        -ngayTao : DateTime «readOnly»
        -ngayCapNhat : DateTime
        +timTheoDinhDanh(dinhDanh : String) NguoiDung
        +xacThucMatKhau(matKhau : String) bool
        +kiemTraHoatDong() bool
        +capTokenTruyCap() String
    }

    class BenhNhan {
        -gioiTinh : String[0..1]
        -ngaySinh : Date[0..1]
        -/tuoi : int
        -diaChi : String[0..1]
        +datLichKham(maCa : int, trieuChung : String) LichHen
        +huyLichKham(maLichHen : int, lyDo : String) LichHen
        +xemDanhSachBenhAn() HoSoBenhAn[*]
        +guiCauHoiSucKhoe(noiDung : String) String
    }

    class BacSi {
        -maBacSi : int «key»
        -hocViChucDanh : String[0..1]
        -phongKham : String[0..1]
        -phiKham : decimal = 0
        -soNamKinhNghiem : int = 0
        -gioiThieu : String[0..1]
        -duongDanAnh : String[0..1]
        +timTheoNguoiDung(maND : int) BacSi
        +tiepDonBenhNhan(maQR : String) LichHen
        +lapHoSoBenhAn(maLH : int, chanDoan : String, maCaTK : int) HoSoBenhAn
        +quanLyCaLamViec(ngayLam : Date) CaLamViec[*]
        +doiLichKham(maLH : int, maCaMoi : int) LichHen
    }

    class QuanTriVien {
        -capQuyen : String = "ToanQuyen"
        -phamViQuanTri : String = "HeThong"
        +dieuPhoiChuyenCa(maLH : int, maCaMoi : int) LichHen
        +huyLichKhongGioiHan(maLH : int, lyDo : String) LichHen
    }

    class ChuyenKhoa {
        -maChuyenKhoa : int «key»
        -tenChuyenKhoa : String «unique»
        -moTa : String[0..1]
        -dangHoatDong : bool = true
        -ngayTao : DateTime «readOnly»
        -ngayCapNhat : DateTime
        +layDanhSachHoatDong() ChuyenKhoa[*]
        +goiYTheoTrieuChung(tuKhoa : String) ChuyenKhoa
    }

    class CaLamViec {
        -maCaLamViec : int «key»
        -ngayLamViec : Date
        -gioBatDau : Time
        -gioKetThuc : Time
        -conTrong : bool = true
        -/thoiLuongPhut : int = 30
        -ngayTao : DateTime «readOnly»
        -ngayCapNhat : DateTime
        +layDanhSachTheoNgay(maBS : int, ngayLam : Date) CaLamViec[*]
        +khoiTaoMacDinh15Khung(maBS : int, ngayLam : Date) CaLamViec[*]
        +taoHangLoat30Phut(maBS : int, ngay : Date, bd : Time, kt : Time) CaLamViec[*]
        +kiemTraKhaDung(maCa : int) bool
        +khoaKhungGio() void
        +moLaiKhungGio() void
    }

    class LichHen {
        -maLichHen : int «key»
        -maDatLich : String «unique, readOnly»
        -phiKham : decimal
        -trangThai : TrangThaiLichHen = Confirmed
        -maQR : String «unique, readOnly»
        -trieuChung : String[0..1]
        -lyDoHuy : String[0..1]
        -thoiGianHuy : DateTime[0..1]
        -thoiGianCheckIn : DateTime[0..1]
        -ngayTao : DateTime «readOnly»
        -ngayCapNhat : DateTime
        +taoLichHen(maBN : int, maCa : int, trieuChung : String) LichHen
        +timTheoMaHoacQR(maTraCuu : String) LichHen
        +xacNhanTiepDon(maBS : int) bool
        +hoanThanhKham() void
        +huyLich(nguoiHuy : NguoiDung, lyDo : String) bool
        +chuyenCa(caMoi : CaLamViec, nguoiTH : NguoiDung) bool
    }

    class HoSoBenhAn {
        -maHoSoBenhAn : int «key»
        -chanDoan : String
        -donThuoc : String[0..1]
        -ghiChu : String[0..1]
        -ngayTaiKham : Date[0..1]
        -ngayTao : DateTime «readOnly»
        -ngayCapNhat : DateTime
        +taoBenhAn(maLH : int, chanDoan : String, donThuoc : String) HoSoBenhAn
        +layTheoBenhNhan(maBN : int) HoSoBenhAn[*]
        +layChiTietTheoLichHen(maLH : int, nguoiXem : NguoiDung) HoSoBenhAn
    }

    class ThongBaoEmail {
        -nguoiNhan : String
        -tieuDe : String
        -noiDungHtml : String
        -duLieuMaQR : byte[*]
        -trangThaiGui : String
        +dayVaoHangDoi(lichHen : LichHen) void
        +sinhAnhQR(maQR : String) byte[*]
        +guiEmailXacNhan() bool
    }

    class TroLySucKhoe {
        -nguonBenhVien : String[*]
        -tuKhoaCapCuu : String[*]
        -gioiHanBaiViet : int = 2
        +phanTichTrieuChung(lichSuChat : String[*]) String
        +traCuuBenhVienUyTin(truyVan : String) String[*]
        +tongHopTuVanYKhoa(duLieu : String[*], cauHoi : String) String
    }

    %% Quan he Ke thua (Generalization - 3 lop con nam ngang cung tang)
    NguoiDung <|-- BenhNhan
    NguoiDung <|-- BacSi
    NguoiDung <|-- QuanTriVien

    %% Quan he Aggregation & Composition chuan UML
    ChuyenKhoa "1" o-- "0..*" BacSi : +bacSi
    BacSi "1" *-- "0..*" CaLamViec : +caLamViec
    LichHen "1" *-- "0..1" HoSoBenhAn : +hoSoBenhAn

    %% Quan he Lien ket (Association)
    BenhNhan "1" -- "0..*" LichHen : đặt
    BacSi "1" -- "0..*" LichHen : phụ trách
    CaLamViec "1" -- "0..*" LichHen : gán khung giờ

    %% Quan he Phu thuoc (Dependency - sap xep can doi 3 cot tren trang A4)
    VaiTro <.. NguoiDung : uses
    BenhNhan ..> TroLySucKhoe : tư vấn
    ChuyenKhoa <.. TroLySucKhoe : gợi ý
    LichHen ..> TrangThaiLichHen : uses
    LichHen ..> ThongBaoEmail : gửi xác nhận
```

---

## 2. Giải thích Các Mối quan hệ Cấu trúc chuẩn UML

1. **Tổng quát hóa / Kế thừa (`Generalization <|--`)**:
   - `{abstract} NguoiDung` trừu tượng hóa toàn bộ thuộc tính định danh (`maNguoiDung`, `hoTen`, `email`, `matKhauBam`, `soDienThoai`, `vaiTro`, `dangHoatDong`) và hành vi xác thực dùng chung (`timTheoDinhDanh`, `xacThucMatKhau`, `kiemTraHoatDong`, `capTokenTruyCap`).
   - Ba lớp cụ thể `BenhNhan`, `BacSi`, `QuanTriVien` kế thừa `NguoiDung` và chuyên biệt hóa dữ liệu cũng như nghiệp vụ theo đúng vai trò thực tế của hệ thống.
2. **Hợp thành (`Composition *--` – phụ thuộc tồn tại)**:
   - `BacSi "1" *-- "0..*" CaLamViec`: Mỗi khung giờ khám 30 phút luôn thuộc duy nhất 1 bác sĩ và không tồn tại độc lập nếu thiếu bác sĩ sở hữu.
   - `LichHen "1" *-- "0..1" HoSoBenhAn`: Hồ sơ bệnh án gắn chặt 1–0..1 với lịch hẹn đã hoàn thành khám.
3. **Tập hợp yếu (`Shared Aggregation o--`)**:
   - `ChuyenKhoa "1" o-- "0..*" BacSi`: Một chuyên khoa tập hợp nhiều bác sĩ; bác sĩ vẫn tồn tại độc lập và có thể thay đổi chuyên khoa.
4. **Thuộc tính suy dẫn (`Derived Attributes /`)**:
   - `/tuoi : int` trong `BenhNhan` suy dẫn từ `ngaySinh`; `/thoiLuongPhut : int = 30` trong `CaLamViec` suy dẫn từ `gioKetThuc - gioBatDau`.
5. **Ràng buộc đồng bộ nghiệp vụ**:
   - Đối tượng `LichHen` luôn đảm bảo bác sĩ phụ trách trùng với bác sĩ sở hữu `CaLamViec` gắn kèm (`LichHen.bacSi == CaLamViec.bacSi`), kể cả khi Quản trị viên điều phối chuyển ca.

---

## 3. Bảng Đối chiếu Đồng bộ 1–1 Phương thức (Class Diagram ↔ Sequence Diagrams)

Mọi phương thức ở Ngăn 3 của Sơ đồ Lớp đều được bổ sung từ đúng các thông điệp gọi hàm trong **09 Biểu đồ Tuần tự** (Chương 3):

| Lớp trừu tượng | Các phương thức thực thi (Ngăn 3) | Biểu đồ Tuần tự sử dụng |
|---|---|---|
| `{abstract} NguoiDung` | `timTheoDinhDanh()`, `xacThucMatKhau()`, `kiemTraHoatDong()`, `capTokenTruyCap()` | `sd DangNhapJWT` |
| `BenhNhan` | `datLichKham()`, `huyLichKham()`, `xemDanhSachBenhAn()`, `guiCauHoiSucKhoe()` | `sd DatLichKham`, `sd HuyLichKham`, `sd XemHoSoBenhAn`, `sd ChatbotTuVanSucKhoe` |
| `BacSi` | `timTheoNguoiDung()`, `tiepDonBenhNhan()`, `lapHoSoBenhAn()`, `quanLyCaLamViec()`, `doiLichKham()` | `sd CheckInTiepDon`, `sd GhiBenhAnVaTaiKham`, `sd QuanLyCaLamViec30Phut`, `sd DoiLichChuyenCa` |
| `QuanTriVien` | `dieuPhoiChuyenCa()`, `huyLichKhongGioiHan()` | `sd DoiLichChuyenCa`, `sd HuyLichKham` |
| `ChuyenKhoa` | `layDanhSachHoatDong()`, `goiYTheoTrieuChung()` | `sd DatLichKham`, `sd ChatbotTuVanSucKhoe` |
| `CaLamViec` | `layDanhSachTheoNgay()`, `khoiTaoMacDinh15Khung()`, `taoHangLoat30Phut()`, `kiemTraKhaDung()`, `khoaKhungGio()`, `moLaiKhungGio()` | `sd DatLichKham`, `sd GhiBenhAnVaTaiKham`, `sd HuyLichKham`, `sd QuanLyCaLamViec30Phut`, `sd DoiLichChuyenCa` |
| `LichHen` | `taoLichHen()`, `timTheoMaHoacQR()`, `xacNhanTiepDon()`, `hoanThanhKham()`, `huyLich()`, `chuyenCa()` | `sd DatLichKham`, `sd CheckInTiepDon`, `sd GhiBenhAnVaTaiKham`, `sd XemHoSoBenhAn`, `sd HuyLichKham`, `sd DoiLichChuyenCa` |
| `HoSoBenhAn` | `taoBenhAn()`, `layTheoBenhNhan()`, `layChiTietTheoLichHen()` | `sd GhiBenhAnVaTaiKham`, `sd XemHoSoBenhAn` |
| `ThongBaoEmail` | `dayVaoHangDoi()`, `sinhAnhQR()`, `guiEmailXacNhan()` | `sd DatLichKham` |
| `TroLySucKhoe` | `phanTichTrieuChung()`, `traCuuBenhVienUyTin()`, `tongHopTuVanYKhoa()` | `sd ChatbotTuVanSucKhoe` |
