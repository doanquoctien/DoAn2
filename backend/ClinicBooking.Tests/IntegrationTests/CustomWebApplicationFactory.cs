using ClinicBooking.Api.Data;
using ClinicBooking.Api.Models.Entities;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace ClinicBooking.Tests.IntegrationTests;

public class CustomWebApplicationFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    private readonly string _duong_dan_db;

    public CustomWebApplicationFactory()
    {
        _duong_dan_db = Path.Combine(Path.GetTempPath(), $"clinic_test_{Guid.NewGuid():N}.db");
    }

    protected override void ConfigureWebHost(IWebHostBuilder bo_xay_dung)
    {
        bo_xay_dung.UseEnvironment("Development");
        bo_xay_dung.ConfigureAppConfiguration((_, cau_hinh) =>
        {
            cau_hinh.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["ConnectionStrings:DefaultConnection"] = "Server=localhost;Database=TestIgnored;",
                ["Jwt:Key"] = "KhoaBiMatIntegrationTestToiThieu32KyTu_2026",
                ["Jwt:Issuer"] = "ClinicBooking.Api",
                ["Jwt:Audience"] = "ClinicBooking.Frontend",
                ["Jwt:ExpireMinutes"] = "60"
            });
        });

        bo_xay_dung.ConfigureServices(dich_vu =>
        {
            var danh_sach_xoa = dich_vu.Where(d =>
                d.ServiceType == typeof(DbContextOptions<ClinicDbContext>) ||
                d.ServiceType.FullName?.Contains("IDbContextOptionsConfiguration") == true).ToList();
            foreach (var muc in danh_sach_xoa)
            {
                dich_vu.Remove(muc);
            }

            dich_vu.AddDbContext<ClinicDbContext>(tuy_chon =>
            {
                tuy_chon.UseSqlite($"Data Source={_duong_dan_db};Default Timeout=5");
            });
        });
    }

    public async Task InitializeAsync()
    {
        using var pham_vi = Services.CreateScope();
        var ngu_canh = pham_vi.ServiceProvider.GetRequiredService<ClinicDbContext>();
        await ngu_canh.Database.EnsureCreatedAsync();

        if (!await ngu_canh.Roles.AnyAsync())
        {
            ngu_canh.Roles.AddRange(
                new Role { RoleName = "Patient", Description = "Bệnh nhân" },
                new Role { RoleName = "Receptionist", Description = "Lễ tân" },
                new Role { RoleName = "Doctor", Description = "Bác sĩ" },
                new Role { RoleName = "Admin", Description = "Quản trị viên" }
            );
            await ngu_canh.SaveChangesAsync();
        }

        if (!await ngu_canh.SystemConfigs.AnyAsync())
        {
            ngu_canh.SystemConfigs.AddRange(
                new SystemConfig { ConfigKey = "BR01_THOI_LUONG_CA", ConfigValue = "30", Description = "Thời lượng mặc định mỗi ca khám (phút)" },
                new SystemConfig { ConfigKey = "BR02_HAN_HUY_LICH_BN", ConfigValue = "2", Description = "Thời hạn tối thiểu trước giờ khám để Bệnh nhân tự hủy lịch (giờ)" },
                new SystemConfig { ConfigKey = "BR03_HAN_DOI_LICH_BN", ConfigValue = "4", Description = "Thời hạn tối thiểu trước giờ khám để Bệnh nhân tự đổi lịch (giờ)" },
                new SystemConfig { ConfigKey = "BR04_HAN_DE_XUAT_BS", ConfigValue = "12", Description = "Thời hạn tối thiểu trước giờ khám để Bác sĩ gửi đề xuất dời/hủy (giờ)" },
                new SystemConfig { ConfigKey = "BR05_HAN_XAC_NHAN_TAI_KHAM", ConfigValue = "48", Description = "Thời hạn tối đa Bệnh nhân xác nhận lịch tái khám Pending (giờ)" },
                new SystemConfig { ConfigKey = "BR06_HAN_THANH_TOAN_ONLINE", ConfigValue = "15", Description = "Thời hạn chờ hoàn tất thanh toán online (phút)" },
                new SystemConfig { ConfigKey = "BR07_HAN_CHECKIN_NOSHOW", ConfigValue = "30", Description = "Số phút sau giờ bắt đầu ca tự động đánh dấu NoShow" },
                new SystemConfig { ConfigKey = "BR08_HAN_HOAN_TAC_CHECKIN", ConfigValue = "5", Description = "Thời hạn Lễ tân được hoàn tác Check-in QR (phút)" },
                new SystemConfig { ConfigKey = "BR09_MOC_NHAC_LICH", ConfigValue = "24,2", Description = "Các mốc gửi email nhắc lịch trước giờ khám (giờ)" },
                new SystemConfig { ConfigKey = "BR10_CHU_KY", ConfigValue = "5", Description = "Chu kỳ chạy Bộ định thời hệ thống UC-16 (phút)" }
            );
            await ngu_canh.SaveChangesAsync();
        }

        if (!await ngu_canh.Users.AnyAsync(u => u.Email == "letan1@clinic.local"))
        {
            var vai_tro_lt = await ngu_canh.Roles.FirstAsync(r => r.RoleName == "Receptionist");
            ngu_canh.Users.Add(new User
            {
                RoleId = vai_tro_lt.RoleId,
                FullName = "Nguyễn Thị Lan (Lễ tân)",
                Email = "letan1@clinic.local",
                PhoneNumber = "0909100200",
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("Password@123"),
                IsActive = true,
                Staff = new Staff
                {
                    EmployeeCode = "NV_LT01",
                    Receptionist = new Receptionist { ReceptionDesk = "Quầy 1 - Tầng 1" }
                }
            });
            await ngu_canh.SaveChangesAsync();
        }
    }

    public new Task DisposeAsync()
    {
        SqliteConnection.ClearAllPools();
        if (File.Exists(_duong_dan_db))
        {
            File.Delete(_duong_dan_db);
        }
        return Task.CompletedTask;
    }
}
