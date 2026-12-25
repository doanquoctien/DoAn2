using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using ClinicBooking.Api.Data;
using ClinicBooking.Api.Helpers;
using ClinicBooking.Api.Models.Dtos;
using ClinicBooking.Api.Models.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace ClinicBooking.Tests.IntegrationTests;

public class DiagramV3IntegrationTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly CustomWebApplicationFactory _nha_may;
    private readonly HttpClient _khach_http;
    private static readonly JsonSerializerOptions TUY_CHON_JSON = new()
    {
        PropertyNameCaseInsensitive = true
    };

    public DiagramV3IntegrationTests(CustomWebApplicationFactory nha_may)
    {
        _nha_may = nha_may;
        _khach_http = nha_may.CreateClient();
    }

    private HttpClient tao_client(string token)
    {
        var client = _nha_may.CreateClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return client;
    }

    private async Task<string> dang_nhap_async(string email, string mat_khau = "Password@123")
    {
        var res = await _khach_http.PostAsJsonAsync("/api/auth/login", new LoginRequest
        {
            Email = email,
            Password = mat_khau
        });
        res.EnsureSuccessStatusCode();
        var data = await res.Content.ReadFromJsonAsync<ApiResponse<AuthResponse>>(TUY_CHON_JSON);
        return data!.Data!.AccessToken;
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

        return await dang_nhap_async(email);
    }

    private async Task<(int ma_bs, int ma_ck, int ma_user, string token_bs)> tao_bac_si_async(
        string ten_khoa = "Nội Tổng Quát",
        int? ma_chuyen_khoa_co_san = null)
    {
        string email = $"bs.{Guid.NewGuid():N}@clinic.local";
        int ma_bs;
        int ma_ck;
        int ma_user;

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
                string hau_to = Guid.NewGuid().ToString("N")[..8];
                ck = new Specialty { SpecialtyName = $"{ten_khoa} {hau_to}" };
                ngu_canh.Specialties.Add(ck);
                await ngu_canh.SaveChangesAsync();
            }

            var user = new User
            {
                RoleId = role_bs.RoleId,
                FullName = $"BS. {Guid.NewGuid():N}"[..16],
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
                ClinicRoom = "P.301",
                ConsultationFee = 250000,
                ExperienceYears = 6,
                IsActive = true
            };
            ngu_canh.Doctors.Add(bs);
            await ngu_canh.SaveChangesAsync();

            ma_bs = bs.DoctorId;
            ma_ck = ck.SpecialtyId;
            ma_user = user.UserId;
        }

        string token_bs = await dang_nhap_async(email);
        return (ma_bs, ma_ck, ma_user, token_bs);
    }

    private async Task<int> tao_ca_lam_async(int ma_bs, DateOnly ngay, TimeOnly bd, TimeOnly kt)
    {
        using var pham_vi = _nha_may.Services.CreateScope();
        var ngu_canh = pham_vi.ServiceProvider.GetRequiredService<ClinicDbContext>();
        var ca = new Schedule
        {
            DoctorId = ma_bs,
            WorkDate = ngay,
            StartTime = bd,
            EndTime = kt,
            IsAvailable = true
        };
        ngu_canh.Schedules.Add(ca);
        await ngu_canh.SaveChangesAsync();
        return ca.ScheduleId;
    }

    [Fact]
    public async Task tc_v3_01_thanh_toan_online_that_bai_va_hoan_tien_tu_dong_khi_huy_lich()
    {
        var (ma_bs, _, _, _) = await tao_bac_si_async("Mắt V3");
        string token_bn = await tao_tai_khoan_va_dang_nhap_async("Patient", "Bệnh Nhân Thanh Toán");
        var client_bn = tao_client(token_bn);

        DateOnly ngay_kham = ThoiGianHelper.lay_ngay_viet_nam_hien_tai().AddDays(3);
        int ca_id = await tao_ca_lam_async(ma_bs, ngay_kham, new TimeOnly(9, 0), new TimeOnly(9, 30));

        // 1. Giả lập thanh toán VNPay thất bại -> 400 và khung giờ vẫn còn trống
        var res_fail = await client_bn.PostAsJsonAsync("/api/appointments", new CreateAppointmentRequest
        {
            ScheduleId = ca_id,
            PaymentMethod = "VNPay",
            SimulatePaymentSuccess = false
        });
        Assert.Equal(HttpStatusCode.BadRequest, res_fail.StatusCode);

        // 2. Đặt lịch + thanh toán VNPay thành công -> InvoiceStatus = Paid
        var res_ok = await client_bn.PostAsJsonAsync("/api/appointments", new CreateAppointmentRequest
        {
            ScheduleId = ca_id,
            PaymentMethod = "VNPay",
            SimulatePaymentSuccess = true,
            Symptom = "Mờ mắt"
        });
        Assert.Equal(HttpStatusCode.Created, res_ok.StatusCode);
        var lh = (await res_ok.Content.ReadFromJsonAsync<ApiResponse<AppointmentDto>>(TUY_CHON_JSON))!.Data!;
        Assert.Equal("Confirmed", lh.Status);
        Assert.Equal("Paid", lh.InvoiceStatus);
        Assert.NotNull(lh.InvoiceId);

        // 3. Bệnh nhân hủy lịch (>= BR02 2 giờ) -> tự động hoàn tiền (Refunded)
        var res_huy = await client_bn.PutAsJsonAsync($"/api/appointments/{lh.AppointmentId}/cancel", new CancelAppointmentRequest
        {
            CancelReason = "Đổi kế hoạch"
        });
        Assert.Equal(HttpStatusCode.OK, res_huy.StatusCode);
        var lh_huy = (await res_huy.Content.ReadFromJsonAsync<ApiResponse<AppointmentDto>>(TUY_CHON_JSON))!.Data!;
        Assert.Equal("Cancelled", lh_huy.Status);
        Assert.Equal("Refunded", lh_huy.InvoiceStatus);
    }

    [Fact]
    public async Task tc_v3_02_doi_lich_benh_nhan_va_tai_kham_pending_xac_nhan()
    {
        var (ma_bs, _, _, token_bs) = await tao_bac_si_async("Nội V3");
        string token_lt = await dang_nhap_async("letan1@clinic.local");
        string token_bn = await tao_tai_khoan_va_dang_nhap_async("Patient", "Bệnh Nhân Tái Khám");
        var client_bs = tao_client(token_bs);
        var client_lt = tao_client(token_lt);
        var client_bn = tao_client(token_bn);

        DateOnly hom_nay = ThoiGianHelper.lay_ngay_viet_nam_hien_tai();
        DateOnly ngay_2 = hom_nay.AddDays(2);
        DateOnly ngay_7 = hom_nay.AddDays(7);

        int ca_1 = await tao_ca_lam_async(ma_bs, ngay_2, new TimeOnly(8, 0), new TimeOnly(8, 30));
        int ca_2 = await tao_ca_lam_async(ma_bs, ngay_2, new TimeOnly(10, 0), new TimeOnly(10, 30));
        int ca_tai_kham = await tao_ca_lam_async(ma_bs, ngay_7, new TimeOnly(9, 0), new TimeOnly(9, 30));

        // 1. Bệnh nhân đặt ca_1
        var lh = (await (await client_bn.PostAsJsonAsync("/api/appointments", new CreateAppointmentRequest { ScheduleId = ca_1 }))
            .Content.ReadFromJsonAsync<ApiResponse<AppointmentDto>>(TUY_CHON_JSON))!.Data!;

        // 2. Bệnh nhân tự đổi lịch (UC-07a) sang ca_2 cùng bác sĩ
        var res_doi = await client_bn.PutAsJsonAsync($"/api/appointments/{lh.AppointmentId}/reschedule", new RescheduleAppointmentRequest
        {
            NewScheduleId = ca_2,
            Reason = "Đổi sang 10h"
        });
        Assert.Equal(HttpStatusCode.OK, res_doi.StatusCode);
        var lh_doi = (await res_doi.Content.ReadFromJsonAsync<ApiResponse<AppointmentDto>>(TUY_CHON_JSON))!.Data!;
        Assert.Equal(ca_2, lh_doi.ScheduleId);

        // Chuyển ca_2 về hôm nay để Lễ tân Check-in QR
        using (var pham_vi = _nha_may.Services.CreateScope())
        {
            var ngu_canh = pham_vi.ServiceProvider.GetRequiredService<ClinicDbContext>();
            var s2 = await ngu_canh.Schedules.FirstAsync(s => s.ScheduleId == ca_2);
            s2.WorkDate = hom_nay;
            await ngu_canh.SaveChangesAsync();
        }

        var res_ci = await client_lt.PostAsJsonAsync("/api/appointments/checkin-qr", new CheckInQrRequest { Code = lh_doi.QRCode });
        Assert.Equal(HttpStatusCode.OK, res_ci.StatusCode);

        // 3. Bác sĩ lưu bệnh án kèm lịch tái khám (UC-12 -> tạo lịch tái khám ở trạng thái Pending)
        var res_ba = await client_bs.PostAsJsonAsync("/api/medical-records", new CreateMedicalRecordRequest
        {
            AppointmentId = lh_doi.AppointmentId,
            Diagnosis = "Viêm họng cấp",
            Prescription = "Kháng sinh 5 ngày",
            FollowUpDate = ngay_7,
            FollowUpScheduleId = ca_tai_kham
        });
        Assert.Equal(HttpStatusCode.Created, res_ba.StatusCode);

        // 4. Bệnh nhân kiểm tra lịch tái khám Pending & xác nhận (UC-07a / BR05)
        var lich_su = (await client_bn.GetFromJsonAsync<ApiResponse<List<AppointmentDto>>>("/api/appointments/my-history", TUY_CHON_JSON))!.Data!;
        var lich_tk = lich_su.FirstOrDefault(x => x.OriginalAppointmentId == lh_doi.AppointmentId);
        Assert.NotNull(lich_tk);
        Assert.Equal("Pending", lich_tk!.Status);

        var res_xac_nhan = await client_bn.PutAsync($"/api/appointments/{lich_tk.AppointmentId}/confirm", null);
        Assert.Equal(HttpStatusCode.OK, res_xac_nhan.StatusCode);
        var lh_xn = (await res_xac_nhan.Content.ReadFromJsonAsync<ApiResponse<AppointmentDto>>(TUY_CHON_JSON))!.Data!;
        Assert.Equal("Confirmed", lh_xn.Status);
    }

    [Fact]
    public async Task tc_v3_03_de_xuat_doi_huy_bac_si_va_dieu_phoi_cung_chuyen_khoa_admin()
    {
        var (ma_bs1, ma_ck1, _, token_bs1) = await tao_bac_si_async("Tim Mạch A");
        var (ma_bs2_cung_khoa, _, _, _) = await tao_bac_si_async("Tim Mạch A", ma_ck1);
        var (ma_bs3_khac_khoa, _, _, _) = await tao_bac_si_async("Da Liễu Khác");

        string token_admin = await tao_tai_khoan_va_dang_nhap_async("Admin", "Admin Điều Phối V3");
        string token_bn = await tao_tai_khoan_va_dang_nhap_async("Patient", "Bệnh Nhân Điều Phối V3");

        var client_bs1 = tao_client(token_bs1);
        var client_admin = tao_client(token_admin);
        var client_bn = tao_client(token_bn);

        DateOnly ngay = ThoiGianHelper.lay_ngay_viet_nam_hien_tai().AddDays(4);
        int ca_bs1 = await tao_ca_lam_async(ma_bs1, ngay, new TimeOnly(8, 30), new TimeOnly(9, 0));
        int ca_bs2 = await tao_ca_lam_async(ma_bs2_cung_khoa, ngay, new TimeOnly(9, 0), new TimeOnly(9, 30));
        int ca_bs3 = await tao_ca_lam_async(ma_bs3_khac_khoa, ngay, new TimeOnly(9, 0), new TimeOnly(9, 30));

        var lh = (await (await client_bn.PostAsJsonAsync("/api/appointments", new CreateAppointmentRequest { ScheduleId = ca_bs1 }))
            .Content.ReadFromJsonAsync<ApiResponse<AppointmentDto>>(TUY_CHON_JSON))!.Data!;

        // 1. Bác sĩ 1 gửi đề xuất dời/hủy (UC-07b) >= 12h
        var res_dx = await client_bs1.PostAsJsonAsync($"/api/appointments/{lh.AppointmentId}/propose-change", new ProposeChangeRequest
        {
            Reason = "Hội chẩn chuyên môn đột xuất"
        });
        Assert.Equal(HttpStatusCode.OK, res_dx.StatusCode);
        var lh_dx = (await res_dx.Content.ReadFromJsonAsync<ApiResponse<AppointmentDto>>(TUY_CHON_JSON))!.Data!;
        Assert.True(lh_dx.HasRescheduleProposal);

        // 2. Admin điều phối sang bác sĩ khác chuyên khoa -> bị từ chối 400 BadRequest
        var res_khac_khoa = await client_admin.PutAsJsonAsync($"/api/appointments/{lh.AppointmentId}/reassign", new ReassignAppointmentRequest
        {
            NewScheduleId = ca_bs3
        });
        Assert.Equal(HttpStatusCode.BadRequest, res_khac_khoa.StatusCode);

        // 3. Admin điều phối sang bác sĩ cùng chuyên khoa -> 200 OK
        var res_cung_khoa = await client_admin.PutAsJsonAsync($"/api/appointments/{lh.AppointmentId}/reassign", new ReassignAppointmentRequest
        {
            NewScheduleId = ca_bs2
        });
        Assert.Equal(HttpStatusCode.OK, res_cung_khoa.StatusCode);
        var lh_sau = (await res_cung_khoa.Content.ReadFromJsonAsync<ApiResponse<AppointmentDto>>(TUY_CHON_JSON))!.Data!;
        Assert.Equal(ma_bs2_cung_khoa, lh_sau.DoctorId);
    }

    [Fact]
    public async Task tc_v3_04_walkin_hoan_tac_checkin_thu_phi_va_xuat_pdf_questpdf()
    {
        var (ma_bs, _, _, token_bs) = await tao_bac_si_async("Khám Tổng Quát V3");
        string token_lt = await dang_nhap_async("letan1@clinic.local");
        string token_bn = await tao_tai_khoan_va_dang_nhap_async("Patient", "Bệnh Nhân Hoàn Tác");
        var client_bs = tao_client(token_bs);
        var client_lt = tao_client(token_lt);
        var client_bn = tao_client(token_bn);

        DateOnly hom_nay = ThoiGianHelper.lay_ngay_viet_nam_hien_tai();
        int ca_walkin = await tao_ca_lam_async(ma_bs, hom_nay, new TimeOnly(23, 30), new TimeOnly(23, 59));
        int ca_qr = await tao_ca_lam_async(ma_bs, hom_nay.AddDays(1), new TimeOnly(9, 0), new TimeOnly(9, 30));

        // 1. Đặt trước ca_qr rồi chuyển sang hôm nay -> Lễ tân Check-in rồi Hoàn tác Check-in (BR08)
        var lh_qr = (await (await client_bn.PostAsJsonAsync("/api/appointments", new CreateAppointmentRequest { ScheduleId = ca_qr }))
            .Content.ReadFromJsonAsync<ApiResponse<AppointmentDto>>(TUY_CHON_JSON))!.Data!;

        using (var pham_vi = _nha_may.Services.CreateScope())
        {
            var ngu_canh = pham_vi.ServiceProvider.GetRequiredService<ClinicDbContext>();
            var s = await ngu_canh.Schedules.FirstAsync(x => x.ScheduleId == ca_qr);
            s.WorkDate = hom_nay;
            await ngu_canh.SaveChangesAsync();
        }

        var res_ci = await client_lt.PostAsJsonAsync("/api/appointments/checkin-qr", new CheckInQrRequest { Code = lh_qr.QRCode });
        Assert.Equal(HttpStatusCode.OK, res_ci.StatusCode);

        var res_undo = await client_lt.PutAsync($"/api/appointments/{lh_qr.AppointmentId}/undo-checkin", null);
        Assert.Equal(HttpStatusCode.OK, res_undo.StatusCode);
        var lh_undo = (await res_undo.Content.ReadFromJsonAsync<ApiResponse<AppointmentDto>>(TUY_CHON_JSON))!.Data!;
        Assert.Equal("Confirmed", lh_undo.Status);

        // 2. Tiếp đón Walk-in tại quầy (UC-09) -> CheckedIn & Invoice Unpaid
        if (ThoiGianHelper.lay_gio_viet_nam_hien_tai().TimeOfDay < new TimeSpan(23, 58, 0))
        {
            var res_wi = await client_lt.PostAsJsonAsync("/api/appointments/walk-in", new WalkInCheckInRequest
            {
                FullName = "Trần Văn Vãng Lai",
                PhoneNumber = $"09{Random.Shared.Next(10000000, 99999999)}",
                ScheduleId = ca_walkin,
                Symptom = "Đau dạ dày"
            });
            Assert.Equal(HttpStatusCode.Created, res_wi.StatusCode);
            var lh_wi = (await res_wi.Content.ReadFromJsonAsync<ApiResponse<AppointmentDto>>(TUY_CHON_JSON))!.Data!;
            Assert.Equal("CheckedIn", lh_wi.Status);
            Assert.Equal("Unpaid", lh_wi.InvoiceStatus);

            // 3. Lễ tân thu phí tiền mặt tại quầy (UC-10) -> Paid & tải Hóa đơn PDF (QuestPDF)
            var res_thu = await client_lt.PostAsJsonAsync($"/api/invoices/appointment/{lh_wi.AppointmentId}/collect", new CollectPaymentRequest
            {
                PaymentMethod = "Cash",
                SimulateSuccess = true
            });
            Assert.Equal(HttpStatusCode.OK, res_thu.StatusCode);
            var hd = (await res_thu.Content.ReadFromJsonAsync<ApiResponse<InvoiceDto>>(TUY_CHON_JSON))!.Data!;
            Assert.Equal("Paid", hd.Status);

            var res_hd_pdf = await client_lt.GetAsync($"/api/invoices/appointment/{lh_wi.AppointmentId}/pdf");
            string hd_err = res_hd_pdf.StatusCode == HttpStatusCode.OK ? string.Empty : await res_hd_pdf.Content.ReadAsStringAsync();
            Assert.True(res_hd_pdf.StatusCode == HttpStatusCode.OK, $"PDF failed {res_hd_pdf.StatusCode}: {hd_err}");
            Assert.Equal("application/pdf", res_hd_pdf.Content.Headers.ContentType?.MediaType);
            var bytes_hd = await res_hd_pdf.Content.ReadAsByteArrayAsync();
            Assert.True(bytes_hd.Length > 100 && bytes_hd[0] == (byte)'%' && bytes_hd[1] == (byte)'P' && bytes_hd[2] == (byte)'D' && bytes_hd[3] == (byte)'F');

            // 4. Bác sĩ khám & lưu bệnh án -> Xuất Bệnh án PDF (UC-08 / QuestPDF)
            var res_ba = await client_bs.PostAsJsonAsync("/api/medical-records", new CreateMedicalRecordRequest
            {
                AppointmentId = lh_wi.AppointmentId,
                Diagnosis = "Viêm niêm mạc dạ dày",
                Prescription = "Omeprazol 20mg"
            });
            Assert.Equal(HttpStatusCode.Created, res_ba.StatusCode);

            var res_ba_pdf = await client_bs.GetAsync($"/api/medical-records/appointment/{lh_wi.AppointmentId}/pdf");
            Assert.Equal(HttpStatusCode.OK, res_ba_pdf.StatusCode);
            Assert.Equal("application/pdf", res_ba_pdf.Content.Headers.ContentType?.MediaType);
            var bytes_ba = await res_ba_pdf.Content.ReadAsByteArrayAsync();
            Assert.True(bytes_ba.Length > 100 && bytes_ba[0] == (byte)'%' && bytes_ba[1] == (byte)'P' && bytes_ba[2] == (byte)'D' && bytes_ba[3] == (byte)'F');
        }
    }

    [Fact]
    public async Task tc_v3_05_mau_lich_uc11_quan_tri_nhan_su_cau_hinh_excel_va_bo_dinh_thoi()
    {
        var (ma_bs, _, _, token_bs) = await tao_bac_si_async("Sản Phụ Khoa V3");
        string token_admin = await tao_tai_khoan_va_dang_nhap_async("Admin", "Admin Tổng Hợp V3");
        var client_bs = tao_client(token_bs);
        var client_admin = tao_client(token_admin);

        DateOnly ngay_tuong_lai = ThoiGianHelper.lay_ngay_viet_nam_hien_tai().AddDays(6);
        int thu_vn = ngay_tuong_lai.DayOfWeek == DayOfWeek.Sunday ? 8 : (int)ngay_tuong_lai.DayOfWeek + 1;

        // 1. Bác sĩ KHÔNG được tự đăng ký lịch rảnh -> 400 BadRequest; Admin trực tiếp xếp lịch cho Bác sĩ -> 201 Created
        var res_lich_ranh_bs = await client_bs.PostAsJsonAsync("/api/schedule-templates", new CreateScheduleTemplateRequest
        {
            RequestType = "LichRanh",
            DayOfWeekNumber = thu_vn,
            StartTime = new TimeOnly(8, 0),
            EndTime = new TimeOnly(9, 30),
            Notes = "Bác sĩ thử tự xếp lịch"
        });
        Assert.Equal(HttpStatusCode.BadRequest, res_lich_ranh_bs.StatusCode);

        var res_admin_xep = await client_admin.PostAsJsonAsync("/api/schedule-templates/admin-create", new AdminCreateScheduleTemplateRequest
        {
            DoctorId = ma_bs,
            DayOfWeekNumber = thu_vn,
            StartTime = new TimeOnly(8, 0),
            EndTime = new TimeOnly(9, 30),
            FromDate = ngay_tuong_lai,
            ToDate = ngay_tuong_lai,
            Notes = "Admin xếp lịch trực tiếp"
        });
        Assert.Equal(HttpStatusCode.Created, res_admin_xep.StatusCode);

        var res_ca_bs = await _khach_http.GetFromJsonAsync<ApiResponse<List<ScheduleDto>>>(
            $"/api/schedules/doctor/{ma_bs}?date={ngay_tuong_lai:yyyy-MM-dd}", TUY_CHON_JSON);
        Assert.Equal(3, res_ca_bs!.Data!.Count); // 08:00-09:30 -> 3 ca 30p

        // Bác sĩ gửi đơn Xin nghỉ -> Admin duyệt -> tự động gỡ các ca trống trong khung nghỉ
        var res_xin_nghi = await client_bs.PostAsJsonAsync("/api/schedule-templates", new CreateScheduleTemplateRequest
        {
            RequestType = "XinNghi",
            DayOfWeekNumber = thu_vn,
            StartTime = new TimeOnly(8, 0),
            EndTime = new TimeOnly(9, 30),
            Notes = "Nghỉ công tác"
        });
        Assert.Equal(HttpStatusCode.Created, res_xin_nghi.StatusCode);
        var mau_nghi = (await res_xin_nghi.Content.ReadFromJsonAsync<ApiResponse<ScheduleTemplateDto>>(TUY_CHON_JSON))!.Data!;
        Assert.False(mau_nghi.IsActive);

        var res_duyet = await client_admin.PostAsJsonAsync($"/api/schedule-templates/{mau_nghi.TemplateId}/approve", new ApproveScheduleTemplateRequest
        {
            FromDate = ngay_tuong_lai,
            ToDate = ngay_tuong_lai
        });
        Assert.Equal(HttpStatusCode.OK, res_duyet.StatusCode);

        var res_ca_sau_nghi = await _khach_http.GetFromJsonAsync<ApiResponse<List<ScheduleDto>>>(
            $"/api/schedules/doctor/{ma_bs}?date={ngay_tuong_lai:yyyy-MM-dd}", TUY_CHON_JSON);
        Assert.Empty(res_ca_sau_nghi!.Data!);

        // 2. Admin tạo tài khoản Lễ tân (UC-14) + tự khóa chính mình bị chặn 400
        var res_tao_lt = await client_admin.PostAsJsonAsync("/api/users/staff", new CreateStaffRequest
        {
            FullName = "Lễ Tân Mới V3",
            Email = $"lt.moi.{Guid.NewGuid():N}@clinic.local",
            PhoneNumber = $"09{Random.Shared.Next(10000000, 99999999)}",
            Password = "Password@123",
            Role = "Receptionist",
            ReceptionDesk = "Quầy 2"
        });
        Assert.Equal(HttpStatusCode.Created, res_tao_lt.StatusCode);
        var user_lt = (await res_tao_lt.Content.ReadFromJsonAsync<ApiResponse<UserDto>>(TUY_CHON_JSON))!.Data!;
        Assert.StartsWith("NV", user_lt.EmployeeCode);

        var me_admin = (await client_admin.GetFromJsonAsync<ApiResponse<UserDto>>("/api/users/me", TUY_CHON_JSON))!.Data!;
        var res_tu_khoa = await client_admin.PutAsJsonAsync($"/api/users/{me_admin.UserId}/status", new UpdateUserStatusRequest
        {
            IsActive = false
        });
        Assert.Equal(HttpStatusCode.BadRequest, res_tu_khoa.StatusCode);

        // 3. Cấu hình hệ thống BR01..BR10
        var configs = (await client_admin.GetFromJsonAsync<ApiResponse<List<SystemConfigDto>>>("/api/system-configs", TUY_CHON_JSON))!.Data!;
        Assert.True(configs.Count >= 10);
        var res_upd_cfg = await client_admin.PutAsJsonAsync("/api/system-configs/BR10_CHU_KY", new UpdateSystemConfigRequest
        {
            ConfigValue = "5",
            Description = "Chu kỳ kiểm tra UC-16 (phút)"
        });
        Assert.Equal(HttpStatusCode.OK, res_upd_cfg.StatusCode);

        // 4. Xuất Excel .xlsx bằng ClosedXML (UC-15b) & Chạy 1 chu kỳ Bộ định thời (UC-16)
        var res_xlsx = await client_admin.GetAsync($"/api/dashboard/export-report?format=xlsx&fromDate={hom_nay_param(ngay_tuong_lai.AddDays(-10))}&toDate={hom_nay_param(ngay_tuong_lai)}");
        Assert.Equal(HttpStatusCode.OK, res_xlsx.StatusCode);
        var xlsx_bytes = await res_xlsx.Content.ReadAsByteArrayAsync();
        Assert.True(xlsx_bytes.Length > 100 && xlsx_bytes[0] == (byte)'P' && xlsx_bytes[1] == (byte)'K');

        var res_sched = await client_admin.PostAsync("/api/dashboard/run-scheduler", null);
        Assert.Equal(HttpStatusCode.OK, res_sched.StatusCode);
    }

    private static string hom_nay_param(DateOnly d) => d.ToString("yyyy-MM-dd");
}
