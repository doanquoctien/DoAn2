using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using ClinicBooking.Api.BackgroundJobs;
using ClinicBooking.Api.Data;
using ClinicBooking.Api.Helpers;
using ClinicBooking.Api.Models.Dtos;
using ClinicBooking.Api.Models.Entities;
using ClinicBooking.Api.Models.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;

namespace ClinicBooking.Tests.IntegrationTests;

public class UpgradeFeaturesIntegrationTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly CustomWebApplicationFactory _nha_may;
    private readonly HttpClient _khach_http;
    private static readonly JsonSerializerOptions TUY_CHON_JSON = new()
    {
        PropertyNameCaseInsensitive = true
    };

    public UpgradeFeaturesIntegrationTests(CustomWebApplicationFactory nha_may)
    {
        _nha_may = nha_may;
        _khach_http = nha_may.CreateClient();
    }

    private async Task<string> tao_tai_khoan_va_dang_nhap_async(string vai_tro, string ho_ten)
    {
        string email = $"{vai_tro.ToLowerInvariant()}.{Guid.NewGuid():N}@clinic.local";
        using (var pham_vi = _nha_may.Services.CreateScope())
        {
            var ngu_canh = pham_vi.ServiceProvider.GetRequiredService<ClinicDbContext>();
            var role = await ngu_canh.Roles.FirstAsync(r => r.RoleName == vai_tro);
            var user = new User
            {
                RoleId = role.RoleId,
                FullName = ho_ten,
                Email = email,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("Password@123"),
                PhoneNumber = $"09{Random.Shared.Next(10000000, 99999999)}",
                IsActive = true,
                Patient = vai_tro == "Patient" ? new Patient { Gender = "Nam", Address = "Cần Thơ" } : null,
                Staff = vai_tro == "Admin"
                    ? new Staff
                    {
                        EmployeeCode = $"NV_AD_{Guid.NewGuid():N}"[..18],
                        Admin = new Admin { PermissionLevel = "ToanQuyen", ManagementScope = "HeThong" }
                    }
                    : vai_tro == "Receptionist"
                        ? new Staff
                        {
                            EmployeeCode = $"NV_LT_{Guid.NewGuid():N}"[..18],
                            Receptionist = new Receptionist { ReceptionDesk = "Quầy 1" }
                        }
                        : null
            };
            ngu_canh.Users.Add(user);
            await ngu_canh.SaveChangesAsync();
        }

        var res = await _khach_http.PostAsJsonAsync("/api/auth/login", new LoginRequest
        {
            Email = email,
            Password = "Password@123"
        });
        res.EnsureSuccessStatusCode();
        var data = await res.Content.ReadFromJsonAsync<ApiResponse<AuthResponse>>(TUY_CHON_JSON);
        return data!.Data!.AccessToken;
    }

    private async Task<(int ma_bac_si, int ma_chuyen_khoa, string token_bac_si)> tao_bac_si_va_dang_nhap_async(
        string ten_khoa = "Nội tổng quát",
        int? ma_chuyen_khoa_co_san = null)
    {
        string email = $"bs.{Guid.NewGuid():N}@clinic.local";
        int ma_bs;
        int ma_ck;

        using (var pham_vi = _nha_may.Services.CreateScope())
        {
            var ngu_canh = pham_vi.ServiceProvider.GetRequiredService<ClinicDbContext>();
            var role_bs = await ngu_canh.Roles.FirstAsync(r => r.RoleName == "Doctor");
            Specialty ck;
            if (ma_chuyen_khoa_co_san.HasValue)
            {
                ck = await ngu_canh.Specialties.FirstAsync(s => s.SpecialtyId == ma_chuyen_khoa_co_san.Value);
            }
            else
            {
                ck = new Specialty { SpecialtyName = $"{ten_khoa} {Guid.NewGuid():N}"[..40] };
                ngu_canh.Specialties.Add(ck);
                await ngu_canh.SaveChangesAsync();
            }

            var user = new User
            {
                RoleId = role_bs.RoleId,
                FullName = "BS. Kiểm Thử Nâng Cấp",
                Email = email,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("Password@123"),
                PhoneNumber = $"09{Random.Shared.Next(10000000, 99999999)}",
                IsActive = true,
                Staff = new Staff { EmployeeCode = $"NV_BS_{Guid.NewGuid():N}"[..18] }
            };
            ngu_canh.Users.Add(user);
            await ngu_canh.SaveChangesAsync();

            var bs = new Doctor
            {
                UserId = user.UserId,
                SpecialtyId = ck.SpecialtyId,
                Title = "ThS.BS",
                ClinicRoom = "P.109",
                ConsultationFee = 220000,
                ExperienceYears = 9,
                IsActive = true
            };
            ngu_canh.Doctors.Add(bs);
            await ngu_canh.SaveChangesAsync();

            ma_bs = bs.DoctorId;
            ma_ck = ck.SpecialtyId;
        }

        var res = await _khach_http.PostAsJsonAsync("/api/auth/login", new LoginRequest
        {
            Email = email,
            Password = "Password@123"
        });
        res.EnsureSuccessStatusCode();
        var data = await res.Content.ReadFromJsonAsync<ApiResponse<AuthResponse>>(TUY_CHON_JSON);
        return (ma_bs, ma_ck, data!.Data!.AccessToken);
    }

    private HttpClient tao_client_co_token(string token)
    {
        var client = _nha_may.CreateClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return client;
    }

    [Fact]
    public async Task tc_nang_cap_01_ho_so_nguoi_than_dat_lich_ho_va_nhat_ky_vong_doi()
    {
        var (ma_bs, _, _) = await tao_bac_si_va_dang_nhap_async("Nhi khoa");
        string token_bn = await tao_tai_khoan_va_dang_nhap_async("Patient", "Nguyễn Văn Cha");
        var client_bn = tao_client_co_token(token_bn);

        // 1. Tạo hồ sơ người thân
        var res_nt = await client_bn.PostAsJsonAsync("/api/family-members", new FamilyMemberRequest
        {
            FullName = "Nguyễn Bé Bi",
            Relationship = "Con",
            Gender = "Nam",
            MedicalHistory = "Dị ứng thời tiết"
        });
        Assert.Equal(HttpStatusCode.Created, res_nt.StatusCode);
        var nt = (await res_nt.Content.ReadFromJsonAsync<ApiResponse<FamilyMemberDto>>(TUY_CHON_JSON))!.Data!;

        // 2. Tạo 1 khung giờ tương lai và đặt lịch khám hộ
        int schedule_id;
        using (var pham_vi = _nha_may.Services.CreateScope())
        {
            var ngu_canh = pham_vi.ServiceProvider.GetRequiredService<ClinicDbContext>();
            var ca = new Schedule
            {
                DoctorId = ma_bs,
                WorkDate = ThoiGianHelper.lay_ngay_viet_nam_hien_tai().AddDays(3),
                StartTime = new TimeOnly(9, 0),
                EndTime = new TimeOnly(9, 30),
                IsAvailable = true
            };
            ngu_canh.Schedules.Add(ca);
            await ngu_canh.SaveChangesAsync();
            schedule_id = ca.ScheduleId;
        }

        var res_dat = await client_bn.PostAsJsonAsync("/api/appointments", new CreateAppointmentRequest
        {
            ScheduleId = schedule_id,
            FamilyMemberId = nt.FamilyMemberId,
            Symptom = "Ho nhẹ 2 ngày"
        });
        Assert.Equal(HttpStatusCode.Created, res_dat.StatusCode);
        var lh = (await res_dat.Content.ReadFromJsonAsync<ApiResponse<AppointmentDto>>(TUY_CHON_JSON))!.Data!;
        Assert.Equal("Nguyễn Bé Bi", lh.FamilyMemberName);
        Assert.Equal("Con", lh.FamilyMemberRelationship);

        // 3. Kiểm tra nhật ký vòng đời lịch hẹn
        var res_nk = await client_bn.GetAsync($"/api/appointments/{lh.AppointmentId}/history");
        res_nk.EnsureSuccessStatusCode();
        var nhat_ky = (await res_nk.Content.ReadFromJsonAsync<ApiResponse<List<AppointmentAuditLogDto>>>(TUY_CHON_JSON))!.Data!;
        Assert.Single(nhat_ky);
        Assert.Equal("DatLich", nhat_ky[0].Action);
        Assert.Contains("Nguyễn Bé Bi", nhat_ky[0].Description);
    }

    [Fact]
    public async Task tc_nang_cap_02_hang_doi_cap_stt_va_danh_gia_bac_si_sau_kham()
    {
        var (ma_bs, _, token_bs) = await tao_bac_si_va_dang_nhap_async("Tim mạch");
        string token_lt = await tao_tai_khoan_va_dang_nhap_async("Receptionist", "Lễ Tân Hàng Đợi");
        string token_bn1 = await tao_tai_khoan_va_dang_nhap_async("Patient", "Bệnh nhân Một");
        string token_bn2 = await tao_tai_khoan_va_dang_nhap_async("Patient", "Bệnh nhân Hai");

        var client_bs = tao_client_co_token(token_bs);
        var client_lt = tao_client_co_token(token_lt);
        var client_bn1 = tao_client_co_token(token_bn1);
        var client_bn2 = tao_client_co_token(token_bn2);

        DateOnly hom_nay = ThoiGianHelper.lay_ngay_viet_nam_hien_tai();
        DateOnly ngay_mai = hom_nay.AddDays(1);
        int ca_1_id;
        int ca_2_id;
        using (var pham_vi = _nha_may.Services.CreateScope())
        {
            var ngu_canh = pham_vi.ServiceProvider.GetRequiredService<ClinicDbContext>();
            var ca1 = new Schedule { DoctorId = ma_bs, WorkDate = ngay_mai, StartTime = new TimeOnly(9, 0), EndTime = new TimeOnly(9, 30), IsAvailable = true };
            var ca2 = new Schedule { DoctorId = ma_bs, WorkDate = ngay_mai, StartTime = new TimeOnly(9, 30), EndTime = new TimeOnly(10, 0), IsAvailable = true };
            ngu_canh.Schedules.AddRange(ca1, ca2);
            await ngu_canh.SaveChangesAsync();
            ca_1_id = ca1.ScheduleId;
            ca_2_id = ca2.ScheduleId;
        }

        var lh1 = (await (await client_bn1.PostAsJsonAsync("/api/appointments", new CreateAppointmentRequest { ScheduleId = ca_1_id }))
            .Content.ReadFromJsonAsync<ApiResponse<AppointmentDto>>(TUY_CHON_JSON))!.Data!;
        var lh2 = (await (await client_bn2.PostAsJsonAsync("/api/appointments", new CreateAppointmentRequest { ScheduleId = ca_2_id }))
            .Content.ReadFromJsonAsync<ApiResponse<AppointmentDto>>(TUY_CHON_JSON))!.Data!;

        // Đưa ngày khám về hôm nay để Lễ tân check-in QR bất kỳ thời điểm nào trong ngày
        using (var pham_vi = _nha_may.Services.CreateScope())
        {
            var ngu_canh = pham_vi.ServiceProvider.GetRequiredService<ClinicDbContext>();
            var ds_ca = await ngu_canh.Schedules.Where(s => s.ScheduleId == ca_1_id || s.ScheduleId == ca_2_id).ToListAsync();
            foreach (var c in ds_ca) c.WorkDate = hom_nay;
            await ngu_canh.SaveChangesAsync();
        }

        // Lễ tân Check-in QR cho BN1 -> STT #1, BN2 -> STT #2
        var ci1 = (await (await client_lt.PostAsJsonAsync("/api/appointments/checkin-qr", new CheckInQrRequest { Code = lh1.QRCode }))
            .Content.ReadFromJsonAsync<ApiResponse<AppointmentDto>>(TUY_CHON_JSON))!.Data!;
        var ci2 = (await (await client_lt.PostAsJsonAsync("/api/appointments/checkin-qr", new CheckInQrRequest { Code = lh2.QRCode }))
            .Content.ReadFromJsonAsync<ApiResponse<AppointmentDto>>(TUY_CHON_JSON))!.Data!;

        Assert.Equal(1, ci1.QueueNumber);
        Assert.Equal(2, ci2.QueueNumber);

        // Kiểm tra hàng đợi
        var res_hd = await client_bn2.GetAsync($"/api/appointments/queue?doctorId={ma_bs}&date={hom_nay:yyyy-MM-dd}");
        res_hd.EnsureSuccessStatusCode();
        var hd = (await res_hd.Content.ReadFromJsonAsync<ApiResponse<ClinicQueueDto>>(TUY_CHON_JSON))!.Data!;
        Assert.Equal(1, hd.CurrentServing!.QueueNumber);
        Assert.Equal(2, hd.MyQueueNumber);
        Assert.Equal(1, hd.PatientsAhead);

        // Trước khi hoàn tất khám không được đánh giá
        var res_dg_som = await client_bn1.PostAsJsonAsync("/api/reviews", new CreateReviewRequest
        {
            AppointmentId = lh1.AppointmentId,
            Rating = 5,
            Comment = "Đánh giá sớm"
        });
        Assert.Equal(HttpStatusCode.BadRequest, res_dg_som.StatusCode);

        // Bác sĩ lưu bệnh án -> Completed
        var res_ba = await client_bs.PostAsJsonAsync("/api/medical-records", new CreateMedicalRecordRequest
        {
            AppointmentId = lh1.AppointmentId,
            Diagnosis = "Huyết áp ổn định",
            Prescription = "Vitamin tổng hợp"
        });
        Assert.Equal(HttpStatusCode.Created, res_ba.StatusCode);

        // Bệnh nhân 1 gửi đánh giá 5 sao
        var res_dg = await client_bn1.PostAsJsonAsync("/api/reviews", new CreateReviewRequest
        {
            AppointmentId = lh1.AppointmentId,
            Rating = 5,
            Comment = "Bác sĩ tư vấn rất tận tình!"
        });
        Assert.Equal(HttpStatusCode.Created, res_dg.StatusCode);

        // Đánh giá lại lần 2 bị từ chối 409
        var res_dg_lan2 = await client_bn1.PostAsJsonAsync("/api/reviews", new CreateReviewRequest
        {
            AppointmentId = lh1.AppointmentId,
            Rating = 4
        });
        Assert.Equal(HttpStatusCode.Conflict, res_dg_lan2.StatusCode);

        // Kiểm tra tổng hợp đánh giá của bác sĩ
        var res_summary = await _khach_http.GetAsync($"/api/reviews/doctor/{ma_bs}");
        var summary = (await res_summary.Content.ReadFromJsonAsync<ApiResponse<DoctorReviewSummaryDto>>(TUY_CHON_JSON))!.Data!;
        Assert.Equal(1, summary.ReviewCount);
        Assert.Equal(5.0, summary.AverageRating);
    }

    [Fact]
    public async Task tc_nang_cap_03_admin_sinh_lich_dinh_ky_va_chan_bac_si_admin_huy_lich()
    {
        var (ma_bs, _, token_bs) = await tao_bac_si_va_dang_nhap_async("Da liễu");
        string token_bn = await tao_tai_khoan_va_dang_nhap_async("Patient", "Bệnh nhân Đặt Ca");
        string token_admin = await tao_tai_khoan_va_dang_nhap_async("Admin", "Admin Sinh Lịch");
        var client_bs = tao_client_co_token(token_bs);
        var client_bn = tao_client_co_token(token_bn);
        var client_admin = tao_client_co_token(token_admin);

        DateOnly ngay_dich = ThoiGianHelper.lay_ngay_viet_nam_hien_tai().AddDays(5);

        // 1. Bác sĩ không được tự tạo ca trực tiếp -> 403 Forbidden
        var res_bs_dk = await client_bs.PostAsJsonAsync($"/api/schedules/recurring?doctorId={ma_bs}", new CreateRecurringScheduleRequest
        {
            FromDate = ngay_dich,
            ToDate = ngay_dich.AddDays(2),
            DaysOfWeek = new List<int> { (int)ngay_dich.DayOfWeek },
            IncludeMorning = true,
            IncludeAfternoon = false,
            SlotMinutes = 30
        });
        Assert.Equal(HttpStatusCode.Forbidden, res_bs_dk.StatusCode);

        // Admin tạo lịch định kỳ cho bác sĩ thành công
        var res_dk = await client_admin.PostAsJsonAsync($"/api/schedules/recurring?doctorId={ma_bs}", new CreateRecurringScheduleRequest
        {
            FromDate = ngay_dich,
            ToDate = ngay_dich.AddDays(2),
            DaysOfWeek = new List<int> { (int)ngay_dich.DayOfWeek },
            IncludeMorning = true,
            IncludeAfternoon = false,
            SlotMinutes = 30
        });
        Assert.Equal(HttpStatusCode.Created, res_dk.StatusCode);
        var ca_moi = (await res_dk.Content.ReadFromJsonAsync<ApiResponse<List<ScheduleDto>>>(TUY_CHON_JSON))!.Data!;
        Assert.Equal(7, ca_moi.Count); // 08:00 - 11:30 = 7 khung 30 phut

        // 2. Bệnh nhân đặt 1 ca vào buổi sáng ngày đó
        var res_dat = await client_bn.PostAsJsonAsync("/api/appointments", new CreateAppointmentRequest
        {
            ScheduleId = ca_moi[0].ScheduleId,
            Symptom = "Khám da liễu"
        });
        Assert.Equal(HttpStatusCode.Created, res_dat.StatusCode);
        var lh = (await res_dat.Content.ReadFromJsonAsync<ApiResponse<AppointmentDto>>(TUY_CHON_JSON))!.Data!;

        // 3. Admin & Bác sĩ không có quyền hủy trực tiếp lịch hẹn -> 403 Forbidden
        var res_admin_huy = await client_admin.PutAsJsonAsync($"/api/appointments/{lh.AppointmentId}/cancel", new CancelAppointmentRequest
        {
            CancelReason = "Admin thử hủy"
        });
        Assert.Equal(HttpStatusCode.Forbidden, res_admin_huy.StatusCode);

        var res_bs_huy = await client_bs.PutAsJsonAsync($"/api/appointments/{lh.AppointmentId}/cancel", new CancelAppointmentRequest
        {
            CancelReason = "Bác sĩ thử tự hủy"
        });
        Assert.Equal(HttpStatusCode.Forbidden, res_bs_huy.StatusCode);

        // 4. Bệnh nhân hủy lịch hẹn thành công & mở lại khung giờ
        var res_bn_huy = await client_bn.PutAsJsonAsync($"/api/appointments/{lh.AppointmentId}/cancel", new CancelAppointmentRequest
        {
            CancelReason = "Bệnh nhân bận việc"
        });
        Assert.Equal(HttpStatusCode.OK, res_bn_huy.StatusCode);
        var lh_huy = (await res_bn_huy.Content.ReadFromJsonAsync<ApiResponse<AppointmentDto>>(TUY_CHON_JSON))!.Data!;
        Assert.Equal("Cancelled", lh_huy.Status);
    }

    [Fact]
    public async Task tc_nang_cap_04_admin_dieu_phoi_cung_khoa_xoa_bac_si_va_xuat_csv()
    {
        var (ma_bs1, ma_ck, _) = await tao_bac_si_va_dang_nhap_async("Tai Mũi Họng");
        var (ma_bs2, _, _) = await tao_bac_si_va_dang_nhap_async("Tai Mũi Họng", ma_ck);
        string token_admin = await tao_tai_khoan_va_dang_nhap_async("Admin", "Admin Hệ Thống");
        string token_bn = await tao_tai_khoan_va_dang_nhap_async("Patient", "Bệnh nhân Điều Phối");

        var client_admin = tao_client_co_token(token_admin);
        var client_bn = tao_client_co_token(token_bn);

        DateOnly ngay_mai = ThoiGianHelper.lay_ngay_viet_nam_hien_tai().AddDays(2);
        int ca_bs1_id;
        int ca_bs2_id;
        using (var pham_vi = _nha_may.Services.CreateScope())
        {
            var ngu_canh = pham_vi.ServiceProvider.GetRequiredService<ClinicDbContext>();
            var c1 = new Schedule { DoctorId = ma_bs1, WorkDate = ngay_mai, StartTime = new TimeOnly(10, 0), EndTime = new TimeOnly(10, 30), IsAvailable = true };
            var c2 = new Schedule { DoctorId = ma_bs2, WorkDate = ngay_mai, StartTime = new TimeOnly(10, 0), EndTime = new TimeOnly(10, 30), IsAvailable = true };
            ngu_canh.Schedules.AddRange(c1, c2);
            await ngu_canh.SaveChangesAsync();
            ca_bs1_id = c1.ScheduleId;
            ca_bs2_id = c2.ScheduleId;
        }

        // Bệnh nhân đặt BS1 lúc 10:00
        var lh = (await (await client_bn.PostAsJsonAsync("/api/appointments", new CreateAppointmentRequest { ScheduleId = ca_bs1_id }))
            .Content.ReadFromJsonAsync<ApiResponse<AppointmentDto>>(TUY_CHON_JSON))!.Data!;

        // Admin điều phối sang BS2 cùng khung 10:00 -> thành công!
        var res_dp = await client_admin.PutAsJsonAsync($"/api/appointments/{lh.AppointmentId}/reassign", new ReassignAppointmentRequest
        {
            NewScheduleId = ca_bs2_id
        });
        Assert.Equal(HttpStatusCode.OK, res_dp.StatusCode);
        var lh_moi = (await res_dp.Content.ReadFromJsonAsync<ApiResponse<AppointmentDto>>(TUY_CHON_JSON))!.Data!;
        Assert.Equal(ma_bs2, lh_moi.DoctorId);

        // Admin tạo bác sĩ mới chưa có lịch hẹn -> Xóa cứng thành công
        var res_tao_bs = await client_admin.PostAsJsonAsync("/api/doctors", new CreateDoctorRequest
        {
            FullName = "BS. Tạm Thời",
            Email = $"bs.tam.{Guid.NewGuid():N}@clinic.local",
            Password = "Password@123",
            SpecialtyId = ma_ck,
            ConsultationFee = 150000,
            ExperienceYears = 3
        });
        Assert.Equal(HttpStatusCode.Created, res_tao_bs.StatusCode);
        var bs_tam = (await res_tao_bs.Content.ReadFromJsonAsync<ApiResponse<DoctorDto>>(TUY_CHON_JSON))!.Data!;

        var res_xoa_bs = await client_admin.DeleteAsync($"/api/doctors/{bs_tam.DoctorId}");
        Assert.Equal(HttpStatusCode.OK, res_xoa_bs.StatusCode);

        // Admin xuất báo cáo CSV có UTF-8 BOM
        var res_csv = await client_admin.GetAsync($"/api/dashboard/export-report?type=month&month={ngay_mai.Month}&year={ngay_mai.Year}");
        Assert.Equal(HttpStatusCode.OK, res_csv.StatusCode);
        var bytes = await res_csv.Content.ReadAsByteArrayAsync();
        Assert.True(bytes.Length > 3 && bytes[0] == 0xEF && bytes[1] == 0xBB && bytes[2] == 0xBF);
        string noi_dung_csv = Encoding.UTF8.GetString(bytes, 3, bytes.Length - 3);
        Assert.Contains("BÁO CÁO QUẢN TRỊ PHÒNG KHÁM CLINICBOOKING", noi_dung_csv);
    }

    [Fact]
    public async Task tc_nang_cap_05_dich_vu_nen_tu_dong_noshow_va_nhac_lich()
    {
        var (ma_bs, _, _) = await tao_bac_si_va_dang_nhap_async("Nội khoa nền");
        string token_bn = await tao_tai_khoan_va_dang_nhap_async("Patient", "Bệnh nhân Nhắc Lịch");
        var client_bn = tao_client_co_token(token_bn);

        DateTime gio_vn = ThoiGianHelper.lay_gio_viet_nam_hien_tai();
        int lh_qua_han_id;
        int lh_sap_toi_id;

        using (var pham_vi = _nha_may.Services.CreateScope())
        {
            var ngu_canh = pham_vi.ServiceProvider.GetRequiredService<ClinicDbContext>();
            var bn = await ngu_canh.Users.OrderByDescending(u => u.UserId).FirstAsync(u => u.FullName == "Bệnh nhân Nhắc Lịch");

            var ca_cu = new Schedule
            {
                DoctorId = ma_bs,
                WorkDate = DateOnly.FromDateTime(gio_vn.AddDays(-1)),
                StartTime = new TimeOnly(8, 0),
                EndTime = new TimeOnly(8, 30),
                IsAvailable = false
            };
            var gio_tuong_lai = gio_vn.AddHours(6);
            var ca_sap_toi = new Schedule
            {
                DoctorId = ma_bs,
                WorkDate = DateOnly.FromDateTime(gio_tuong_lai),
                StartTime = TimeOnly.FromDateTime(gio_tuong_lai),
                EndTime = TimeOnly.FromDateTime(gio_tuong_lai.AddMinutes(30)),
                IsAvailable = false
            };
            ngu_canh.Schedules.AddRange(ca_cu, ca_sap_toi);
            await ngu_canh.SaveChangesAsync();

            var lh_cu = new Appointment
            {
                AppointmentCode = $"APT-OLD-{Guid.NewGuid():N}"[..20],
                PatientId = bn.UserId,
                ScheduleId = ca_cu.ScheduleId,
                DoctorId = ma_bs,
                Fee = 200000,
                Status = AppointmentStatus.Confirmed,
                QRCode = QrHelper.sinh_ma_qr_ngau_nhien()
            };
            var lh_moi = new Appointment
            {
                AppointmentCode = $"APT-REM-{Guid.NewGuid():N}"[..20],
                PatientId = bn.UserId,
                ScheduleId = ca_sap_toi.ScheduleId,
                DoctorId = ma_bs,
                Fee = 200000,
                Status = AppointmentStatus.Confirmed,
                QRCode = QrHelper.sinh_ma_qr_ngau_nhien()
            };
            ngu_canh.Appointments.AddRange(lh_cu, lh_moi);
            await ngu_canh.SaveChangesAsync();
            lh_qua_han_id = lh_cu.AppointmentId;
            lh_sap_toi_id = lh_moi.AppointmentId;
        }

        // Chạy 1 chu kỳ dịch vụ nền
        var scope_factory = _nha_may.Services.GetRequiredService<IServiceScopeFactory>();
        var hang_doi = _nha_may.Services.GetRequiredService<IEmailBackgroundQueue>();
        var dich_vu_nen = new AppointmentReminderBackgroundService(
            scope_factory,
            hang_doi,
            NullLogger<AppointmentReminderBackgroundService>.Instance);

        var (so_no_show, so_nhac_lich, _) = await dich_vu_nen.xu_ly_mot_chu_ky_async();
        Assert.True(so_no_show >= 1);
        Assert.True(so_nhac_lich >= 1);

        using (var pham_vi = _nha_may.Services.CreateScope())
        {
            var ngu_canh = pham_vi.ServiceProvider.GetRequiredService<ClinicDbContext>();
            var lh_cu = await ngu_canh.Appointments.FirstAsync(a => a.AppointmentId == lh_qua_han_id);
            var lh_moi = await ngu_canh.Appointments.FirstAsync(a => a.AppointmentId == lh_sap_toi_id);
            Assert.Equal(AppointmentStatus.NoShow, lh_cu.Status);
            Assert.True(lh_moi.Reminded24h);
        }

        // Bệnh nhân lấy nhắc lịch trên API
        var res_nl = await client_bn.GetAsync("/api/appointments/my-reminders");
        res_nl.EnsureSuccessStatusCode();
        var ds_nl = (await res_nl.Content.ReadFromJsonAsync<ApiResponse<List<PatientReminderDto>>>(TUY_CHON_JSON))!.Data!;
        Assert.Contains(ds_nl, r => r.AppointmentId == lh_sap_toi_id && r.Type == "Appointment");
    }

    [Fact]
    public async Task tc_nang_cap_06_chatbot_tra_cuu_lich_hen_va_luu_y_chuan_bi_kham()
    {
        string token_bn = await tao_tai_khoan_va_dang_nhap_async("Patient", "Bệnh nhân Chatbot");
        var client_bn = tao_client_co_token(token_bn);

        // Hỏi lưu ý chuẩn bị trước khi khám Tim mạch
        var res_cb = await client_bn.PostAsJsonAsync("/api/chat", new
        {
            messages = new[]
            {
                new { role = "user", content = "Đi khám Tim mạch cần chuẩn bị gì?" }
            }
        });
        res_cb.EnsureSuccessStatusCode();
        string json_cb = await res_cb.Content.ReadAsStringAsync();
        Assert.Contains("huyết áp", json_cb, StringComparison.OrdinalIgnoreCase);

        // Tra cứu lịch hẹn sắp tới
        var res_ls = await client_bn.PostAsJsonAsync("/api/chat", new
        {
            messages = new[]
            {
                new { role = "user", content = "Xem lịch hẹn sắp tới của tôi" }
            }
        });
        res_ls.EnsureSuccessStatusCode();
        string json_ls = await res_ls.Content.ReadAsStringAsync();
        Assert.Contains("Bệnh nhân Chatbot", json_ls);
    }

    [Fact]
    public async Task tc_nang_cap_07_tach_rieng_bang_benh_nhan_va_quan_tri_vien()
    {
        string email_bn = $"tpt.bn.{Guid.NewGuid():N}@example.com";
        string sdt_bn = $"09{Random.Shared.Next(10000000, 99999999)}";
        var res_reg = await _khach_http.PostAsJsonAsync("/api/auth/register", new RegisterRequest
        {
            FullName = "Nguyễn TPT Bệnh Nhân",
            Email = email_bn,
            PhoneNumber = sdt_bn,
            Password = "Password@123",
            Gender = "Nữ",
            Address = "Ninh Kiều, Cần Thơ"
        });
        res_reg.EnsureSuccessStatusCode();
        var auth = (await res_reg.Content.ReadFromJsonAsync<ApiResponse<AuthResponse>>(TUY_CHON_JSON))!.Data!;

        // Kiểm tra tồn tại bản ghi riêng trong bảng BenhNhan (MaBenhNhan == MaNguoiDung)
        using (var pham_vi = _nha_may.Services.CreateScope())
        {
            var ngu_canh = pham_vi.ServiceProvider.GetRequiredService<ClinicDbContext>();
            var bn = await ngu_canh.Patients.FirstOrDefaultAsync(p => p.PatientId == auth.User.UserId);
            Assert.NotNull(bn);
            Assert.Equal("Nữ", bn!.Gender);
            Assert.Equal("Ninh Kiều, Cần Thơ", bn.Address);
        }

        // Tạo Admin & xác minh bản ghi riêng trong bảng QuanTriVien
        _ = await tao_tai_khoan_va_dang_nhap_async("Admin", "QTV TPT Test");
        using (var pham_vi = _nha_may.Services.CreateScope())
        {
            var ngu_canh = pham_vi.ServiceProvider.GetRequiredService<ClinicDbContext>();
            bool co_qtv = await ngu_canh.Admins.AnyAsync(a => a.PermissionLevel == "ToanQuyen" && a.ManagementScope == "HeThong");
            Assert.True(co_qtv);
        }
    }
}
