using ClinicBooking.Api.BackgroundJobs;
using ClinicBooking.Api.Helpers;
using ClinicBooking.Api.Models.Dtos;
using ClinicBooking.Api.Models.Entities;
using ClinicBooking.Api.Models.Enums;
using ClinicBooking.Api.Repositories.Interfaces;
using ClinicBooking.Api.Services;
using Microsoft.Extensions.Logging;
using Moq;

namespace ClinicBooking.Tests.UnitTests;

public class AppointmentServiceTests
{
    private readonly Mock<IAppointmentRepository> _kho_lich_hen_gia = new();
    private readonly Mock<IScheduleRepository> _kho_khung_gio_gia = new();
    private readonly Mock<IDoctorRepository> _kho_bac_si_gia = new();
    private readonly Mock<IUserRepository> _kho_nguoi_dung_gia = new();
    private readonly Mock<IEmailBackgroundQueue> _hang_doi_email_gia = new();
    private readonly Mock<ILogger<AppointmentService>> _nhat_ky_gia = new();

    private AppointmentService tao_dich_vu()
    {
        return new AppointmentService(
            _kho_lich_hen_gia.Object,
            _kho_khung_gio_gia.Object,
            _kho_bac_si_gia.Object,
            _kho_nguoi_dung_gia.Object,
            _hang_doi_email_gia.Object,
            _nhat_ky_gia.Object);
    }

    [Fact]
    public async Task huy_lich_truoc_gio_hen_duoi_2_tieng_thi_bi_tu_choi()
    {
        DateTime gio_vn_hien_tai = ThoiGianHelper.lay_gio_viet_nam_hien_tai();
        DateTime gio_kham = gio_vn_hien_tai.AddMinutes(45);

        var lich_hen = new Appointment
        {
            AppointmentId = 1,
            PatientId = 10,
            DoctorId = 2,
            Status = AppointmentStatus.Confirmed,
            Schedule = new Schedule
            {
                ScheduleId = 5,
                WorkDate = DateOnly.FromDateTime(gio_kham),
                StartTime = TimeOnly.FromDateTime(gio_kham),
                EndTime = TimeOnly.FromDateTime(gio_kham.AddMinutes(30)),
                IsAvailable = false
            }
        };

        _kho_lich_hen_gia.Setup(k => k.lay_theo_id_async(1)).ReturnsAsync(lich_hen);

        var dich_vu = tao_dich_vu();

        await Assert.ThrowsAsync<NghiepVuException>(() =>
            dich_vu.huy_lich_hen_async(1, 10, UserRole.Patient.ToString(), new CancelAppointmentRequest()));
    }

    [Fact]
    public async Task huy_lich_truoc_gio_hen_tren_2_tieng_thi_mo_lai_khung_gio()
    {
        DateTime gio_vn_hien_tai = ThoiGianHelper.lay_gio_viet_nam_hien_tai();
        DateTime gio_kham = gio_vn_hien_tai.AddHours(5);

        var lich_hen = new Appointment
        {
            AppointmentId = 1,
            AppointmentCode = "APT-20261112-001",
            PatientId = 10,
            DoctorId = 2,
            Status = AppointmentStatus.Confirmed,
            QRCode = "token_qr_ngau_nhien",
            Patient = new Patient
            {
                PatientId = 10,
                User = new User { UserId = 10, FullName = "Nguyễn Văn A", Email = "a@example.com" }
            },
            Doctor = new Doctor
            {
                DoctorId = 2,
                User = new User { FullName = "BS. Trần B" },
                Specialty = new Specialty { SpecialtyName = "Nội tổng quát" }
            },
            Schedule = new Schedule
            {
                ScheduleId = 5,
                WorkDate = DateOnly.FromDateTime(gio_kham),
                StartTime = TimeOnly.FromDateTime(gio_kham),
                EndTime = TimeOnly.FromDateTime(gio_kham.AddMinutes(30)),
                IsAvailable = false
            }
        };

        _kho_lich_hen_gia.Setup(k => k.lay_theo_id_async(1)).ReturnsAsync(lich_hen);

        var dich_vu = tao_dich_vu();
        var ket_qua = await dich_vu.huy_lich_hen_async(1, 10, UserRole.Patient.ToString(), new CancelAppointmentRequest
        {
            CancelReason = "Bận việc gia đình"
        });

        Assert.Equal("Cancelled", ket_qua.Status);
        Assert.True(lich_hen.Schedule.IsAvailable);
        _kho_lich_hen_gia.Verify(k => k.luu_thay_doi_async(), Times.Once);
    }

    [Fact]
    public async Task check_in_qr_sai_ngay_thi_bi_tu_choi()
    {
        DateOnly ngay_mai = ThoiGianHelper.lay_ngay_viet_nam_hien_tai().AddDays(1);
        var lich_hen = new Appointment
        {
            AppointmentId = 1,
            DoctorId = 2,
            Status = AppointmentStatus.Confirmed,
            QRCode = "qr_hop_le",
            Schedule = new Schedule { WorkDate = ngay_mai }
        };

        _kho_lich_hen_gia.Setup(k => k.lay_theo_ma_qr_hoac_ma_hen_async("qr_hop_le")).ReturnsAsync(lich_hen);

        var dich_vu = tao_dich_vu();

        await Assert.ThrowsAsync<NghiepVuException>(() =>
            dich_vu.check_in_qr_async(99, UserRole.Receptionist.ToString(), new CheckInQrRequest { Code = "qr_hop_le" }));
    }

    [Fact]
    public async Task check_in_qr_bang_tai_khoan_bac_si_bi_tu_choi()
    {
        var dich_vu = tao_dich_vu();

        await Assert.ThrowsAsync<KhongCoQuyenException>(() =>
            dich_vu.check_in_qr_async(99, UserRole.Doctor.ToString(), new CheckInQrRequest { Code = "qr_hop_le" }));
    }

    [Fact]
    public void chuyen_trang_thai_khong_hop_le_thi_bao_loi()
    {
        Assert.Throws<NghiepVuException>(() =>
            AppointmentService.kiem_tra_chuyen_trang_thai(AppointmentStatus.Completed, AppointmentStatus.Cancelled));
    }
}
