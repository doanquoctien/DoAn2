using ClinicBooking.Api.BackgroundJobs;
using ClinicBooking.Api.Data;
using ClinicBooking.Api.Helpers;
using ClinicBooking.Api.Models.Dtos;
using ClinicBooking.Api.Models.Entities;
using ClinicBooking.Api.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace ClinicBooking.Api.Services;

public class ScheduleTemplateService : IScheduleTemplateService
{
    private readonly ClinicDbContext _ngu_canh;
    private readonly ISystemConfigService _cau_hinh_he_thong;
    private readonly IEmailBackgroundQueue _hang_doi_email;
    private readonly IClinicRealtimeNotifier? _thong_bao_realtime;

    public ScheduleTemplateService(
        ClinicDbContext ngu_canh,
        ISystemConfigService cau_hinh_he_thong,
        IEmailBackgroundQueue hang_doi_email,
        IClinicRealtimeNotifier? thong_bao_realtime = null)
    {
        _ngu_canh = ngu_canh;
        _cau_hinh_he_thong = cau_hinh_he_thong;
        _hang_doi_email = hang_doi_email;
        _thong_bao_realtime = thong_bao_realtime;
    }

    public async Task<ScheduleTemplateDto> dang_ky_mau_lich_async(int ma_nguoi_dung, CreateScheduleTemplateRequest yeu_cau)
    {
        var bac_si = await _ngu_canh.Doctors
            .Include(d => d.User)
            .Include(d => d.Specialty)
            .FirstOrDefaultAsync(d => d.UserId == ma_nguoi_dung)
            ?? throw new KhongCoQuyenException("Tài khoản không phải bác sĩ.");

        int thoi_luong_ca = await _cau_hinh_he_thong.lay_gia_tri_so_nguyen_async("BR01_THOI_LUONG_CA", 30);

        if (yeu_cau.EndTime <= yeu_cau.StartTime ||
            (yeu_cau.EndTime - yeu_cau.StartTime).TotalMinutes < thoi_luong_ca)
        {
            throw new NghiepVuException($"Khung lịch không hợp lệ (tối thiểu {thoi_luong_ca} phút).");
        }

        string loai = string.IsNullOrWhiteSpace(yeu_cau.RequestType)
            ? "XinNghi"
            : yeu_cau.RequestType.Trim();

        if (!loai.Equals("XinNghi", StringComparison.OrdinalIgnoreCase))
        {
            throw new NghiepVuException("Bác sĩ chỉ có thể đăng ký xin nghỉ. Lịch làm việc do Quản trị viên xếp và điều phối.");
        }

        var mau = new ScheduleTemplate
        {
            DoctorId = bac_si.DoctorId,
            RequestType = "XinNghi",
            DayOfWeekNumber = yeu_cau.DayOfWeekNumber,
            StartTime = yeu_cau.StartTime,
            EndTime = yeu_cau.EndTime,
            SlotDurationMinutes = thoi_luong_ca,
            IsActive = false,
            Notes = yeu_cau.Notes?.Trim(),
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow,
            Doctor = bac_si
        };

        await _ngu_canh.ScheduleTemplates.AddAsync(mau);
        await _ngu_canh.SaveChangesAsync();

        return chuyen_sang_dto(mau);
    }

    public async Task<IReadOnlyList<ScheduleTemplateDto>> lay_cua_bac_si_async(int ma_nguoi_dung)
    {
        var bac_si = await _ngu_canh.Doctors.AsNoTracking().FirstOrDefaultAsync(d => d.UserId == ma_nguoi_dung)
            ?? throw new KhongCoQuyenException("Tài khoản không phải bác sĩ.");

        var danh_sach = await _ngu_canh.ScheduleTemplates
            .AsNoTracking()
            .Include(m => m.Doctor).ThenInclude(d => d.User)
            .Include(m => m.Doctor).ThenInclude(d => d.Specialty)
            .Where(m => m.DoctorId == bac_si.DoctorId)
            .OrderByDescending(m => m.CreatedAt)
            .ToListAsync();

        return danh_sach.Select(chuyen_sang_dto).ToList();
    }

    public async Task<IReadOnlyList<ScheduleTemplateDto>> lay_tat_ca_async(bool? chi_cho_duyet = null)
    {
        var truy_van = _ngu_canh.ScheduleTemplates
            .AsNoTracking()
            .Include(m => m.Doctor).ThenInclude(d => d.User)
            .Include(m => m.Doctor).ThenInclude(d => d.Specialty)
            .AsQueryable();

        if (chi_cho_duyet == true)
        {
            truy_van = truy_van.Where(m => !m.IsActive);
        }

        var danh_sach = await truy_van
            .OrderBy(m => m.IsActive)
            .ThenByDescending(m => m.CreatedAt)
            .ToListAsync();

        return danh_sach.Select(chuyen_sang_dto).ToList();
    }

    public async Task<(ScheduleTemplateDto MauLich, IReadOnlyList<ScheduleDto> CaMoi)> duyet_va_sinh_ca_async(
        int ma_mau_lich,
        ApproveScheduleTemplateRequest yeu_cau)
    {
        var mau = await _ngu_canh.ScheduleTemplates
            .Include(m => m.Doctor).ThenInclude(d => d.User)
            .Include(m => m.Doctor).ThenInclude(d => d.Specialty)
            .FirstOrDefaultAsync(m => m.TemplateId == ma_mau_lich)
            ?? throw new KhongTimThayException("Không tìm thấy mẫu lịch định kỳ.");

        if (yeu_cau.ToDate < yeu_cau.FromDate)
        {
            throw new NghiepVuException("Khoảng thời gian sinh ca không hợp lệ.");
        }

        mau.IsActive = true;
        mau.UpdatedAt = DateTime.UtcNow;

        if (mau.RequestType == "XinNghi")
        {
            await xoa_ca_trong_khung_nghi_async(mau, yeu_cau.FromDate, yeu_cau.ToDate);
            await _ngu_canh.SaveChangesAsync();
            await gui_thong_bao_xep_lich_async(mau, yeu_cau.FromDate, yeu_cau.ToDate, 0);
            return (chuyen_sang_dto(mau), Array.Empty<ScheduleDto>());
        }

        var ca_moi = await sinh_ca_tu_mau_async(mau, yeu_cau.FromDate, yeu_cau.ToDate);
        await _ngu_canh.SaveChangesAsync();

        await gui_thong_bao_xep_lich_async(mau, yeu_cau.FromDate, yeu_cau.ToDate, ca_moi.Count);

        return (chuyen_sang_dto(mau), ca_moi.Select(chuyen_ca_sang_dto).ToList());
    }

    public async Task<(ScheduleTemplateDto MauLich, IReadOnlyList<ScheduleDto> CaMoi)> tao_va_sinh_ca_truc_tiep_async(
        AdminCreateScheduleTemplateRequest yeu_cau)
    {
        if (yeu_cau.ToDate < yeu_cau.FromDate)
        {
            throw new NghiepVuException("Khoảng thời gian sinh ca không hợp lệ.");
        }

        var bac_si = await _ngu_canh.Doctors
            .Include(d => d.User)
            .Include(d => d.Specialty)
            .FirstOrDefaultAsync(d => d.DoctorId == yeu_cau.DoctorId)
            ?? throw new KhongTimThayException("Không tìm thấy bác sĩ.");

        int thoi_luong_ca = await _cau_hinh_he_thong.lay_gia_tri_so_nguyen_async("BR01_THOI_LUONG_CA", 30);
        if (yeu_cau.EndTime <= yeu_cau.StartTime || (yeu_cau.EndTime - yeu_cau.StartTime).TotalMinutes < thoi_luong_ca)
        {
            throw new NghiepVuException($"Khung giờ tối thiểu {thoi_luong_ca} phút.");
        }

        var mau = new ScheduleTemplate
        {
            DoctorId = bac_si.DoctorId,
            RequestType = "LichRanh",
            DayOfWeekNumber = yeu_cau.DayOfWeekNumber,
            StartTime = yeu_cau.StartTime,
            EndTime = yeu_cau.EndTime,
            SlotDurationMinutes = thoi_luong_ca,
            IsActive = true,
            Notes = string.IsNullOrWhiteSpace(yeu_cau.Notes) ? "Admin xếp lịch trực tiếp" : yeu_cau.Notes.Trim(),
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow,
            Doctor = bac_si
        };

        await _ngu_canh.ScheduleTemplates.AddAsync(mau);
        await _ngu_canh.SaveChangesAsync();

        var ca_moi = await sinh_ca_tu_mau_async(mau, yeu_cau.FromDate, yeu_cau.ToDate);
        await _ngu_canh.SaveChangesAsync();

        await gui_thong_bao_xep_lich_async(mau, yeu_cau.FromDate, yeu_cau.ToDate, ca_moi.Count);

        return (chuyen_sang_dto(mau), ca_moi.Select(chuyen_ca_sang_dto).ToList());
    }

    private async Task xoa_ca_trong_khung_nghi_async(ScheduleTemplate mau, DateOnly tu_ngay, DateOnly den_ngay)
    {
        DateOnly hom_nay = ThoiGianHelper.lay_ngay_viet_nam_hien_tai();
        DateOnly ngay_bat_dau = tu_ngay < hom_nay ? hom_nay : tu_ngay;

        var danh_sach_ca = await _ngu_canh.Schedules
            .Include(s => s.Appointments)
            .Where(s =>
                s.DoctorId == mau.DoctorId &&
                s.WorkDate >= ngay_bat_dau &&
                s.WorkDate <= den_ngay &&
                s.IsAvailable &&
                s.StartTime < mau.EndTime &&
                s.EndTime > mau.StartTime)
            .ToListAsync();

        foreach (var ca in danh_sach_ca)
        {
            int thu_vn = ca.WorkDate.DayOfWeek == DayOfWeek.Sunday ? 8 : ((int)ca.WorkDate.DayOfWeek + 1);
            if (thu_vn != mau.DayOfWeekNumber)
            {
                continue;
            }

            if (!ca.Appointments.Any())
            {
                _ngu_canh.Schedules.Remove(ca);
            }
            else
            {
                ca.IsAvailable = false;
                ca.UpdatedAt = DateTime.UtcNow;
            }
        }
    }

    private async Task<List<Schedule>> sinh_ca_tu_mau_async(ScheduleTemplate mau, DateOnly tu_ngay, DateOnly den_ngay)
    {
        var ket_qua = new List<Schedule>();
        if (mau.RequestType == "XinNghi")
        {
            return ket_qua;
        }

        DateOnly hom_nay = ThoiGianHelper.lay_ngay_viet_nam_hien_tai();
        DateOnly ngay_bat_dau = tu_ngay < hom_nay ? hom_nay : tu_ngay;
        int thoi_luong = mau.SlotDurationMinutes > 0 ? mau.SlotDurationMinutes : 30;
        var buoc_nhay = TimeSpan.FromMinutes(thoi_luong);

        for (var ngay = ngay_bat_dau; ngay <= den_ngay; ngay = ngay.AddDays(1))
        {
            int thu_vn = ngay.DayOfWeek == DayOfWeek.Sunday ? 8 : ((int)ngay.DayOfWeek + 1);
            if (thu_vn != mau.DayOfWeekNumber)
            {
                continue;
            }

            var gio = mau.StartTime;
            while (gio.ToTimeSpan() + buoc_nhay <= mau.EndTime.ToTimeSpan())
            {
                var gio_kt = gio.AddMinutes(thoi_luong);
                bool bi_trung = await _ngu_canh.Schedules.AnyAsync(s =>
                    s.DoctorId == mau.DoctorId &&
                    s.WorkDate == ngay &&
                    s.StartTime < gio_kt &&
                    s.EndTime > gio);

                if (!bi_trung)
                {
                    var ca = new Schedule
                    {
                        DoctorId = mau.DoctorId,
                        TemplateId = mau.TemplateId,
                        WorkDate = ngay,
                        StartTime = gio,
                        EndTime = gio_kt,
                        DurationMinutes = thoi_luong,
                        StartDateTime = ngay.ToDateTime(gio),
                        EndDateTime = ngay.ToDateTime(gio_kt),
                        IsAvailable = true,
                        CreatedAt = DateTime.UtcNow,
                        UpdatedAt = DateTime.UtcNow
                    };
                    ket_qua.Add(ca);
                    await _ngu_canh.Schedules.AddAsync(ca);
                }

                gio = gio_kt;
            }
        }

        return ket_qua;
    }

    private async Task gui_thong_bao_xep_lich_async(ScheduleTemplate mau, DateOnly tu_ngay, DateOnly den_ngay, int so_ca)
    {
        if (_thong_bao_realtime != null)
        {
            await _thong_bao_realtime.thong_bao_khung_gio_thay_doi_async(mau.DoctorId, tu_ngay, "DuyetMauLich");
        }

        string ghi_chu_email = mau.RequestType == "XinNghi"
            ? $"Đơn xin nghỉ Thứ {(mau.DayOfWeekNumber == 8 ? "CN" : mau.DayOfWeekNumber)} ({mau.StartTime:HH:mm}-{mau.EndTime:HH:mm}) từ {tu_ngay:dd/MM/yyyy} đến {den_ngay:dd/MM/yyyy} đã được Quản trị viên duyệt."
            : $"Mẫu lịch Thứ {(mau.DayOfWeekNumber == 8 ? "CN" : mau.DayOfWeekNumber)} ({mau.StartTime:HH:mm}-{mau.EndTime:HH:mm}) đã được duyệt từ {tu_ngay:dd/MM/yyyy} đến {den_ngay:dd/MM/yyyy}. Đã sinh {so_ca} ca làm việc.";

        string? email_bs = mau.Doctor.User?.Email;
        if (!string.IsNullOrWhiteSpace(email_bs) && !email_bs.EndsWith("@phone.clinic.local"))
        {
            await _hang_doi_email.day_vao_hang_doi_async(new EmailThongBaoModel
            {
                LoaiEmail = "ThongBaoLichLamViec",
                EmailNguoiNhan = email_bs,
                TenBenhNhan = mau.Doctor.User?.FullName ?? "Bác sĩ",
                MaLichHen = $"ML-{mau.TemplateId}",
                TenBacSi = mau.Doctor.User?.FullName ?? "Bác sĩ",
                ChuyenKhoa = mau.Doctor.Specialty?.SpecialtyName ?? "Đa khoa",
                PhongKham = mau.Doctor.ClinicRoom ?? "Phòng khám",
                NgayKham = tu_ngay,
                GioBatDau = mau.StartTime,
                GioKetThuc = mau.EndTime,
                GhiChuThem = ghi_chu_email
            });
        }
    }

    private static ScheduleTemplateDto chuyen_sang_dto(ScheduleTemplate m) => new()
    {
        TemplateId = m.TemplateId,
        DoctorId = m.DoctorId,
        DoctorName = m.Doctor.User?.FullName ?? string.Empty,
        SpecialtyName = m.Doctor.Specialty?.SpecialtyName ?? string.Empty,
        RequestType = m.RequestType,
        DayOfWeekNumber = m.DayOfWeekNumber,
        StartTime = m.StartTime,
        EndTime = m.EndTime,
        SlotDurationMinutes = m.SlotDurationMinutes,
        IsActive = m.IsActive,
        Notes = m.Notes,
        CreatedAt = DateTime.SpecifyKind(m.CreatedAt, DateTimeKind.Utc)
    };

    private static ScheduleDto chuyen_ca_sang_dto(Schedule s) => new()
    {
        ScheduleId = s.ScheduleId,
        DoctorId = s.DoctorId,
        WorkDate = s.WorkDate,
        StartTime = s.StartTime,
        EndTime = s.EndTime,
        IsAvailable = s.IsAvailable
    };
}