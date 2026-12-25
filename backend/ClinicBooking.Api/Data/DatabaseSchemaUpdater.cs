using System.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Storage;

namespace ClinicBooking.Api.Data;

/// <summary>
/// Tu dong bo sung va dong bo cau truc CSDL 18 bang theo Class Diagram moi (idempotent, an toan du lieu cu).
/// </summary>
public static class DatabaseSchemaUpdater
{
    public static async Task dam_bao_cau_truc_moi_async(IServiceProvider dich_vu)
    {
        using var pham_vi = dich_vu.CreateScope();
        var ngu_canh = pham_vi.ServiceProvider.GetService<ClinicDbContext>()
            ?? throw new InvalidOperationException("Chưa cấu hình chuỗi kết nối CSDL (ConnectionStrings__DefaultConnection hoặc DATABASE_URL).");

        if (ngu_canh.Database.IsNpgsql())
        {
            if (!await ngu_canh.Database.CanConnectAsync())
            {
                await ngu_canh.Database.EnsureCreatedAsync();
                return;
            }

            bool bang_vai_tro_ton_tai_pg = await kiem_tra_bang_ton_tai_postgres_async(ngu_canh, "VaiTro");
            if (!bang_vai_tro_ton_tai_pg)
            {
                var bo_tao_csdl = ngu_canh.GetService<IRelationalDatabaseCreator>();
                await bo_tao_csdl.CreateTablesAsync();
            }
            return;
        }

        if (!ngu_canh.Database.IsSqlServer())
        {
            return;
        }

        if (!await ngu_canh.Database.CanConnectAsync())
        {
            await ngu_canh.Database.EnsureCreatedAsync();
            return;
        }

        bool bang_vai_tro_ton_tai = await kiem_tra_bang_ton_tai_async(ngu_canh, "dbo.VaiTro");
        if (!bang_vai_tro_ton_tai)
        {
            var bo_tao_csdl = ngu_canh.GetService<IRelationalDatabaseCreator>();
            await bo_tao_csdl.CreateTablesAsync();
            return;
        }

        string[] cac_lenh_sql =
        [
            // 1. Bo sung vai tro Receptionist vao VaiTro
            """
            IF NOT EXISTS (SELECT 1 FROM dbo.VaiTro WHERE TenVaiTro = N'Receptionist')
            BEGIN
                INSERT INTO dbo.VaiTro (TenVaiTro, MoTa)
                VALUES (N'Receptionist', N'Lễ tân tiếp đón và thu phí tại quầy');
            END
            """,
            // 2. Chuan hoa va khu trung SoDienThoai truoc khi tao Unique Index co loc
            """
            UPDATE dbo.NguoiDung
            SET SoDienThoai = NULL
            WHERE SoDienThoai IS NOT NULL AND LTRIM(RTRIM(SoDienThoai)) = N'';

            WITH TrungSdt AS (
                SELECT MaNguoiDung, SoDienThoai,
                       ROW_NUMBER() OVER (PARTITION BY SoDienThoai ORDER BY MaNguoiDung) AS rn
                FROM dbo.NguoiDung
                WHERE SoDienThoai IS NOT NULL
            )
            UPDATE TrungSdt
            SET SoDienThoai = N'0909' + RIGHT(N'000000' + CAST(MaNguoiDung AS NVARCHAR(10)), 6)
            WHERE rn > 1;

            IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_NguoiDung_SoDienThoai' AND object_id = OBJECT_ID(N'dbo.NguoiDung'))
            BEGIN
                CREATE UNIQUE INDEX UX_NguoiDung_SoDienThoai
                ON dbo.NguoiDung(SoDienThoai)
                WHERE SoDienThoai IS NOT NULL;
            END
            """,
            // 3. Bo sung cot TienSuBenh vao BenhNhan
            """
            IF COL_LENGTH(N'dbo.BenhNhan', N'TienSuBenh') IS NULL
                ALTER TABLE dbo.BenhNhan ADD TienSuBenh NVARCHAR(1000) NULL;
            """,
            // 4. Tao bang NhanVien (TPT chung cho QuanTriVien, BacSi, LeTan) va nap du lieu cu
            """
            IF OBJECT_ID(N'dbo.NhanVien', N'U') IS NULL
            BEGIN
                CREATE TABLE dbo.NhanVien (
                    MaNguoiDung INT NOT NULL,
                    MaNhanVien NVARCHAR(30) NOT NULL,
                    NgayVaoLam DATE NOT NULL CONSTRAINT DF_NhanVien_NgayVaoLam DEFAULT CAST(SYSUTCDATETIME() AS DATE),
                    NgayTao DATETIME2 NOT NULL CONSTRAINT DF_NhanVien_NgayTao DEFAULT SYSUTCDATETIME(),
                    NgayCapNhat DATETIME2 NOT NULL CONSTRAINT DF_NhanVien_NgayCapNhat DEFAULT SYSUTCDATETIME(),
                    CONSTRAINT PK_NhanVien PRIMARY KEY (MaNguoiDung),
                    CONSTRAINT UX_NhanVien_MaNhanVien UNIQUE (MaNhanVien),
                    CONSTRAINT FK_NhanVien_NguoiDung FOREIGN KEY (MaNguoiDung) REFERENCES dbo.NguoiDung(MaNguoiDung)
                );
            END
            """,
            """
            INSERT INTO dbo.NhanVien (MaNguoiDung, MaNhanVien, NgayVaoLam, NgayTao, NgayCapNhat)
            SELECT u.MaNguoiDung,
                   N'NV' + RIGHT(N'000' + CAST(u.MaNguoiDung AS NVARCHAR(10)), 4),
                   CAST(u.NgayTao AS DATE),
                   u.NgayTao,
                   u.NgayCapNhat
            FROM dbo.NguoiDung u
            INNER JOIN dbo.VaiTro v ON v.MaVaiTro = u.MaVaiTro
            WHERE v.TenVaiTro IN (N'Admin', N'Doctor', N'Receptionist')
              AND NOT EXISTS (SELECT 1 FROM dbo.NhanVien nv WHERE nv.MaNguoiDung = u.MaNguoiDung);
            """,
            // 5. Tao bang LeTan va bo sung NgayBoNhiem + FK -> NhanVien cho QuanTriVien & BacSi
            """
            IF OBJECT_ID(N'dbo.LeTan', N'U') IS NULL
            BEGIN
                CREATE TABLE dbo.LeTan (
                    MaLeTan INT NOT NULL,
                    QuayTiepDon NVARCHAR(100) NULL,
                    NgayTao DATETIME2 NOT NULL CONSTRAINT DF_LeTan_NgayTao DEFAULT SYSUTCDATETIME(),
                    NgayCapNhat DATETIME2 NOT NULL CONSTRAINT DF_LeTan_NgayCapNhat DEFAULT SYSUTCDATETIME(),
                    CONSTRAINT PK_LeTan PRIMARY KEY (MaLeTan),
                    CONSTRAINT FK_LeTan_NhanVien FOREIGN KEY (MaLeTan) REFERENCES dbo.NhanVien(MaNguoiDung)
                );
            END
            """,
            """
            IF COL_LENGTH(N'dbo.QuanTriVien', N'NgayBoNhiem') IS NULL
                ALTER TABLE dbo.QuanTriVien ADD NgayBoNhiem DATE NULL;

            IF OBJECT_ID(N'dbo.FK_QuanTriVien_NhanVien', N'F') IS NULL
            BEGIN
                IF OBJECT_ID(N'dbo.FK_QuanTriVien_NguoiDung', N'F') IS NOT NULL
                    ALTER TABLE dbo.QuanTriVien DROP CONSTRAINT FK_QuanTriVien_NguoiDung;
                ALTER TABLE dbo.QuanTriVien ADD CONSTRAINT FK_QuanTriVien_NhanVien
                    FOREIGN KEY (MaQuanTriVien) REFERENCES dbo.NhanVien(MaNguoiDung);
            END
            """,
            """
            IF COL_LENGTH(N'dbo.BacSi', N'DiemDanhGiaTB') IS NULL
                ALTER TABLE dbo.BacSi ADD DiemDanhGiaTB DECIMAL(3,2) NOT NULL CONSTRAINT DF_BacSi_DiemDanhGiaTB DEFAULT 0;

            IF OBJECT_ID(N'dbo.FK_BacSi_NhanVien', N'F') IS NULL
            BEGIN
                IF OBJECT_ID(N'dbo.FK_BacSi_NguoiDung', N'F') IS NOT NULL
                    ALTER TABLE dbo.BacSi DROP CONSTRAINT FK_BacSi_NguoiDung;
                ALTER TABLE dbo.BacSi ADD CONSTRAINT FK_BacSi_NhanVien
                    FOREIGN KEY (MaNguoiDung) REFERENCES dbo.NhanVien(MaNguoiDung);
            END
            """,
            // 6. Cap nhat DiemDanhGiaTB tu du lieu DanhGiaBacSi hien co
            """
            UPDATE b
            SET DiemDanhGiaTB = ISNULL((
                SELECT CAST(ROUND(AVG(CAST(d.SoSao AS FLOAT)), 2) AS DECIMAL(3,2))
                FROM dbo.DanhGiaBacSi d
                WHERE d.MaBacSi = b.MaBacSi
            ), 0)
            FROM dbo.BacSi b;
            """,
            // 7. Tao bang CauHinhHeThong va nap du 10 tham so BR01-BR10
            """
            IF OBJECT_ID(N'dbo.CauHinhHeThong', N'U') IS NULL
            BEGIN
                CREATE TABLE dbo.CauHinhHeThong (
                    MaThamSo NVARCHAR(60) NOT NULL,
                    GiaTri NVARCHAR(200) NOT NULL,
                    MoTa NVARCHAR(500) NULL,
                    NgayCapNhat DATETIME2 NOT NULL CONSTRAINT DF_CauHinhHeThong_NgayCapNhat DEFAULT SYSUTCDATETIME(),
                    CONSTRAINT PK_CauHinhHeThong PRIMARY KEY (MaThamSo)
                );
            END
            """,
            """
            MERGE dbo.CauHinhHeThong AS target
            USING (VALUES
                (N'BR01_THOI_LUONG_CA', N'30', N'Thời lượng mỗi ca khám (phút)'),
                (N'BR02_HAN_HUY_LICH_BN', N'2', N'Số giờ tối thiểu trước giờ khám bệnh nhân được tự hủy'),
                (N'BR03_HAN_DOI_LICH_BN', N'4', N'Số giờ tối thiểu trước giờ khám bệnh nhân được tự dời lịch'),
                (N'BR04_HAN_DE_XUAT_BS', N'12', N'Số giờ tối thiểu trước giờ khám bác sĩ gửi đề xuất dời/hủy'),
                (N'BR05_HAN_XAC_NHAN_TAI_KHAM', N'48', N'Thời hạn bệnh nhân xác nhận lịch tái khám Pending (giờ)'),
                (N'BR06_HAN_THANH_TOAN_ONLINE', N'15', N'Thời hạn hoàn tất thanh toán online sau khi đặt lịch (phút)'),
                (N'BR07_HAN_CHECKIN_NOSHOW', N'30', N'Số phút quá giờ bắt đầu ca chưa check-in thì đánh dấu NoShow'),
                (N'BR08_HAN_HOAN_TAC_CHECKIN', N'5', N'Thời hạn Lễ tân được hoàn tác tiếp đón (phút)'),
                (N'BR09_MOC_NHAC_LICH', N'24,2', N'Các mốc gửi email nhắc lịch trước giờ khám (giờ)'),
                (N'BR10_CHU_KY', N'5', N'Chu kỳ chạy Bộ định thời Hệ thống UC-16 (phút)')
            ) AS src(MaThamSo, GiaTri, MoTa)
            ON target.MaThamSo = src.MaThamSo
            WHEN NOT MATCHED THEN
                INSERT (MaThamSo, GiaTri, MoTa) VALUES (src.MaThamSo, src.GiaTri, src.MoTa);
            """,
            // 8. Tao bang MauLichDinhKy va mo rong CaLamViec
            """
            IF OBJECT_ID(N'dbo.MauLichDinhKy', N'U') IS NULL
            BEGIN
                CREATE TABLE dbo.MauLichDinhKy (
                    MaMauLich INT IDENTITY(1,1) NOT NULL,
                    MaBacSi INT NOT NULL,
                    LoaiDangKy NVARCHAR(30) NOT NULL CONSTRAINT DF_MauLichDinhKy_LoaiDangKy DEFAULT N'LichRanh',
                    ThuTrongTuan INT NOT NULL,
                    GioBatDau TIME(0) NOT NULL,
                    GioKetThuc TIME(0) NOT NULL,
                    ThoiLuongPhut INT NOT NULL CONSTRAINT DF_MauLichDinhKy_ThoiLuongPhut DEFAULT 30,
                    DangApDung BIT NOT NULL CONSTRAINT DF_MauLichDinhKy_DangApDung DEFAULT 0,
                    GhiChu NVARCHAR(500) NULL,
                    NgayTao DATETIME2 NOT NULL CONSTRAINT DF_MauLichDinhKy_NgayTao DEFAULT SYSUTCDATETIME(),
                    NgayCapNhat DATETIME2 NOT NULL CONSTRAINT DF_MauLichDinhKy_NgayCapNhat DEFAULT SYSUTCDATETIME(),
                    CONSTRAINT PK_MauLichDinhKy PRIMARY KEY (MaMauLich),
                    CONSTRAINT CK_MauLichDinhKy_Thu CHECK (ThuTrongTuan BETWEEN 2 AND 8),
                    CONSTRAINT CK_MauLichDinhKy_Gio CHECK (GioKetThuc > GioBatDau),
                    CONSTRAINT FK_MauLichDinhKy_BacSi FOREIGN KEY (MaBacSi) REFERENCES dbo.BacSi(MaBacSi)
                );
                CREATE INDEX IX_MauLichDinhKy_MaBacSi ON dbo.MauLichDinhKy(MaBacSi);
            END
            """,
            """
            IF COL_LENGTH(N'dbo.CaLamViec', N'MaMauLich') IS NULL
            BEGIN
                ALTER TABLE dbo.CaLamViec ADD MaMauLich INT NULL;
                ALTER TABLE dbo.CaLamViec ADD CONSTRAINT FK_CaLamViec_MauLichDinhKy
                    FOREIGN KEY (MaMauLich) REFERENCES dbo.MauLichDinhKy(MaMauLich);
            END
            IF COL_LENGTH(N'dbo.CaLamViec', N'ThoiLuongPhut') IS NULL
                ALTER TABLE dbo.CaLamViec ADD ThoiLuongPhut INT NOT NULL CONSTRAINT DF_CaLamViec_ThoiLuongPhut DEFAULT 30;
            IF COL_LENGTH(N'dbo.CaLamViec', N'ThoiDiemBatDau') IS NULL
                ALTER TABLE dbo.CaLamViec ADD ThoiDiemBatDau DATETIME2 NULL;
            IF COL_LENGTH(N'dbo.CaLamViec', N'ThoiDiemKetThuc') IS NULL
                ALTER TABLE dbo.CaLamViec ADD ThoiDiemKetThuc DATETIME2 NULL;
            """,
            """
            UPDATE dbo.CaLamViec
            SET ThoiDiemBatDau = CAST(CAST(NgayLamViec AS DATETIME) + CAST(GioBatDau AS DATETIME) AS DATETIME2),
                ThoiDiemKetThuc = CAST(CAST(NgayLamViec AS DATETIME) + CAST(GioKetThuc AS DATETIME) AS DATETIME2)
            WHERE ThoiDiemBatDau IS NULL OR ThoiDiemKetThuc IS NULL;
            """,
            // 9. Mo rong LichHen (MaLichHenGoc + TrangThai Expired)
            """
            IF COL_LENGTH(N'dbo.LichHen', N'MaLichHenGoc') IS NULL
            BEGIN
                ALTER TABLE dbo.LichHen ADD MaLichHenGoc INT NULL;
                ALTER TABLE dbo.LichHen ADD CONSTRAINT FK_LichHen_LichHenGoc
                    FOREIGN KEY (MaLichHenGoc) REFERENCES dbo.LichHen(MaLichHen);
            END

            IF OBJECT_ID(N'dbo.CK_LichHen_TrangThai', N'C') IS NOT NULL
                ALTER TABLE dbo.LichHen DROP CONSTRAINT CK_LichHen_TrangThai;

            ALTER TABLE dbo.LichHen ADD CONSTRAINT CK_LichHen_TrangThai
                CHECK (TrangThai IN (N'Pending', N'Confirmed', N'CheckedIn', N'Completed', N'Cancelled', N'NoShow', N'Expired'));
            """,
            // 10. Tao bang HoaDon & ThanhToan va sinh HoaDon cho LichHen cu
            """
            IF OBJECT_ID(N'dbo.HoaDon', N'U') IS NULL
            BEGIN
                CREATE TABLE dbo.HoaDon (
                    MaHoaDon INT IDENTITY(1,1) NOT NULL,
                    MaLichHen INT NOT NULL,
                    TongTien DECIMAL(18,2) NOT NULL,
                    TrangThai NVARCHAR(30) NOT NULL CONSTRAINT DF_HoaDon_TrangThai DEFAULT N'Unpaid',
                    YeuCauThanhToanOnline BIT NOT NULL CONSTRAINT DF_HoaDon_YeuCauOnline DEFAULT 0,
                    HanThanhToanOnline DATETIME2 NULL,
                    NgayTao DATETIME2 NOT NULL CONSTRAINT DF_HoaDon_NgayTao DEFAULT SYSUTCDATETIME(),
                    NgayCapNhat DATETIME2 NOT NULL CONSTRAINT DF_HoaDon_NgayCapNhat DEFAULT SYSUTCDATETIME(),
                    CONSTRAINT PK_HoaDon PRIMARY KEY (MaHoaDon),
                    CONSTRAINT UX_HoaDon_MaLichHen UNIQUE (MaLichHen),
                    CONSTRAINT CK_HoaDon_TongTien CHECK (TongTien >= 0),
                    CONSTRAINT CK_HoaDon_TrangThai CHECK (TrangThai IN (N'Unpaid', N'Paid', N'Refunded', N'Cancelled')),
                    CONSTRAINT FK_HoaDon_LichHen FOREIGN KEY (MaLichHen) REFERENCES dbo.LichHen(MaLichHen)
                );
            END

            IF OBJECT_ID(N'dbo.ThanhToan', N'U') IS NULL
            BEGIN
                CREATE TABLE dbo.ThanhToan (
                    MaThanhToan INT IDENTITY(1,1) NOT NULL,
                    MaHoaDon INT NOT NULL,
                    SoTien DECIMAL(18,2) NOT NULL,
                    PhuongThuc NVARCHAR(30) NOT NULL,
                    MaGiaoDichNgoai NVARCHAR(100) NULL,
                    ThanhCong BIT NOT NULL CONSTRAINT DF_ThanhToan_ThanhCong DEFAULT 1,
                    ThoiGian DATETIME2 NOT NULL CONSTRAINT DF_ThanhToan_ThoiGian DEFAULT SYSUTCDATETIME(),
                    CONSTRAINT PK_ThanhToan PRIMARY KEY (MaThanhToan),
                    CONSTRAINT CK_ThanhToan_SoTien CHECK (SoTien >= 0),
                    CONSTRAINT CK_ThanhToan_PhuongThuc CHECK (PhuongThuc IN (N'Cash', N'VNPay', N'VietQR')),
                    CONSTRAINT FK_ThanhToan_HoaDon FOREIGN KEY (MaHoaDon) REFERENCES dbo.HoaDon(MaHoaDon)
                );
                CREATE INDEX IX_ThanhToan_MaHoaDon ON dbo.ThanhToan(MaHoaDon);
            END
            """,
            """
            INSERT INTO dbo.HoaDon (MaLichHen, TongTien, TrangThai, NgayTao, NgayCapNhat)
            SELECT l.MaLichHen,
                   l.PhiKham,
                   CASE
                       WHEN l.TrangThai = N'Completed' THEN N'Paid'
                       WHEN l.TrangThai = N'Cancelled' THEN N'Cancelled'
                       ELSE N'Unpaid'
                   END,
                   l.NgayTao,
                   l.NgayCapNhat
            FROM dbo.LichHen l
            WHERE NOT EXISTS (SELECT 1 FROM dbo.HoaDon h WHERE h.MaLichHen = l.MaLichHen);
            """,
            """
            INSERT INTO dbo.ThanhToan (MaHoaDon, SoTien, PhuongThuc, MaGiaoDichNgoai, ThanhCong, ThoiGian)
            SELECT h.MaHoaDon, h.TongTien, N'Cash', NULL, 1, h.NgayCapNhat
            FROM dbo.HoaDon h
            WHERE h.TrangThai = N'Paid'
              AND NOT EXISTS (SELECT 1 FROM dbo.ThanhToan t WHERE t.MaHoaDon = h.MaHoaDon);
            """,
            // 11. Tao tai khoan Le tan mau neu he thong chua co Le tan
            """
            DECLARE @RoleRec INT = (SELECT MaVaiTro FROM dbo.VaiTro WHERE TenVaiTro = N'Receptionist');
            IF @RoleRec IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.LeTan)
            BEGIN
                IF NOT EXISTS (SELECT 1 FROM dbo.NguoiDung WHERE Email = N'letan1@clinic.local')
                BEGIN
                    INSERT INTO dbo.NguoiDung (MaVaiTro, HoTen, Email, MatKhauMaHoa, SoDienThoai, DangHoatDong)
                    VALUES (@RoleRec, N'Lê Thị Mai (Lễ tân)', N'letan1@clinic.local',
                            N'$2a$11$VnRseyNtsapLiJ.BfRTw6uJnR5YVK7AmINiy0t3wkpkcJ46aylSGy',
                            N'0908111222', 1);
                END

                DECLARE @Uid INT = (SELECT MaNguoiDung FROM dbo.NguoiDung WHERE Email = N'letan1@clinic.local');
                IF @Uid IS NOT NULL
                BEGIN
                    IF NOT EXISTS (SELECT 1 FROM dbo.NhanVien WHERE MaNguoiDung = @Uid)
                    BEGIN
                        INSERT INTO dbo.NhanVien (MaNguoiDung, MaNhanVien, NgayVaoLam)
                        VALUES (@Uid, N'NV_LT01', CAST(SYSUTCDATETIME() AS DATE));
                    END
                    INSERT INTO dbo.LeTan (MaLeTan, QuayTiepDon)
                    VALUES (@Uid, N'Quầy tiếp đón 01');
                END
            END
            """
        ];

        foreach (string lenh in cac_lenh_sql)
        {
            await ngu_canh.Database.ExecuteSqlRawAsync(lenh);
        }
    }

    private static async Task<bool> kiem_tra_bang_ton_tai_postgres_async(ClinicDbContext ngu_canh, string ten_bang)
    {
        var ket_noi = ngu_canh.Database.GetDbConnection();
        bool tu_mo_ket_noi = ket_noi.State != ConnectionState.Open;
        if (tu_mo_ket_noi)
        {
            await ket_noi.OpenAsync();
        }

        try
        {
            await using var lenh = ket_noi.CreateCommand();
            lenh.CommandText = "SELECT CASE WHEN to_regclass(@ten_bang_day_du) IS NULL THEN 0 ELSE 1 END";
            var tham_so = lenh.CreateParameter();
            tham_so.ParameterName = "@ten_bang_day_du";
            tham_so.Value = $"public.\"{ten_bang}\"";
            lenh.Parameters.Add(tham_so);

            object? ket_qua = await lenh.ExecuteScalarAsync();
            return Convert.ToInt32(ket_qua) == 1;
        }
        finally
        {
            if (tu_mo_ket_noi)
            {
                await ket_noi.CloseAsync();
            }
        }
    }

    private static async Task<bool> kiem_tra_bang_ton_tai_async(ClinicDbContext ngu_canh, string ten_bang)
    {
        var ket_noi = ngu_canh.Database.GetDbConnection();
        bool tu_mo_ket_noi = ket_noi.State != ConnectionState.Open;
        if (tu_mo_ket_noi)
        {
            await ket_noi.OpenAsync();
        }

        try
        {
            await using var lenh = ket_noi.CreateCommand();
            lenh.CommandText = "SELECT CASE WHEN OBJECT_ID(@ten_bang, N'U') IS NULL THEN 0 ELSE 1 END";
            var tham_so = lenh.CreateParameter();
            tham_so.ParameterName = "@ten_bang";
            tham_so.Value = ten_bang;
            lenh.Parameters.Add(tham_so);

            object? ket_qua = await lenh.ExecuteScalarAsync();
            return Convert.ToInt32(ket_qua) == 1;
        }
        finally
        {
            if (tu_mo_ket_noi)
            {
                await ket_noi.CloseAsync();
            }
        }
    }
}