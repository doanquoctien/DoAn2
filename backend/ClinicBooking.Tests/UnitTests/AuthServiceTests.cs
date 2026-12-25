using ClinicBooking.Api.Helpers;
using ClinicBooking.Api.Models.Dtos;
using ClinicBooking.Api.Models.Entities;
using ClinicBooking.Api.Repositories.Interfaces;
using ClinicBooking.Api.Services;
using Microsoft.Extensions.Configuration;
using Moq;

namespace ClinicBooking.Tests.UnitTests;

public class AuthServiceTests
{
    private readonly Mock<IUserRepository> _kho_nguoi_dung_gia = new();

    private AuthService tao_dich_vu()
    {
        var cau_hinh = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Jwt:Key"] = "KhoaBiMatTestToiThieu32KyTu_ClinicBooking2026",
                ["Jwt:Issuer"] = "ClinicBooking.Api",
                ["Jwt:Audience"] = "ClinicBooking.Frontend",
                ["Jwt:ExpireMinutes"] = "60"
            })
            .Build();

        return new AuthService(_kho_nguoi_dung_gia.Object, new JwtHelper(cau_hinh));
    }

    [Fact]
    public async Task dang_ky_email_da_ton_tai_thi_bao_loi_409()
    {
        _kho_nguoi_dung_gia.Setup(k => k.kiem_tra_email_ton_tai_async("test@example.com"))
            .ReturnsAsync(true);

        var dich_vu = tao_dich_vu();
        var ngoai_le = await Assert.ThrowsAsync<NghiepVuException>(() =>
            dich_vu.dang_ky_async(new RegisterRequest
            {
                FullName = "Nguyễn Văn A",
                PhoneNumber = "0909123456",
                Email = "test@example.com",
                Password = "Password@123"
            }));

        Assert.Equal(409, ngoai_le.MaTrangThai);
    }

    [Fact]
    public async Task dang_nhap_tai_khoan_bi_khoa_thi_bi_tu_choi()
    {
        var nguoi_dung = new User
        {
            UserId = 1,
            Email = "locked@example.com",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword("Password@123"),
            IsActive = false,
            Role = new Role { RoleName = "Patient" }
        };

        _kho_nguoi_dung_gia.Setup(k => k.lay_theo_dinh_danh_async("locked@example.com"))
            .ReturnsAsync(nguoi_dung);

        var dich_vu = tao_dich_vu();

        await Assert.ThrowsAsync<KhongCoQuyenException>(() =>
            dich_vu.dang_nhap_async(new LoginRequest
            {
                Email = "locked@example.com",
                Password = "Password@123"
            }));
    }
}
