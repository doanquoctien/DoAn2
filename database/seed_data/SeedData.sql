-- ============================================================================
-- DU LIEU MAU (SEED DATA) CHO ClinicBookingDb (18 bang)
-- Mat khau mac dinh cua tat ca tai khoan mau: Password@123
-- ============================================================================

USE ClinicBookingDb;
GO

SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

IF NOT EXISTS (SELECT 1 FROM VaiTro)
BEGIN
    INSERT INTO VaiTro (TenVaiTro, MoTa) VALUES
    (N'Patient', N'Bệnh nhân đặt lịch khám'),
    (N'Receptionist', N'Lễ tân tiếp đón và thu phí tại quầy'),
    (N'Doctor', N'Bác sĩ khám bệnh'),
    (N'Admin', N'Quản trị viên hệ thống');
END
GO

IF NOT EXISTS (SELECT 1 FROM CauHinhHeThong)
BEGIN
    INSERT INTO CauHinhHeThong (MaThamSo, GiaTri, MoTa) VALUES
    (N'BR01_THOI_LUONG_CA', N'30', N'Thời lượng mỗi ca khám (phút)'),
    (N'BR02_HAN_HUY_LICH_BN', N'2', N'Số giờ tối thiểu trước giờ khám bệnh nhân được tự hủy'),
    (N'BR03_HAN_DOI_LICH_BN', N'4', N'Số giờ tối thiểu trước giờ khám bệnh nhân được tự dời lịch'),
    (N'BR04_HAN_DE_XUAT_BS', N'12', N'Số giờ tối thiểu trước giờ khám bác sĩ gửi đề xuất dời/hủy'),
    (N'BR05_HAN_XAC_NHAN_TAI_KHAM', N'48', N'Thời hạn bệnh nhân xác nhận lịch tái khám Pending (giờ)'),
    (N'BR06_HAN_THANH_TOAN_ONLINE', N'15', N'Thời hạn hoàn tất thanh toán online sau khi đặt lịch (phút)'),
    (N'BR07_HAN_CHECKIN_NOSHOW', N'30', N'Số phút quá giờ bắt đầu ca chưa check-in thì đánh dấu NoShow'),
    (N'BR08_HAN_HOAN_TAC_CHECKIN', N'5', N'Thời hạn Lễ tân được hoàn tác tiếp đón (phút)'),
    (N'BR09_MOC_NHAC_LICH', N'24,2', N'Các mốc gửi email nhắc lịch trước giờ khám (giờ)'),
    (N'BR10_CHU_KY', N'5', N'Chu kỳ chạy Bộ định thời Hệ thống UC-16 (phút)');
END
GO

DECLARE @MatKhauBam NVARCHAR(255) = N'$2a$11$VnRseyNtsapLiJ.BfRTw6uJnR5YVK7AmINiy0t3wkpkcJ46aylSGy';
DECLARE @RolePatient INT = (SELECT MaVaiTro FROM VaiTro WHERE TenVaiTro = N'Patient');
DECLARE @RoleRec INT = (SELECT MaVaiTro FROM VaiTro WHERE TenVaiTro = N'Receptionist');
DECLARE @RoleDoctor INT = (SELECT MaVaiTro FROM VaiTro WHERE TenVaiTro = N'Doctor');
DECLARE @RoleAdmin INT = (SELECT MaVaiTro FROM VaiTro WHERE TenVaiTro = N'Admin');

IF NOT EXISTS (SELECT 1 FROM NguoiDung WHERE Email = N'admin@clinic.local')
BEGIN
    INSERT INTO NguoiDung (MaVaiTro, HoTen, Email, MatKhauMaHoa, SoDienThoai, DangHoatDong)
    VALUES (@RoleAdmin, N'Quản trị viên Hệ thống', N'admin@clinic.local', @MatKhauBam, N'0900000001', 1);

    INSERT INTO NhanVien (MaNguoiDung, MaNhanVien, NgayVaoLam)
    SELECT MaNguoiDung, N'NV0001', CAST(SYSUTCDATETIME() AS DATE)
    FROM NguoiDung WHERE Email = N'admin@clinic.local';

    INSERT INTO QuanTriVien (MaQuanTriVien, CapQuyen, PhamViQuanTri, NgayBoNhiem)
    SELECT MaNguoiDung, N'ToanQuyen', N'HeThong', CAST(SYSUTCDATETIME() AS DATE)
    FROM NguoiDung WHERE Email = N'admin@clinic.local';
END

IF NOT EXISTS (SELECT 1 FROM NguoiDung WHERE Email = N'letan1@clinic.local')
BEGIN
    INSERT INTO NguoiDung (MaVaiTro, HoTen, Email, MatKhauMaHoa, SoDienThoai, DangHoatDong)
    VALUES (@RoleRec, N'Lê Thị Mai (Lễ tân)', N'letan1@clinic.local', @MatKhauBam, N'0908111222', 1);

    INSERT INTO NhanVien (MaNguoiDung, MaNhanVien, NgayVaoLam)
    SELECT MaNguoiDung, N'NV0002', CAST(SYSUTCDATETIME() AS DATE)
    FROM NguoiDung WHERE Email = N'letan1@clinic.local';

    INSERT INTO LeTan (MaLeTan, QuayTiepDon)
    SELECT MaNguoiDung, N'Quầy tiếp đón 01'
    FROM NguoiDung WHERE Email = N'letan1@clinic.local';
END

IF NOT EXISTS (SELECT 1 FROM NguoiDung WHERE Email = N'benhnhan1@example.com')
BEGIN
    INSERT INTO NguoiDung (MaVaiTro, HoTen, Email, MatKhauMaHoa, SoDienThoai, DangHoatDong)
    VALUES
    (@RolePatient, N'Nguyễn Văn An', N'benhnhan1@example.com', @MatKhauBam, N'0901112223', 1),
    (@RolePatient, N'Trần Thị Bình', N'benhnhan2@example.com', @MatKhauBam, N'0904445556', 1);

    INSERT INTO BenhNhan (MaBenhNhan, GioiTinh, DiaChi, TienSuBenh)
    SELECT MaNguoiDung, N'Nam', N'Ninh Kiều, Cần Thơ', N'Viêm dạ dày nhẹ' FROM NguoiDung WHERE Email = N'benhnhan1@example.com'
    UNION ALL
    SELECT MaNguoiDung, N'Nữ', N'Cái Răng, Cần Thơ', NULL FROM NguoiDung WHERE Email = N'benhnhan2@example.com';
END

IF NOT EXISTS (SELECT 1 FROM ChuyenKhoa)
BEGIN
    INSERT INTO ChuyenKhoa (TenChuyenKhoa, MoTa, DangHoatDong) VALUES
    (N'Nội tổng quát', N'Khám và điều trị các bệnh lý nội khoa tổng quát.', 1),
    (N'Tim mạch', N'Chẩn đoán và điều trị bệnh lý tim mạch, huyết áp.', 1),
    (N'Nhi khoa', N'Chăm sóc sức khỏe toàn diện cho trẻ em.', 1),
    (N'Da liễu', N'Điều trị các bệnh về da, tóc và móng.', 1),
    (N'Tai Mũi Họng', N'Khám nội soi và điều trị bệnh lý tai mũi họng.', 1);
END

IF NOT EXISTS (SELECT 1 FROM BacSi)
BEGIN
    INSERT INTO NguoiDung (MaVaiTro, HoTen, Email, MatKhauMaHoa, SoDienThoai, DangHoatDong) VALUES
    (@RoleDoctor, N'BS. Lê Minh Tâm', N'bs.tam@clinic.local', @MatKhauBam, N'0909888701', 1),
    (@RoleDoctor, N'BS. Phạm Hoàng Nam', N'bs.nam@clinic.local', @MatKhauBam, N'0909888702', 1),
    (@RoleDoctor, N'BS. Nguyễn Thu Hà', N'bs.ha@clinic.local', @MatKhauBam, N'0909888703', 1),
    (@RoleDoctor, N'BS. Võ Ngọc Lan', N'bs.lan@clinic.local', @MatKhauBam, N'0909888704', 1),
    (@RoleDoctor, N'BS. Đặng Quốc Huy', N'bs.huy@clinic.local', @MatKhauBam, N'0909888705', 1);

    INSERT INTO NhanVien (MaNguoiDung, MaNhanVien, NgayVaoLam)
    SELECT u.MaNguoiDung, N'NV' + RIGHT(N'000' + CAST(u.MaNguoiDung AS NVARCHAR(10)), 4), CAST(SYSUTCDATETIME() AS DATE)
    FROM NguoiDung u
    WHERE u.MaVaiTro = @RoleDoctor
      AND NOT EXISTS (SELECT 1 FROM NhanVien nv WHERE nv.MaNguoiDung = u.MaNguoiDung);

    INSERT INTO BacSi (MaNguoiDung, MaChuyenKhoa, HocViChucDanh, PhongKham, PhiKham, SoNamKinhNghiem, GioiThieu, DangHoatDong)
    SELECT u.MaNguoiDung, s.MaChuyenKhoa, v.HocViChucDanh, v.PhongKham, v.PhiKham, v.SoNamKinhNghiem, v.GioiThieu, 1
    FROM (VALUES
        (N'bs.tam@clinic.local', N'Nội tổng quát', N'ThS.BS', N'P.101', 200000, 10, N'Chuyên gia Nội tổng quát với hơn 10 năm kinh nghiệm.'),
        (N'bs.nam@clinic.local', N'Tim mạch', N'TS.BS', N'P.202', 300000, 14, N'Phó trưởng khoa Tim mạch, chuyên điều trị tăng huyết áp.'),
        (N'bs.ha@clinic.local', N'Nhi khoa', N'BS.CKI', N'P.105', 180000, 8, N'Tận tâm chăm sóc sức khỏe trẻ sơ sinh và nhi đồng.'),
        (N'bs.lan@clinic.local', N'Da liễu', N'ThS.BS', N'P.301', 220000, 7, N'Điều trị chuyên sâu các bệnh lý da liễu và dị ứng.'),
        (N'bs.huy@clinic.local', N'Tai Mũi Họng', N'BS.CKII', N'P.204', 250000, 12, N'Chuyên khoa Tai Mũi Họng, nội soi chẩn đoán chính xác.')
    ) AS v(Email, SpecName, HocViChucDanh, PhongKham, PhiKham, SoNamKinhNghiem, GioiThieu)
    INNER JOIN NguoiDung u ON u.Email = v.Email
    INNER JOIN ChuyenKhoa s ON s.TenChuyenKhoa = v.SpecName;
END
GO