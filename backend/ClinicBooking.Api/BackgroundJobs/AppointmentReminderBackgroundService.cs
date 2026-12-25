using ClinicBooking.Api.Data;
using ClinicBooking.Api.Helpers;
using ClinicBooking.Api.Models.Entities;
using ClinicBooking.Api.Models.Enums;
using ClinicBooking.Api.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace ClinicBooking.Api.BackgroundJobs;

/// <summary>
/// Dich vu chay nen UC-16 (SD08):
/// 1. Huy lich tai kham Pending qua han xac nhan (BR05).
/// 2. Huy lich Confirmed thanh toan online qua han (BR06).
/// 3. Chuyen trang thai NoShow khi qua gio bat dau ca >= BR07 phut chua check-in.
/// 4. Gui nhac lich kham truoc 24h & 2h + nhac tai kham.
/// 5. Tu dong dong cac ca CheckedIn treo qua cuoi ngay chua lap benh an sang Expired & canh bao bac si.
/// </summary>
public class AppointmentReminderBackgroundService : BackgroundService
{
    private readonly IServiceScopeFactory _scope_factory;
    private readonly IEmailBackgroundQueue _hang_doi_email;
    private readonly ILogger<AppointmentReminderBackgroundService> _nhat_ky;

    public AppointmentReminderBackgroundService(
        IServiceScopeFactory scope_factory,
        IEmailBackgroundQueue hang_doi_email,
        ILogger<AppointmentReminderBackgroundService> nhat_ky)
    {
        _scope_factory = scope_factory;
        _hang_doi_email = hang_doi_email;
        _nhat_ky = nhat_ky;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        try
        {
            await Task.Delay(TimeSpan.FromSeconds(15), stoppingToken);
        }
        catch (OperationCanceledException)
        {
            return;
        }

        while (!stoppingToken.IsCancellationRequested)
        {
            int chu_ky_phut = 5;
            try
            {
                await xu_ly_mot_chu_ky_async(stoppingToken);
                using var pham_vi = _scope_factory.CreateScope();
                var cfg = pham_vi.ServiceProvider.GetService<ISystemConfigService>();
                if (cfg != null)
                {
                    chu_ky_phut = await cfg.lay_gia_tri_so_nguyen_async("BR10_CHU_KY", 5);
                }
            }
            catch (OperationCanceledException)
            {
                break;
            }
            catch (Exception ngoai_le)
            {
                _nhat_ky.LogWarning(ngoai_le, "Lỗi trong chu kỳ UC-16 tự động.");
            }

            try
            {
                await Task.Delay(TimeSpan.FromMinutes(Math.Max(1, chu_ky_phut)), stoppingToken);
            }
            catch (OperationCanceledException)
            {
                break;
            }
        }
    }

    public async Task<(int SoNoShow, int SoNhacLich, int SoNhacTaiKham)> xu_ly_mot_chu_ky_async(
        CancellationToken token_huy = default)
    {
        var ket_qua = await xu_ly_chu_ky_day_du_async(token_huy);
        return (ket_qua.SoNoShow, ket_qua.SoNhacLich, ket_qua.SoNhacTaiKham);
    }

    public async Task<(int SoHuyQuaHan, int SoNoShow, int SoNhacLich, int SoNhacTaiKham, int SoDongExpired)> xu_ly_chu_ky_day_du_async(
        CancellationToken token_huy = default)
    {
        using var pham_vi = _scope_factory.CreateScope();
        var ngu_canh = pham_vi.ServiceProvider.GetRequiredService<ClinicDbContext>();
        var cau_hinh = pham_vi.ServiceProvider.GetService<ISystemConfigService>();

        int br05_han_xac_nhan_gio = cau_hinh != null ? await cau_hinh.lay_gia_tri_so_nguyen_async("BR05_HAN_XAC_NHAN_TAI_KHAM", 48) : 48;
        int br06_han_thanh_toan_phut = cau_hinh != null ? await cau_hinh.lay_gia_tri_so_nguyen_async("BR06_HAN_THANH_TOAN_ONLINE", 15) : 15;
        int br07_han_checkin_phut = cau_hinh != null ? await cau_hinh.lay_gia_tri_so_nguyen_async("BR07_HAN_CHECKIN_NOSHOW", 30) : 30;

        DateTime gio_vn_hien_tai = ThoiGianHelper.lay_gio_viet_nam_hien_tai();
        DateTime utc_hien_tai = DateTime.UtcNow;
        DateOnly hom_nay = DateOnly.FromDateTime(gio_vn_hien_tai);

        int so_huy_qua_han = 0;
        int so_no_show = 0;
        int so_nhac_lich = 0;
        int so_nhac_tai_kham = 0;
        int so_dong_expired = 0;

        // 1. Huy lich tai kham Pending qua han xac nhan (BR05)
        var lich_pending = await ngu_canh.Appointments
            .Include(a => a.Patient).ThenInclude(p => p.User)
            .Include(a => a.Schedule)
            .Include(a => a.Doctor).ThenInclude(d => d.User)
            .Include(a => a.Doctor).ThenInclude(d => d.Specialty)
            .Include(a => a.Invoice)
            .Where(a => a.Status == AppointmentStatus.Pending)
            .ToListAsync(token_huy);

        foreach (var lh in lich_pending)
        {
            DateTime gio_kham = lh.Schedule.WorkDate.ToDateTime(lh.Schedule.StartTime);
            bool qua_han_xac_nhan = (utc_hien_tai - lh.CreatedAt) >= TimeSpan.FromHours(br05_han_xac_nhan_gio)
                || gio_kham <= gio_vn_hien_tai;

            if (qua_han_xac_nhan)
            {
                lh.Status = AppointmentStatus.Cancelled;
                lh.CancelReason = "Quá hạn xác nhận lịch tái khám";
                lh.CancelledAt = utc_hien_tai;
                lh.UpdatedAt = utc_hien_tai;
                lh.Schedule.IsAvailable = true;
                lh.Schedule.UpdatedAt = utc_hien_tai;
                if (lh.Invoice != null && lh.Invoice.Status == InvoiceStatus.Unpaid)
                {
                    lh.Invoice.Status = InvoiceStatus.Cancelled;
                    lh.Invoice.UpdatedAt = utc_hien_tai;
                }

                ngu_canh.AppointmentAuditLogs.Add(new AppointmentAuditLog
                {
                    AppointmentId = lh.AppointmentId,
                    Action = AuditActionType.TuDongHuyQuaHan.ToString(),
                    OldStatus = AppointmentStatus.Pending.ToString(),
                    NewStatus = AppointmentStatus.Cancelled.ToString(),
                    Description = $"Hệ thống tự động hủy lịch tái khám do quá hạn xác nhận ({br05_han_xac_nhan_gio} giờ).",
                    PerformedByName = "Hệ thống tự động",
                    CreatedAt = utc_hien_tai
                });

                await day_email_nhac_lich_async(lh, "TuDongHuyQuaHan", token_huy, "Lịch tái khám bị hủy tự động do quá hạn xác nhận.");
                so_huy_qua_han++;
            }
        }

        // 2. Xu ly lich Confirmed (qua han thanh toan online, NoShow, va nhac lich 24h/2h)
        var lich_xac_nhan = await ngu_canh.Appointments
            .Include(a => a.Patient).ThenInclude(p => p.User)
            .Include(a => a.Schedule)
            .Include(a => a.Doctor).ThenInclude(d => d.User)
            .Include(a => a.Doctor).ThenInclude(d => d.Specialty)
            .Include(a => a.Invoice)
            .Where(a => a.Status == AppointmentStatus.Confirmed)
            .ToListAsync(token_huy);

        foreach (var lh in lich_xac_nhan)
        {
            if (lh.Invoice != null && lh.Invoice.RequiresOnlinePayment && lh.Invoice.Status == InvoiceStatus.Unpaid)
            {
                DateTime moc_het_han_tt = lh.Invoice.OnlinePaymentDeadline
                    ?? lh.CreatedAt.AddMinutes(br06_han_thanh_toan_phut);

                if (utc_hien_tai >= moc_het_han_tt)
                {
                    lh.Status = AppointmentStatus.Cancelled;
                    lh.CancelReason = "Quá hạn thanh toán trực tuyến";
                    lh.CancelledAt = utc_hien_tai;
                    lh.UpdatedAt = utc_hien_tai;
                    lh.Schedule.IsAvailable = true;
                    lh.Schedule.UpdatedAt = utc_hien_tai;
                    lh.Invoice.Status = InvoiceStatus.Cancelled;
                    lh.Invoice.UpdatedAt = utc_hien_tai;

                    ngu_canh.AppointmentAuditLogs.Add(new AppointmentAuditLog
                    {
                        AppointmentId = lh.AppointmentId,
                        Action = AuditActionType.TuDongHuyQuaHan.ToString(),
                        OldStatus = AppointmentStatus.Confirmed.ToString(),
                        NewStatus = AppointmentStatus.Cancelled.ToString(),
                        Description = $"Hệ thống tự động hủy vì quá hạn thanh toán trực tuyến ({br06_han_thanh_toan_phut} phút).",
                        PerformedByName = "Hệ thống tự động",
                        CreatedAt = utc_hien_tai
                    });

                    await day_email_nhac_lich_async(lh, "TuDongHuyQuaHan", token_huy, "Lịch hẹn bị hủy tự động vì quá hạn thanh toán trực tuyến.");
                    so_huy_qua_han++;
                    continue;
                }
            }

            DateTime gio_bat_dau = lh.Schedule.WorkDate.ToDateTime(lh.Schedule.StartTime);

            if (gio_vn_hien_tai >= gio_bat_dau.AddMinutes(br07_han_checkin_phut))
            {
                lh.Status = AppointmentStatus.NoShow;
                lh.UpdatedAt = utc_hien_tai;
                ngu_canh.AppointmentAuditLogs.Add(new AppointmentAuditLog
                {
                    AppointmentId = lh.AppointmentId,
                    Action = AuditActionType.TuDongNoShow.ToString(),
                    OldStatus = AppointmentStatus.Confirmed.ToString(),
                    NewStatus = AppointmentStatus.NoShow.ToString(),
                    Description = $"Hệ thống tự động đánh dấu vắng mặt vì quá giờ khám ({lh.Schedule.WorkDate:dd/MM/yyyy} {lh.Schedule.StartTime:HH:mm}) >= {br07_han_checkin_phut} phút chưa check-in.",
                    PerformedByName = "Hệ thống tự động",
                    CreatedAt = utc_hien_tai
                });
                so_no_show++;
                continue;
            }

            TimeSpan con_lai = gio_bat_dau - gio_vn_hien_tai;
            if (con_lai > TimeSpan.Zero && con_lai <= TimeSpan.FromHours(24) && !lh.Reminded24h)
            {
                lh.Reminded24h = true;
                lh.UpdatedAt = utc_hien_tai;
                await day_email_nhac_lich_async(lh, "NhacLich24h", token_huy);
                so_nhac_lich++;
            }
            else if (con_lai > TimeSpan.Zero && con_lai <= TimeSpan.FromHours(2) && !lh.Reminded2h)
            {
                lh.Reminded2h = true;
                lh.UpdatedAt = utc_hien_tai;
                await day_email_nhac_lich_async(lh, "NhacLich2h", token_huy);
                so_nhac_lich++;
            }
        }

        // 3. Dong cac ca CheckedIn treo qua het ngay kham ma chua lap benh an -> Expired + canh bao BS
        var lich_treo = await ngu_canh.Appointments
            .Include(a => a.Patient).ThenInclude(p => p.User)
            .Include(a => a.Schedule)
            .Include(a => a.Doctor).ThenInclude(d => d.User)
            .Include(a => a.Doctor).ThenInclude(d => d.Specialty)
            .Include(a => a.MedicalRecord)
            .Where(a => a.Status == AppointmentStatus.CheckedIn
                && a.MedicalRecord == null
                && a.Schedule.WorkDate < hom_nay)
            .ToListAsync(token_huy);

        foreach (var lh in lich_treo)
        {
            lh.Status = AppointmentStatus.Expired;
            lh.UpdatedAt = utc_hien_tai;
            ngu_canh.AppointmentAuditLogs.Add(new AppointmentAuditLog
            {
                AppointmentId = lh.AppointmentId,
                Action = AuditActionType.TuDongDongQuaHan.ToString(),
                OldStatus = AppointmentStatus.CheckedIn.ToString(),
                NewStatus = AppointmentStatus.Expired.ToString(),
                Description = "Hết ngày khám nhưng chưa lập hồ sơ bệnh án — hệ thống tự đóng sang trạng thái Expired.",
                PerformedByName = "Hệ thống tự động",
                CreatedAt = utc_hien_tai
            });

            if (!string.IsNullOrWhiteSpace(lh.Doctor.User.Email))
            {
                await _hang_doi_email.day_vao_hang_doi_async(new EmailThongBaoModel
                {
                    LoaiEmail = "CanhBaoThieuBenhAn",
                    EmailNguoiNhan = lh.Doctor.User.Email,
                    TenBenhNhan = lh.Doctor.User.FullName,
                    MaLichHen = lh.AppointmentCode,
                    TenBacSi = lh.Doctor.User.FullName,
                    ChuyenKhoa = lh.Doctor.Specialty.SpecialtyName,
                    PhongKham = lh.Doctor.ClinicRoom ?? "Phòng khám",
                    NgayKham = lh.Schedule.WorkDate,
                    GioBatDau = lh.Schedule.StartTime,
                    GioKetThuc = lh.Schedule.EndTime,
                    GhiChuThem = $"Cảnh báo: Bệnh nhân {lh.Patient.User.FullName} đã check-in ngày {lh.Schedule.WorkDate:dd/MM/yyyy} nhưng chưa có bệnh án. Ca đã đóng sang Expired."
                }, token_huy);
            }
            so_dong_expired++;
        }

        // 4. Nhac tai kham
        DateOnly ngay_mai = hom_nay.AddDays(1);
        var benh_an_tai_kham = await ngu_canh.MedicalRecords
            .Include(m => m.Appointment).ThenInclude(a => a.Patient).ThenInclude(p => p.User)
            .Include(m => m.Appointment).ThenInclude(a => a.Doctor).ThenInclude(d => d.User)
            .Include(m => m.Appointment).ThenInclude(a => a.Doctor).ThenInclude(d => d.Specialty)
            .Where(m => m.FollowUpDate != null
                && !m.FollowUpReminded
                && m.FollowUpDate >= hom_nay
                && m.FollowUpDate <= ngay_mai)
            .ToListAsync(token_huy);

        foreach (var ba in benh_an_tai_kham)
        {
            ba.FollowUpReminded = true;
            ba.UpdatedAt = utc_hien_tai;
            so_nhac_tai_kham++;

            var benh_nhan = ba.Appointment.Patient.User;
            if (!string.IsNullOrWhiteSpace(benh_nhan.Email) && !benh_nhan.Email.EndsWith("@phone.clinic.local"))
            {
                await _hang_doi_email.day_vao_hang_doi_async(new EmailThongBaoModel
                {
                    LoaiEmail = "NhacTaiKham",
                    EmailNguoiNhan = benh_nhan.Email,
                    TenBenhNhan = benh_nhan.FullName,
                    MaLichHen = ba.Appointment.AppointmentCode,
                    TenBacSi = ba.Appointment.Doctor.User.FullName,
                    ChuyenKhoa = ba.Appointment.Doctor.Specialty.SpecialtyName,
                    PhongKham = ba.Appointment.Doctor.ClinicRoom ?? "Đang cập nhật",
                    NgayKham = ba.FollowUpDate!.Value,
                    GhiChuThem = $"Chẩn đoán lần trước: {ba.Diagnosis}. Bạn có thể kiểm tra lại lịch tái khám trên ClinicBooking."
                }, token_huy);
            }
        }

        if (so_huy_qua_han > 0 || so_no_show > 0 || so_nhac_lich > 0 || so_nhac_tai_kham > 0 || so_dong_expired > 0)
        {
            await ngu_canh.SaveChangesAsync(token_huy);
            _nhat_ky.LogInformation(
                "Chu kỳ UC-16 hoàn tất: {Huy} hủy quá hạn, {NoShow} NoShow, {NhacLich} nhắc lịch, {NhacTaiKham} nhắc tái khám, {Expired} đóng ca treo.",
                so_huy_qua_han,
                so_no_show,
                so_nhac_lich,
                so_nhac_tai_kham,
                so_dong_expired);
        }

        return (so_huy_qua_han, so_no_show, so_nhac_lich, so_nhac_tai_kham, so_dong_expired);
    }

    private async Task day_email_nhac_lich_async(
        Appointment lh,
        string loai_email,
        CancellationToken token_huy,
        string? ghi_chu = null)
    {
        var nguoi_dung_bn = lh.Patient.User;
        if (!string.IsNullOrWhiteSpace(nguoi_dung_bn.Email) && !nguoi_dung_bn.Email.EndsWith("@phone.clinic.local"))
        {
            await _hang_doi_email.day_vao_hang_doi_async(new EmailThongBaoModel
            {
                LoaiEmail = loai_email,
                EmailNguoiNhan = nguoi_dung_bn.Email,
                TenBenhNhan = nguoi_dung_bn.FullName,
                MaLichHen = lh.AppointmentCode,
                TenBacSi = lh.Doctor.User.FullName,
                ChuyenKhoa = lh.Doctor.Specialty.SpecialtyName,
                PhongKham = lh.Doctor.ClinicRoom ?? "Đang cập nhật",
                NgayKham = lh.Schedule.WorkDate,
                GioBatDau = lh.Schedule.StartTime,
                GioKetThuc = lh.Schedule.EndTime,
                MaQr = lh.QRCode,
                GhiChuThem = ghi_chu
            }, token_huy);
        }
    }
}