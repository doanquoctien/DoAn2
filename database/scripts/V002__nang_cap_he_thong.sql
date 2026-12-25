-- ============================================================================
-- V002: Nang cap he thong ClinicBooking len 12 bang chuan BCNF (TPT)
-- Tach rieng bang BenhNhan & QuanTriVien; bo sung HoSoNguoiThan, DanhGiaBacSi,
-- LichSuLichHen, SoThuTuKham (Hang doi), MaNguoiThan va co nhac lich tu dong.
-- Script chay lai duoc (Idempotent).
-- ============================================================================

USE ClinicBookingDb;
GO

-- 1. Bang BenhNhan (TPT 1-0..1 voi NguoiDung)
IF OBJECT_ID(N'dbo.BenhNhan', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.BenhNhan (
        MaBenhNhan INT NOT NULL,
        GioiTinh NVARCHAR(20) NULL,
        NgaySinh DATE NULL,
        DiaChi NVARCHAR(300) NULL,
        NgayTao DATETIME2 NOT NULL CONSTRAINT DF_BenhNhan_NgayTao DEFAULT SYSUTCDATETIME(),
        NgayCapNhat DATETIME2 NOT NULL CONSTRAINT DF_BenhNhan_NgayCapNhat DEFAULT SYSUTCDATETIME(),
        CONSTRAINT PK_BenhNhan PRIMARY KEY (MaBenhNhan),
        CONSTRAINT FK_BenhNhan_NguoiDung FOREIGN KEY (MaBenhNhan) REFERENCES dbo.NguoiDung(MaNguoiDung)
    );
END
GO

IF COL_LENGTH(N'dbo.NguoiDung', N'GioiTinh') IS NOT NULL
BEGIN
    EXEC(N'
        INSERT INTO dbo.BenhNhan (MaBenhNhan, GioiTinh, NgaySinh, DiaChi, NgayTao, NgayCapNhat)
        SELECT u.MaNguoiDung, u.GioiTinh, u.NgaySinh, u.DiaChi, u.NgayTao, u.NgayCapNhat
        FROM dbo.NguoiDung u
        INNER JOIN dbo.VaiTro v ON v.MaVaiTro = u.MaVaiTro
        WHERE v.TenVaiTro = N''Patient''
          AND NOT EXISTS (SELECT 1 FROM dbo.BenhNhan b WHERE b.MaBenhNhan = u.MaNguoiDung);
    ');
END
GO

-- 2. Bang QuanTriVien (TPT 1-0..1 voi NguoiDung)
IF OBJECT_ID(N'dbo.QuanTriVien', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.QuanTriVien (
        MaQuanTriVien INT NOT NULL,
        CapQuyen NVARCHAR(50) NOT NULL CONSTRAINT DF_QuanTriVien_CapQuyen DEFAULT N'ToanQuyen',
        PhamViQuanTri NVARCHAR(100) NOT NULL CONSTRAINT DF_QuanTriVien_PhamViQuanTri DEFAULT N'HeThong',
        NgayTao DATETIME2 NOT NULL CONSTRAINT DF_QuanTriVien_NgayTao DEFAULT SYSUTCDATETIME(),
        NgayCapNhat DATETIME2 NOT NULL CONSTRAINT DF_QuanTriVien_NgayCapNhat DEFAULT SYSUTCDATETIME(),
        CONSTRAINT PK_QuanTriVien PRIMARY KEY (MaQuanTriVien),
        CONSTRAINT FK_QuanTriVien_NguoiDung FOREIGN KEY (MaQuanTriVien) REFERENCES dbo.NguoiDung(MaNguoiDung)
    );
END
GO

INSERT INTO dbo.QuanTriVien (MaQuanTriVien, CapQuyen, PhamViQuanTri, NgayTao, NgayCapNhat)
SELECT u.MaNguoiDung, N'ToanQuyen', N'HeThong', u.NgayTao, u.NgayCapNhat
FROM dbo.NguoiDung u
INNER JOIN dbo.VaiTro v ON v.MaVaiTro = u.MaVaiTro
WHERE v.TenVaiTro = N'Admin'
  AND NOT EXISTS (SELECT 1 FROM dbo.QuanTriVien q WHERE q.MaQuanTriVien = u.MaNguoiDung);
GO

-- 3. Bang HoSoNguoiThan (FK -> BenhNhan)
IF OBJECT_ID(N'dbo.HoSoNguoiThan', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.HoSoNguoiThan (
        MaNguoiThan INT IDENTITY(1,1) NOT NULL,
        MaBenhNhan INT NOT NULL,
        HoTen NVARCHAR(150) NOT NULL,
        MoiQuanHe NVARCHAR(50) NOT NULL,
        SoDienThoai NVARCHAR(20) NULL,
        GioiTinh NVARCHAR(20) NULL,
        NgaySinh DATE NULL,
        TienSuBenh NVARCHAR(500) NULL,
        DangHoatDong BIT NOT NULL CONSTRAINT DF_HoSoNguoiThan_DangHoatDong DEFAULT 1,
        NgayTao DATETIME2 NOT NULL CONSTRAINT DF_HoSoNguoiThan_NgayTao DEFAULT SYSUTCDATETIME(),
        NgayCapNhat DATETIME2 NOT NULL CONSTRAINT DF_HoSoNguoiThan_NgayCapNhat DEFAULT SYSUTCDATETIME(),
        CONSTRAINT PK_HoSoNguoiThan PRIMARY KEY (MaNguoiThan),
        CONSTRAINT FK_HoSoNguoiThan_BenhNhan FOREIGN KEY (MaBenhNhan) REFERENCES dbo.BenhNhan(MaBenhNhan)
    );
    CREATE INDEX IX_HoSoNguoiThan_MaBenhNhan ON dbo.HoSoNguoiThan(MaBenhNhan);
END
GO

-- 4. Chuyen khoa ngoai LichHen.MaBenhNhan -> BenhNhan va bo sung cot V002
IF OBJECT_ID(N'dbo.FK_LichHen_NguoiDung', N'F') IS NOT NULL
    ALTER TABLE dbo.LichHen DROP CONSTRAINT FK_LichHen_NguoiDung;
IF OBJECT_ID(N'dbo.FK_LichHen_BenhNhan', N'F') IS NULL
    ALTER TABLE dbo.LichHen ADD CONSTRAINT FK_LichHen_BenhNhan
        FOREIGN KEY (MaBenhNhan) REFERENCES dbo.BenhNhan(MaBenhNhan);
GO

IF COL_LENGTH(N'dbo.LichHen', N'SoThuTuKham') IS NULL
    ALTER TABLE dbo.LichHen ADD SoThuTuKham INT NULL;
GO
IF COL_LENGTH(N'dbo.LichHen', N'MaNguoiThan') IS NULL
BEGIN
    ALTER TABLE dbo.LichHen ADD MaNguoiThan INT NULL;
    ALTER TABLE dbo.LichHen ADD CONSTRAINT FK_LichHen_HoSoNguoiThan
        FOREIGN KEY (MaNguoiThan) REFERENCES dbo.HoSoNguoiThan(MaNguoiThan);
END
GO
IF COL_LENGTH(N'dbo.LichHen', N'DaNhac24Gio') IS NULL
    ALTER TABLE dbo.LichHen ADD DaNhac24Gio BIT NOT NULL CONSTRAINT DF_LichHen_DaNhac24Gio DEFAULT 0;
GO
IF COL_LENGTH(N'dbo.LichHen', N'DaNhac2Gio') IS NULL
    ALTER TABLE dbo.LichHen ADD DaNhac2Gio BIT NOT NULL CONSTRAINT DF_LichHen_DaNhac2Gio DEFAULT 0;
GO

-- 5. Bo sung cot nhac tai kham cho bang HoSoBenhAn
IF COL_LENGTH(N'dbo.HoSoBenhAn', N'DaNhacTaiKham') IS NULL
    ALTER TABLE dbo.HoSoBenhAn ADD DaNhacTaiKham BIT NOT NULL CONSTRAINT DF_HoSoBenhAn_DaNhacTaiKham DEFAULT 0;
GO

-- 6. Bang DanhGiaBacSi (FK -> BenhNhan)
IF OBJECT_ID(N'dbo.DanhGiaBacSi', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.DanhGiaBacSi (
        MaDanhGia INT IDENTITY(1,1) NOT NULL,
        MaLichHen INT NOT NULL,
        MaBacSi INT NOT NULL,
        MaBenhNhan INT NOT NULL,
        SoSao INT NOT NULL,
        NhanXet NVARCHAR(1000) NULL,
        NgayTao DATETIME2 NOT NULL CONSTRAINT DF_DanhGiaBacSi_NgayTao DEFAULT SYSUTCDATETIME(),
        CONSTRAINT PK_DanhGiaBacSi PRIMARY KEY (MaDanhGia),
        CONSTRAINT UX_DanhGiaBacSi_MaLichHen UNIQUE (MaLichHen),
        CONSTRAINT CK_DanhGiaBacSi_SoSao CHECK (SoSao BETWEEN 1 AND 5),
        CONSTRAINT FK_DanhGiaBacSi_LichHen FOREIGN KEY (MaLichHen) REFERENCES dbo.LichHen(MaLichHen),
        CONSTRAINT FK_DanhGiaBacSi_BacSi FOREIGN KEY (MaBacSi) REFERENCES dbo.BacSi(MaBacSi),
        CONSTRAINT FK_DanhGiaBacSi_BenhNhan FOREIGN KEY (MaBenhNhan) REFERENCES dbo.BenhNhan(MaBenhNhan)
    );
    CREATE INDEX IX_DanhGiaBacSi_MaBacSi ON dbo.DanhGiaBacSi(MaBacSi);
END
GO

-- 7. Bang LichSuLichHen (Nhat ky vong doi trang thai lich hen)
IF OBJECT_ID(N'dbo.LichSuLichHen', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.LichSuLichHen (
        MaNhatKy INT IDENTITY(1,1) NOT NULL,
        MaLichHen INT NOT NULL,
        HanhDong NVARCHAR(50) NOT NULL,
        TrangThaiCu NVARCHAR(30) NULL,
        TrangThaiMoi NVARCHAR(30) NOT NULL,
        MoTa NVARCHAR(500) NULL,
        NguoiThucHienId INT NULL,
        TenNguoiThucHien NVARCHAR(150) NULL,
        ThoiGian DATETIME2 NOT NULL CONSTRAINT DF_LichSuLichHen_ThoiGian DEFAULT SYSUTCDATETIME(),
        CONSTRAINT PK_LichSuLichHen PRIMARY KEY (MaNhatKy),
        CONSTRAINT FK_LichSuLichHen_LichHen FOREIGN KEY (MaLichHen) REFERENCES dbo.LichHen(MaLichHen),
        CONSTRAINT FK_LichSuLichHen_NguoiDung FOREIGN KEY (NguoiThucHienId) REFERENCES dbo.NguoiDung(MaNguoiDung)
    );
    CREATE INDEX IX_LichSuLichHen_MaLichHen ON dbo.LichSuLichHen(MaLichHen);
END
GO

-- 8. Go 3 cot rieng cua BenhNhan khoi bang NguoiDung
IF COL_LENGTH(N'dbo.NguoiDung', N'GioiTinh') IS NOT NULL
    ALTER TABLE dbo.NguoiDung DROP COLUMN GioiTinh;
IF COL_LENGTH(N'dbo.NguoiDung', N'NgaySinh') IS NOT NULL
    ALTER TABLE dbo.NguoiDung DROP COLUMN NgaySinh;
IF COL_LENGTH(N'dbo.NguoiDung', N'DiaChi') IS NOT NULL
    ALTER TABLE dbo.NguoiDung DROP COLUMN DiaChi;
GO
