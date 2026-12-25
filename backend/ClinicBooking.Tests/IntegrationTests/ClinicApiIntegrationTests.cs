using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text;
using System.Text.Json;
using ClinicBooking.Api.Data;
using ClinicBooking.Api.Helpers;
using ClinicBooking.Api.Models.Dtos;
using ClinicBooking.Api.Models.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;

namespace ClinicBooking.Tests.IntegrationTests;

public class ClinicApiIntegrationTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly CustomWebApplicationFactory _nha_may;
    private readonly HttpClient _khach_http;
    private static readonly JsonSerializerOptions TUY_CHON_JSON = new()
    {
        PropertyNameCaseInsensitive = true
    };

    public ClinicApiIntegrationTests(CustomWebApplicationFactory nha_may)
    {
        _nha_may = nha_may;
        _khach_http = nha_may.CreateClient();
    }

    private async Task<(int ma_bac_si, int ma_khung_gio_hom_nay, int ma_khung_gio_tuong_lai, string email_bac_si)> khoi_tao_du_lieu_kham_async()
    {
        using var pham_vi = _nha_may.Services.CreateScope();
        var ngu_canh = pham_vi.ServiceProvider.GetRequiredService<ClinicDbContext>();

        var vai_tro_bs = await ngu_canh.Roles.FirstAsync(r => r.RoleName == "Doctor");
        var chuyen_khoa = new Specialty { SpecialtyName = $"Tim mạch {Guid.NewGuid():N}" };
        ngu_canh.Specialties.Add(chuyen_khoa);
        await ngu_canh.SaveChangesAsync();

        string email_bs = $"bs.{Guid.NewGuid():N}@clinic.local";
        var tai_khoan_bs = new User
        {
            RoleId = vai_tro_bs.RoleId,
            FullName = "BS. Nguyễn Minh Tâm",
            Email = email_bs,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword("Password@123"),
            IsActive = true
        };
        ngu_canh.Users.Add(tai_khoan_bs);
        await ngu_canh.SaveChangesAsync();

        var bac_si = new Doctor
        {
            UserId = tai_khoan_bs.UserId,
            SpecialtyId = chuyen_khoa.SpecialtyId,
            Title = "ThS.BS",
            ClinicRoom = "P.101",
            ConsultationFee = 200000,
            ExperienceYears = 8,
            IsActive = true
        };
        ngu_canh.Doctors.Add(bac_si);
        await ngu_canh.SaveChangesAsync();

        DateTime gio_vn = ThoiGianHelper.lay_gio_viet_nam_hien_tai();
        DateOnly hom_nay = DateOnly.FromDateTime(gio_vn);
        DateOnly ngay_mai = hom_nay.AddDays(2);

        // Khung gio hom nay (luon o tuong lai trong ngay hoac dung 23:00 de test check-in hom nay)
        var khung_hom_nay = new Schedule
        {
            DoctorId = bac_si.DoctorId,
            WorkDate = hom_nay,
            StartTime = new TimeOnly(23, 0),
            EndTime = new TimeOnly(23, 30),
            IsAvailable = true
        };
        var khung_tuong_lai = new Schedule
        {
            DoctorId = bac_si.DoctorId,
            WorkDate = ngay_mai,
            StartTime = new TimeOnly(9, 0),
            EndTime = new TimeOnly(9, 30),
            IsAvailable = true
        };
        ngu_canh.Schedules.AddRange(khung_hom_nay, khung_tuong_lai);
        await ngu_canh.SaveChangesAsync();

        return (bac_si.DoctorId, khung_hom_nay.ScheduleId, khung_tuong_lai.ScheduleId, email_bs);
    }

    private async Task<string> dang_ky_va_lay_token_async(string email)
    {
        string so_ngau_nhien = $"09{Random.Shared.Next(10000000, 99999999)}";
        var phan_hoi = await _khach_http.PostAsJsonAsync("/api/auth/register", new RegisterRequest
        {
            FullName = "Bệnh nhân Test",
            Email = email,
            Password = "Password@123",
            PhoneNumber = so_ngau_nhien
        });
        phan_hoi.EnsureSuccessStatusCode();
        var noi_dung = await phan_hoi.Content.ReadFromJsonAsync<ApiResponse<AuthResponse>>(TUY_CHON_JSON);
        return noi_dung!.Data!.AccessToken;
    }

    [Fact]
    public async Task tc01_dang_ky_email_da_ton_tai_tra_409()
    {
        string email = $"trung.{Guid.NewGuid():N}@example.com";
        await dang_ky_va_lay_token_async(email);

        var phan_hoi = await _khach_http.PostAsJsonAsync("/api/auth/register", new RegisterRequest
        {
            FullName = "Người thứ 2",
            PhoneNumber = $"09{Random.Shared.Next(10000000, 99999999)}",
            Email = email,
            Password = "Password@123"
        });

        Assert.Equal(HttpStatusCode.Conflict, phan_hoi.StatusCode);
    }

    [Fact]
    public async Task tc02_dang_nhap_sai_mat_khau_tra_401()
    {
        string email = $"login.{Guid.NewGuid():N}@example.com";
        await dang_ky_va_lay_token_async(email);

        var phan_hoi = await _khach_http.PostAsJsonAsync("/api/auth/login", new LoginRequest
        {
            Email = email,
            Password = "SaiMatKhau123"
        });

        Assert.Equal(HttpStatusCode.Unauthorized, phan_hoi.StatusCode);
    }

    [Fact]
    public async Task tc03_va_tc04_dat_lich_va_chong_dat_trung_cung_luc()
    {
        var (_, _, ma_khung_gio, _) = await khoi_tao_du_lieu_kham_async();
        string token_1 = await dang_ky_va_lay_token_async($"bn1.{Guid.NewGuid():N}@example.com");
        string token_2 = await dang_ky_va_lay_token_async($"bn2.{Guid.NewGuid():N}@example.com");

        var khach_1 = _nha_may.CreateClient();
        khach_1.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token_1);
        var khach_2 = _nha_may.CreateClient();
        khach_2.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token_2);

        var tac_vu_1 = khach_1.PostAsJsonAsync("/api/appointments", new CreateAppointmentRequest { ScheduleId = ma_khung_gio });
        var tac_vu_2 = khach_2.PostAsJsonAsync("/api/appointments", new CreateAppointmentRequest { ScheduleId = ma_khung_gio });

        var ket_qua = await Task.WhenAll(tac_vu_1, tac_vu_2);
        var danh_sach_ma = ket_qua.Select(r => r.StatusCode).ToList();

        Assert.Contains(HttpStatusCode.Created, danh_sach_ma);
        Assert.Contains(HttpStatusCode.Conflict, danh_sach_ma);
    }

    [Fact]
    public async Task tc07_tc08_tc13_check_in_qr_va_luu_benh_an()
    {
        var (_, _, ma_khung_gio_tuong_lai, email_bs) = await khoi_tao_du_lieu_kham_async();
        string token_bn = await dang_ky_va_lay_token_async($"bn.checkin.{Guid.NewGuid():N}@example.com");

        var khach_bn = _nha_may.CreateClient();
        khach_bn.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token_bn);

        // Dat lich o tuong lai de test khong bi anh huong boi thoi diem trong ngay
        var phan_hoi_dat = await khach_bn.PostAsJsonAsync("/api/appointments", new CreateAppointmentRequest
        {
            ScheduleId = ma_khung_gio_tuong_lai,
            Symptom = "Đau đầu nhẹ"
        });
        Assert.Equal(HttpStatusCode.Created, phan_hoi_dat.StatusCode);
        var lich_hen = (await phan_hoi_dat.Content.ReadFromJsonAsync<ApiResponse<AppointmentDto>>(TUY_CHON_JSON))!.Data!;
        Assert.False(string.IsNullOrWhiteSpace(lich_hen.QRCode));

        // Chuyen ca kham sang hom nay de kiem tra check-in QR hop le trong ngay
        using (var pham_vi = _nha_may.Services.CreateScope())
        {
            var ngu_canh = pham_vi.ServiceProvider.GetRequiredService<ClinicDbContext>();
            var ca = await ngu_canh.Schedules.FirstAsync(s => s.ScheduleId == ma_khung_gio_tuong_lai);
            ca.WorkDate = ThoiGianHelper.lay_ngay_viet_nam_hien_tai();
            await ngu_canh.SaveChangesAsync();
        }

        // Dang nhap bac si & le tan
        var phan_hoi_bs = await _khach_http.PostAsJsonAsync("/api/auth/login", new LoginRequest
        {
            Email = email_bs,
            Password = "Password@123"
        });
        string token_bs = (await phan_hoi_bs.Content.ReadFromJsonAsync<ApiResponse<AuthResponse>>(TUY_CHON_JSON))!.Data!.AccessToken;
        var khach_bs = _nha_may.CreateClient();
        khach_bs.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token_bs);

        var phan_hoi_lt = await _khach_http.PostAsJsonAsync("/api/auth/login", new LoginRequest
        {
            Email = "letan1@clinic.local",
            Password = "Password@123"
        });
        string token_lt = (await phan_hoi_lt.Content.ReadFromJsonAsync<ApiResponse<AuthResponse>>(TUY_CHON_JSON))!.Data!.AccessToken;
        var khach_lt = _nha_may.CreateClient();
        khach_lt.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token_lt);

        // Bac si khong con quyen quet QR check-in -> 403 Forbidden
        var phan_hoi_bs_checkin = await khach_bs.PostAsJsonAsync("/api/appointments/checkin-qr", new CheckInQrRequest { Code = lich_hen.QRCode });
        Assert.Equal(HttpStatusCode.Forbidden, phan_hoi_bs_checkin.StatusCode);

        // TC-08: Le tan quet QR sai -> 404
        var phan_hoi_qr_sai = await khach_lt.PostAsJsonAsync("/api/appointments/checkin-qr", new CheckInQrRequest { Code = "qr_khong_ton_tai" });
        Assert.Equal(HttpStatusCode.NotFound, phan_hoi_qr_sai.StatusCode);

        // TC-07: Le tan Check-in QR hop le -> CheckedIn
        var phan_hoi_checkin = await khach_lt.PostAsJsonAsync("/api/appointments/checkin-qr", new CheckInQrRequest { Code = lich_hen.QRCode });
        Assert.Equal(HttpStatusCode.OK, phan_hoi_checkin.StatusCode);

        // TC-08: Dung lai QR da check-in -> 400
        var phan_hoi_dung_lai = await khach_lt.PostAsJsonAsync("/api/appointments/checkin-qr", new CheckInQrRequest { Code = lich_hen.QRCode });
        Assert.Equal(HttpStatusCode.BadRequest, phan_hoi_dung_lai.StatusCode);

        // TC-13: Bac si luu benh an -> lich hen chuyen Completed
        var phan_hoi_benh_an = await khach_bs.PostAsJsonAsync("/api/medical-records", new CreateMedicalRecordRequest
        {
            AppointmentId = lich_hen.AppointmentId,
            Diagnosis = "Đau đầu căng thẳng",
            Prescription = "Paracetamol 500mg",
            Notes = "Nghỉ ngơi"
        });
        Assert.Equal(HttpStatusCode.Created, phan_hoi_benh_an.StatusCode);

        var phan_hoi_lich_su = await khach_bn.GetFromJsonAsync<ApiResponse<List<AppointmentDto>>>("/api/appointments/my-history", TUY_CHON_JSON);
        Assert.Equal("Completed", phan_hoi_lich_su!.Data!.First(a => a.AppointmentId == lich_hen.AppointmentId).Status);
    }

    [Fact]
    public async Task tc09_va_tc10_kiem_tra_phan_quyen_va_so_huu()
    {
        var (_, _, ma_khung_gio, _) = await khoi_tao_du_lieu_kham_async();
        string token_bn1 = await dang_ky_va_lay_token_async($"bn.a.{Guid.NewGuid():N}@example.com");
        string token_bn2 = await dang_ky_va_lay_token_async($"bn.b.{Guid.NewGuid():N}@example.com");

        var khach_1 = _nha_may.CreateClient();
        khach_1.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token_bn1);
        var phan_hoi_dat = await khach_1.PostAsJsonAsync("/api/appointments", new CreateAppointmentRequest { ScheduleId = ma_khung_gio });
        var lich_hen = (await phan_hoi_dat.Content.ReadFromJsonAsync<ApiResponse<AppointmentDto>>(TUY_CHON_JSON))!.Data!;

        var khach_2 = _nha_may.CreateClient();
        khach_2.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token_bn2);

        // TC-09: Benh nhan B huy/xem QR lich hen cua benh nhan A -> 403
        var phan_hoi_xem_qr = await khach_2.GetAsync($"/api/appointments/{lich_hen.AppointmentId}/qr-image");
        Assert.Equal(HttpStatusCode.Forbidden, phan_hoi_xem_qr.StatusCode);

        // TC-10: Benh nhan goi API cua Admin -> 403
        var phan_hoi_admin = await khach_2.GetAsync("/api/dashboard/stats");
        Assert.Equal(HttpStatusCode.Forbidden, phan_hoi_admin.StatusCode);
    }

    [Fact]
    public async Task tc11_token_het_han_tra_401()
    {
        var khoa_ky = new SymmetricSecurityKey(Encoding.UTF8.GetBytes("KhoaBiMatIntegrationTestToiThieu32KyTu_2026"));
        var token_het_han = new JwtSecurityToken(
            issuer: "ClinicBooking.Api",
            audience: "ClinicBooking.Frontend",
            claims: new[] { new Claim("UserId", "1"), new Claim(ClaimTypes.Role, "Patient") },
            expires: DateTime.UtcNow.AddMinutes(-5),
            signingCredentials: new SigningCredentials(khoa_ky, SecurityAlgorithms.HmacSha256));

        var khach = _nha_may.CreateClient();
        khach.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", new JwtSecurityTokenHandler().WriteToken(token_het_han));

        var phan_hoi = await khach.GetAsync("/api/users/me");
        Assert.Equal(HttpStatusCode.Unauthorized, phan_hoi.StatusCode);
    }
}
