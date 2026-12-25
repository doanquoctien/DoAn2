using ClinicBooking.Api.BackgroundJobs;
using ClinicBooking.Api.Helpers;
using ClinicBooking.Api.Models.Dtos;
using ClinicBooking.Api.Models.Entities;
using ClinicBooking.Api.Models.Enums;
using ClinicBooking.Api.Repositories.Interfaces;
using ClinicBooking.Api.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace ClinicBooking.Api.Services;

public class AppointmentService : IAppointmentService
{
    private const int MAC_DINH_BR02_HAN_HUY_GIO = 2;
    private const int MAC_DINH_BR03_HAN_DOI_GIO = 4;
    private const int MAC_DINH_BR04_HAN_DE_XUAT_GIO = 12;
    private const int MAC_DINH_BR06_HAN_THANH_TOAN_PHUT = 15;
    private const int MAC_DINH_BR08_HAN_HOAN_TAC_PHUT = 5;

    private readonly IAppointmentRepository _kho_lich_hen;
    private readonly IScheduleRepository _kho_khung_gio;
    private readonly IDoctorRepository _kho_bac_si;
    private readonly IUserRepository _kho_nguoi_dung;
    private readonly IEmailBackgroundQueue _hang_doi_email;
    private readonly ILogger<AppointmentService> _nhat_ky;
    private readonly IClinicRealtimeNotifier? _thong_bao_realtime;
    private readonly ISystemConfigService? _cau_hinh_he_thong;
    private readonly ICongThanhToanService? _cong_thanh_toan;

    public AppointmentService(
        IAppointmentRepository kho_lich_hen,
        IScheduleRepository kho_khung_gio,
        IDoctorRepository kho_bac_si,
        IUserRepository kho_nguoi_dung,
        IEmailBackgroundQueue hang_doi_email,
        ILogger<AppointmentService> nhat_ky,
        IClinicRealtimeNotifier? thong_bao_realtime = null,
        ISystemConfigService? cau_hinh_he_thong = null,
        ICongThanhToanService? cong_thanh_toan = null)
    {
        _kho_lich_hen = kho_lich_hen;
        _kho_khung_gio = kho_khung_gio;
        _kho_bac_si = kho_bac_si;
        _kho_nguoi_dung = kho_nguoi_dung;
        _hang_doi_email = hang_doi_email;
        _nhat_ky = nhat_ky;
        _thong_bao_realtime = thong_bao_realtime;
        _cau_hinh_he_thong = cau_hinh_he_thong;
        _cong_thanh_toan = cong_thanh_toan;
    }

    public async Task<AppointmentDto> dat_lich_kham_async(int ma_benh_nhan, CreateAppointmentRequest yeu_cau)
    {
        var benh_nhan = await _kho_nguoi_dung.lay_theo_id_async(ma_benh_nhan)
            ?? throw new KhongTimThayException("Không tìm thấy tài khoản bệnh nhân.");

        FamilyMember? nguoi_than = null;
        if (yeu_cau.FamilyMemberId.HasValue)
        {
            nguoi_than = await _kho_lich_hen.lay_nguoi_than_cua_benh_nhan_async(yeu_cau.FamilyMemberId.Value, ma_benh_nhan)
                ?? throw new KhongTimThayException("Không tìm thấy hồ sơ người thân thuộc tài khoản của bạn.");
        }

        PaymentMethod? phuong_thuc_online = null;
        if (!string.IsNullOrWhiteSpace(yeu_cau.PaymentMethod)
            && !yeu_cau.PaymentMethod.Equals("Counter", StringComparison.OrdinalIgnoreCase)
            && !yeu_cau.PaymentMethod.Equals("Cash", StringComparison.OrdinalIgnoreCase))
        {
            if (!Enum.TryParse<PaymentMethod>(yeu_cau.PaymentMethod, true, out var pt_enum)
                || pt_enum == PaymentMethod.Cash)
            {
                throw new NghiepVuException("Phương thức thanh toán trực tuyến phải là VNPay hoặc VietQR.");
            }
            phuong_thuc_online = pt_enum;
        }

        int han_thanh_toan_phut = await lay_tham_so_so_nguyen_async("BR06_HAN_THANH_TOAN_ONLINE", MAC_DINH_BR06_HAN_THANH_TOAN_PHUT);

        await using var giao_dich = await _kho_lich_hen.bat_dau_giao_dich_async();
        try
        {
            var khung_gio = await _kho_khung_gio.lay_theo_id_async(yeu_cau.ScheduleId)
                ?? throw new KhongTimThayException("Không tìm thấy khung giờ khám.");

            if (!khung_gio.Doctor.IsActive || !khung_gio.Doctor.User.IsActive)
            {
                throw new NghiepVuException("Bác sĩ hiện không tiếp nhận lịch khám.");
            }

            if (!khung_gio.IsAvailable)
            {
                throw new NghiepVuException("Khung giờ vừa được người khác đặt.", StatusCodes.Status409Conflict);
            }

            DateTime gio_kham_du_kien = khung_gio.WorkDate.ToDateTime(khung_gio.StartTime);
            if (gio_kham_du_kien <= ThoiGianHelper.lay_gio_viet_nam_hien_tai())
            {
                throw new NghiepVuException("Không thể đặt lịch cho khung giờ đã qua.");
            }

            bool bi_trung_gio = await _kho_lich_hen.kiem_tra_trung_khung_gio_async(
                ma_benh_nhan,
                nguoi_than?.FamilyMemberId,
                khung_gio.WorkDate,
                khung_gio.StartTime,
                khung_gio.EndTime);
            if (bi_trung_gio)
            {
                throw new NghiepVuException("Bạn hoặc người thân đã có lịch hẹn trùng khung giờ này.", StatusCodes.Status409Conflict);
            }

            int so_thu_tu = await _kho_lich_hen.dem_so_lich_hen_trong_ngay_async(khung_gio.WorkDate) + 1;
            string ma_lich_hen = $"APT-{khung_gio.WorkDate:yyyyMMdd}-{so_thu_tu:D3}-{Random.Shared.Next(10, 99)}";
            string ma_qr = QrHelper.sinh_ma_qr_ngau_nhien();

            var hoa_don = new Invoice
            {
                TotalAmount = khung_gio.Doctor.ConsultationFee,
                Status = InvoiceStatus.Unpaid,
                RequiresOnlinePayment = phuong_thuc_online.HasValue,
                OnlinePaymentDeadline = phuong_thuc_online.HasValue
                    ? DateTime.UtcNow.AddMinutes(han_thanh_toan_phut)
                    : null,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            var lich_hen = new Appointment
            {
                AppointmentCode = ma_lich_hen,
                PatientId = ma_benh_nhan,
                FamilyMemberId = nguoi_than?.FamilyMemberId,
                ScheduleId = khung_gio.ScheduleId,
                DoctorId = khung_gio.DoctorId,
                Fee = khung_gio.Doctor.ConsultationFee,
                Status = AppointmentStatus.Confirmed,
                QRCode = ma_qr,
                Symptom = yeu_cau.Symptom?.Trim(),
                Invoice = hoa_don,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            khung_gio.IsAvailable = false;
            khung_gio.UpdatedAt = DateTime.UtcNow;

            await _kho_lich_hen.them_async(lich_hen);
            await _kho_lich_hen.luu_thay_doi_async();

            if (phuong_thuc_online.HasValue && !yeu_cau.SimulateOnlinePendingTimeout)
            {
                var cong = _cong_thanh_toan ?? new MockPaymentGatewayService();
                var ket_qua_tt = await cong.khoi_tao_thanh_toan_async(
                    hoa_don.InvoiceId,
                    hoa_don.TotalAmount,
                    phuong_thuc_online.Value,
                    yeu_cau.SimulatePaymentSuccess);

                hoa_don.Payments.Add(new Payment
                {
                    InvoiceId = hoa_don.InvoiceId,
                    Amount = hoa_don.TotalAmount,
                    Method = phuong_thuc_online.Value,
                    ExternalTransactionCode = ket_qua_tt.MaGiaoDich,
                    IsSuccess = ket_qua_tt.ThanhCong,
                    PaidAt = DateTime.UtcNow
                });

                if (!ket_qua_tt.ThanhCong)
                {
                    await giao_dich.RollbackAsync();
                    throw new NghiepVuException("Thanh toán trực tuyến thất bại. Vui lòng thử lại hoặc chọn thanh toán tại quầy.");
                }

                hoa_don.Status = InvoiceStatus.Paid;
                hoa_don.UpdatedAt = DateTime.UtcNow;
            }

            string mo_ta_tt = phuong_thuc_online.HasValue
                ? (hoa_don.Status == InvoiceStatus.Paid ? $" (Đã thanh toán {phuong_thuc_online.Value})" : $" (Chờ thanh toán {phuong_thuc_online.Value})")
                : " (Thanh toán tại quầy)";

            string mo_ta_dat = nguoi_than != null
                ? $"Đặt lịch khám hộ cho {nguoi_than.FullName} ({nguoi_than.Relationship}) vào {khung_gio.WorkDate:dd/MM/yyyy} ({khung_gio.StartTime:HH:mm}-{khung_gio.EndTime:HH:mm}){mo_ta_tt}."
                : $"Đặt lịch khám vào {khung_gio.WorkDate:dd/MM/yyyy} ({khung_gio.StartTime:HH:mm}-{khung_gio.EndTime:HH:mm}){mo_ta_tt}.";

            await _kho_lich_hen.them_nhat_ky_async(new AppointmentAuditLog
            {
                AppointmentId = lich_hen.AppointmentId,
                Action = AuditActionType.DatLich.ToString(),
                OldStatus = null,
                NewStatus = AppointmentStatus.Confirmed.ToString(),
                Description = mo_ta_dat,
                PerformedByUserId = ma_benh_nhan,
                PerformedByName = benh_nhan.FullName,
                CreatedAt = DateTime.UtcNow
            });
            await _kho_lich_hen.luu_thay_doi_async();
            await giao_dich.CommitAsync();

            lich_hen.Patient = benh_nhan.Patient ?? new Patient { PatientId = benh_nhan.UserId, User = benh_nhan };
            lich_hen.Patient.User = benh_nhan;
            lich_hen.FamilyMember = nguoi_than;
            lich_hen.Schedule = khung_gio;
            lich_hen.Doctor = khung_gio.Doctor;

            if (!string.IsNullOrWhiteSpace(benh_nhan.Email) && !benh_nhan.Email.EndsWith("@phone.clinic.local"))
            {
                await _hang_doi_email.day_vao_hang_doi_async(new EmailThongBaoModel
                {
                    LoaiEmail = "XacNhan",
                    EmailNguoiNhan = benh_nhan.Email,
                    TenBenhNhan = nguoi_than != null ? $"{nguoi_than.FullName} (đặt bởi {benh_nhan.FullName})" : benh_nhan.FullName,
                    MaLichHen = lich_hen.AppointmentCode,
                    TenBacSi = khung_gio.Doctor.User.FullName,
                    ChuyenKhoa = khung_gio.Doctor.Specialty.SpecialtyName,
                    PhongKham = khung_gio.Doctor.ClinicRoom ?? "Đang cập nhật",
                    NgayKham = khung_gio.WorkDate,
                    GioBatDau = khung_gio.StartTime,
                    GioKetThuc = khung_gio.EndTime,
                    MaQr = lich_hen.QRCode
                });
            }

            if (_thong_bao_realtime != null)
            {
                await _thong_bao_realtime.thong_bao_lich_hen_moi_async(
                    khung_gio.DoctorId,
                    khung_gio.Doctor.UserId,
                    ma_benh_nhan,
                    lich_hen.AppointmentCode,
                    nguoi_than != null ? $"{nguoi_than.FullName} ({nguoi_than.Relationship})" : benh_nhan.FullName,
                    khung_gio.WorkDate,
                    khung_gio.StartTime);
            }

            return chuyen_sang_dto(lich_hen);
        }
        catch (DbUpdateException ngoai_le)
        {
            await giao_dich.RollbackAsync();
            _nhat_ky.LogWarning(ngoai_le, "Xung đột đặt trùng khung giờ {ScheduleId}.", yeu_cau.ScheduleId);
            throw new NghiepVuException("Khung giờ vừa được người khác đặt.", StatusCodes.Status409Conflict);
        }
    }

    public async Task<IReadOnlyList<AppointmentDto>> lay_lich_su_benh_nhan_async(int ma_benh_nhan)
    {
        var danh_sach = await _kho_lich_hen.lay_theo_benh_nhan_async(ma_benh_nhan);
        return danh_sach.Select(chuyen_sang_dto).ToList();
    }

    public async Task<IReadOnlyList<AppointmentDto>> lay_lich_kham_bac_si_async(int ma_nguoi_dung, DateOnly? ngay_kham)
    {
        var bac_si = await _kho_bac_si.lay_theo_ma_nguoi_dung_async(ma_nguoi_dung)
            ?? throw new KhongCoQuyenException("Tài khoản không phải bác sĩ.");

        var danh_sach = await _kho_lich_hen.lay_theo_bac_si_async(bac_si.DoctorId, ngay_kham);
        return danh_sach.Select(chuyen_sang_dto).ToList();
    }

    public async Task<IReadOnlyList<AppointmentDto>> lay_tat_ca_lich_hen_async(DateOnly? ngay_kham, string? trang_thai)
    {
        var danh_sach = await _kho_lich_hen.lay_tat_ca_async(ngay_kham, trang_thai);
        return danh_sach.Select(chuyen_sang_dto).ToList();
    }

    public async Task<byte[]> lay_anh_qr_async(int ma_lich_hen, int ma_nguoi_dung, string vai_tro)
    {
        var lich_hen = await _kho_lich_hen.lay_theo_id_async(ma_lich_hen)
            ?? throw new KhongTimThayException("Không tìm thấy lịch hẹn.");

        await kiem_tra_quyen_xem_lich_hen_async(lich_hen, ma_nguoi_dung, vai_tro);
        return QrHelper.sinh_anh_qr_png(lich_hen.QRCode);
    }

    public async Task<AppointmentDto> xac_nhan_tai_kham_async(int ma_lich_hen, int ma_benh_nhan)
    {
        var lich_hen = await _kho_lich_hen.lay_theo_id_async(ma_lich_hen)
            ?? throw new KhongTimThayException("Không tìm thấy lịch hẹn.");

        if (lich_hen.PatientId != ma_benh_nhan)
        {
            throw new KhongCoQuyenException("Bạn không có quyền xác nhận lịch hẹn của người khác.");
        }

        if (lich_hen.Status != AppointmentStatus.Pending)
        {
            throw new NghiepVuException("Chỉ lịch hẹn ở trạng thái Chờ xác nhận (Pending) mới có thể xác nhận.");
        }

        DateTime gio_kham = lich_hen.Schedule.WorkDate.ToDateTime(lich_hen.Schedule.StartTime);
        if (gio_kham <= ThoiGianHelper.lay_gio_viet_nam_hien_tai())
        {
            throw new NghiepVuException("Ca khám của lịch tái khám đã qua giờ bắt đầu.");
        }

        lich_hen.Status = AppointmentStatus.Confirmed;
        lich_hen.UpdatedAt = DateTime.UtcNow;

        await _kho_lich_hen.them_nhat_ky_async(new AppointmentAuditLog
        {
            AppointmentId = lich_hen.AppointmentId,
            Action = AuditActionType.XacNhanLich.ToString(),
            OldStatus = AppointmentStatus.Pending.ToString(),
            NewStatus = AppointmentStatus.Confirmed.ToString(),
            Description = "Bệnh nhân xác nhận lịch tái khám.",
            PerformedByUserId = ma_benh_nhan,
            PerformedByName = lich_hen.Patient.User.FullName,
            CreatedAt = DateTime.UtcNow
        });

        await _kho_lich_hen.luu_thay_doi_async();

        if (!string.IsNullOrWhiteSpace(lich_hen.Patient.User.Email) && !lich_hen.Patient.User.Email.EndsWith("@phone.clinic.local"))
        {
            await _hang_doi_email.day_vao_hang_doi_async(new EmailThongBaoModel
            {
                LoaiEmail = "XacNhan",
                EmailNguoiNhan = lich_hen.Patient.User.Email,
                TenBenhNhan = lich_hen.Patient.User.FullName,
                MaLichHen = lich_hen.AppointmentCode,
                TenBacSi = lich_hen.Doctor.User.FullName,
                ChuyenKhoa = lich_hen.Doctor.Specialty.SpecialtyName,
                PhongKham = lich_hen.Doctor.ClinicRoom ?? "Đang cập nhật",
                NgayKham = lich_hen.Schedule.WorkDate,
                GioBatDau = lich_hen.Schedule.StartTime,
                GioKetThuc = lich_hen.Schedule.EndTime,
                MaQr = lich_hen.QRCode,
                GhiChuThem = "Bạn đã xác nhận lịch tái khám thành công."
            });
        }

        return chuyen_sang_dto(lich_hen);
    }

    public async Task<AppointmentDto> doi_lich_benh_nhan_async(
        int ma_lich_hen,
        int ma_benh_nhan,
        RescheduleAppointmentRequest yeu_cau)
    {
        int han_doi_gio = await lay_tham_so_so_nguyen_async("BR03_HAN_DOI_LICH_BN", MAC_DINH_BR03_HAN_DOI_GIO);

        await using var giao_dich = await _kho_lich_hen.bat_dau_giao_dich_async();
        try
        {
            var lich_hen = await _kho_lich_hen.lay_theo_id_async(ma_lich_hen)
                ?? throw new KhongTimThayException("Không tìm thấy lịch hẹn.");

            if (lich_hen.PatientId != ma_benh_nhan)
            {
                throw new KhongCoQuyenException("Bạn không có quyền đổi lịch hẹn của người khác.");
            }

            if (lich_hen.Status != AppointmentStatus.Confirmed)
            {
                throw new NghiepVuException("Chỉ được đổi lịch cho lịch hẹn ở trạng thái Đã xác nhận (Confirmed).");
            }

            DateTime gio_hien_tai = ThoiGianHelper.lay_gio_viet_nam_hien_tai();
            DateTime gio_kham_cu = lich_hen.Schedule.WorkDate.ToDateTime(lich_hen.Schedule.StartTime);
            if (gio_kham_cu <= gio_hien_tai)
            {
                throw new NghiepVuException("Ca khám hiện tại đã qua giờ bắt đầu.");
            }

            if (gio_kham_cu - gio_hien_tai < TimeSpan.FromHours(han_doi_gio))
            {
                throw new NghiepVuException($"Chỉ được phép đổi lịch trước giờ khám ít nhất {han_doi_gio} giờ.");
            }

            var khung_gio_moi = await _kho_khung_gio.lay_theo_id_async(yeu_cau.NewScheduleId)
                ?? throw new KhongTimThayException("Không tìm thấy khung giờ mới.");

            DateTime gio_kham_moi = khung_gio_moi.WorkDate.ToDateTime(khung_gio_moi.StartTime);
            if (!khung_gio_moi.IsAvailable || gio_kham_moi <= gio_hien_tai)
            {
                throw new NghiepVuException("Ca khám mới không còn trống hoặc đã qua giờ.");
            }

            if (khung_gio_moi.DoctorId != lich_hen.DoctorId)
            {
                throw new NghiepVuException("Bệnh nhân chỉ có thể tự đổi lịch sang khung giờ khác của cùng bác sĩ.");
            }

            bool bi_trung = await _kho_lich_hen.kiem_tra_trung_khung_gio_async(
                lich_hen.PatientId,
                lich_hen.FamilyMemberId,
                khung_gio_moi.WorkDate,
                khung_gio_moi.StartTime,
                khung_gio_moi.EndTime,
                lich_hen.AppointmentId);
            if (bi_trung)
            {
                throw new NghiepVuException("Khung giờ mới bị trùng với lịch hẹn khác của bạn.", StatusCodes.Status409Conflict);
            }

            DateOnly ngay_cu = lich_hen.Schedule.WorkDate;
            TimeOnly gio_bd_cu = lich_hen.Schedule.StartTime;
            TimeOnly gio_kt_cu = lich_hen.Schedule.EndTime;

            lich_hen.Schedule.IsAvailable = true;
            lich_hen.Schedule.UpdatedAt = DateTime.UtcNow;

            khung_gio_moi.IsAvailable = false;
            khung_gio_moi.UpdatedAt = DateTime.UtcNow;

            lich_hen.ScheduleId = khung_gio_moi.ScheduleId;
            lich_hen.Schedule = khung_gio_moi;
            lich_hen.Reminded24h = false;
            lich_hen.Reminded2h = false;
            lich_hen.UpdatedAt = DateTime.UtcNow;

            string ly_do = string.IsNullOrWhiteSpace(yeu_cau.Reason) ? "Bệnh nhân thay đổi thời gian khám" : yeu_cau.Reason.Trim();
            string mo_ta = $"Đổi lịch từ {ngay_cu:dd/MM/yyyy} ({gio_bd_cu:HH:mm}-{gio_kt_cu:HH:mm}) sang {khung_gio_moi.WorkDate:dd/MM/yyyy} ({khung_gio_moi.StartTime:HH:mm}-{khung_gio_moi.EndTime:HH:mm}). Lý do: {ly_do}";

            await _kho_lich_hen.them_nhat_ky_async(new AppointmentAuditLog
            {
                AppointmentId = lich_hen.AppointmentId,
                Action = AuditActionType.DoiLich.ToString(),
                OldStatus = AppointmentStatus.Confirmed.ToString(),
                NewStatus = AppointmentStatus.Confirmed.ToString(),
                Description = mo_ta,
                PerformedByUserId = ma_benh_nhan,
                PerformedByName = lich_hen.Patient.User.FullName,
                CreatedAt = DateTime.UtcNow
            });

            await _kho_lich_hen.luu_thay_doi_async();
            await giao_dich.CommitAsync();

            if (!string.IsNullOrWhiteSpace(lich_hen.Patient.User.Email) && !lich_hen.Patient.User.Email.EndsWith("@phone.clinic.local"))
            {
                await _hang_doi_email.day_vao_hang_doi_async(new EmailThongBaoModel
                {
                    LoaiEmail = "DoiLich",
                    EmailNguoiNhan = lich_hen.Patient.User.Email,
                    TenBenhNhan = lich_hen.Patient.User.FullName,
                    MaLichHen = lich_hen.AppointmentCode,
                    TenBacSi = lich_hen.Doctor.User.FullName,
                    ChuyenKhoa = lich_hen.Doctor.Specialty.SpecialtyName,
                    PhongKham = lich_hen.Doctor.ClinicRoom ?? "Phòng khám",
                    NgayKham = khung_gio_moi.WorkDate,
                    GioBatDau = khung_gio_moi.StartTime,
                    GioKetThuc = khung_gio_moi.EndTime,
                    MaQr = lich_hen.QRCode,
                    GhiChuThem = mo_ta
                });
            }

            if (!string.IsNullOrWhiteSpace(lich_hen.Doctor.User.Email))
            {
                await _hang_doi_email.day_vao_hang_doi_async(new EmailThongBaoModel
                {
                    LoaiEmail = "DoiLich",
                    EmailNguoiNhan = lich_hen.Doctor.User.Email,
                    TenBenhNhan = lich_hen.Doctor.User.FullName,
                    MaLichHen = lich_hen.AppointmentCode,
                    TenBacSi = lich_hen.Doctor.User.FullName,
                    ChuyenKhoa = lich_hen.Doctor.Specialty.SpecialtyName,
                    PhongKham = lich_hen.Doctor.ClinicRoom ?? "Phòng khám",
                    NgayKham = khung_gio_moi.WorkDate,
                    GioBatDau = khung_gio_moi.StartTime,
                    GioKetThuc = khung_gio_moi.EndTime,
                    GhiChuThem = $"Bệnh nhân {lich_hen.Patient.User.FullName} đã đổi lịch. {mo_ta}"
                });
            }

            if (_thong_bao_realtime != null)
            {
                await _thong_bao_realtime.thong_bao_khung_gio_thay_doi_async(lich_hen.DoctorId, ngay_cu, "DoiLich");
                await _thong_bao_realtime.thong_bao_khung_gio_thay_doi_async(lich_hen.DoctorId, khung_gio_moi.WorkDate, "DoiLich");
            }

            return chuyen_sang_dto(lich_hen);
        }
        catch (DbUpdateException)
        {
            await giao_dich.RollbackAsync();
            throw new NghiepVuException("Không thể đổi lịch do xung đột khung giờ.", StatusCodes.Status409Conflict);
        }
    }

    public async Task<AppointmentDto> huy_lich_hen_async(
        int ma_lich_hen,
        int ma_nguoi_dung,
        string vai_tro,
        CancelAppointmentRequest? yeu_cau)
    {
        if (vai_tro != UserRole.Patient.ToString())
        {
            throw new KhongCoQuyenException("Chỉ bệnh nhân mới có quyền tự hủy lịch hẹn (Bác sĩ vui lòng gửi đề xuất dời/hủy).");
        }

        var lich_hen = await _kho_lich_hen.lay_theo_id_async(ma_lich_hen)
            ?? throw new KhongTimThayException("Không tìm thấy lịch hẹn.");

        if (lich_hen.PatientId != ma_nguoi_dung)
        {
            throw new KhongCoQuyenException("Bạn không có quyền hủy lịch hẹn của người khác.");
        }

        kiem_tra_chuyen_trang_thai(lich_hen.Status, AppointmentStatus.Cancelled);

        int han_huy_gio = await lay_tham_so_so_nguyen_async("BR02_HAN_HUY_LICH_BN", MAC_DINH_BR02_HAN_HUY_GIO);
        DateTime gio_kham = lich_hen.Schedule.WorkDate.ToDateTime(lich_hen.Schedule.StartTime);
        DateTime gio_hien_tai = ThoiGianHelper.lay_gio_viet_nam_hien_tai();
        if (gio_kham <= gio_hien_tai || gio_kham - gio_hien_tai < TimeSpan.FromHours(han_huy_gio))
        {
            throw new NghiepVuException($"Chỉ được phép hủy lịch trước giờ khám ít nhất {han_huy_gio} giờ.");
        }

        string trang_thai_cu = lich_hen.Status.ToString();
        string? ly_do = yeu_cau?.CancelReason?.Trim();

        lich_hen.Status = AppointmentStatus.Cancelled;
        lich_hen.CancelReason = ly_do;
        lich_hen.CancelledAt = DateTime.UtcNow;
        lich_hen.UpdatedAt = DateTime.UtcNow;

        lich_hen.Schedule.IsAvailable = true;
        lich_hen.Schedule.UpdatedAt = DateTime.UtcNow;

        string mo_ta_hoan_tien = string.Empty;
        if (lich_hen.Invoice != null)
        {
            if (lich_hen.Invoice.Status == InvoiceStatus.Paid)
            {
                var gd_cuoi = lich_hen.Invoice.Payments.LastOrDefault(p => p.IsSuccess);
                if (gd_cuoi != null && (gd_cuoi.Method == PaymentMethod.VNPay || gd_cuoi.Method == PaymentMethod.VietQR))
                {
                    var cong = _cong_thanh_toan ?? new MockPaymentGatewayService();
                    var kq_hoan = await cong.hoan_tien_async(lich_hen.Invoice.InvoiceId, lich_hen.Invoice.TotalAmount, gd_cuoi.ExternalTransactionCode);
                    lich_hen.Invoice.Status = InvoiceStatus.Refunded;
                    mo_ta_hoan_tien = $" Cổng thanh toán đã tự động hoàn tiền ({kq_hoan.MaGiaoDich}).";
                }
                else
                {
                    lich_hen.Invoice.Status = InvoiceStatus.Refunded;
                    mo_ta_hoan_tien = " Hóa đơn chuyển trạng thái hoàn tiền tại quầy.";
                }
            }
            else
            {
                lich_hen.Invoice.Status = InvoiceStatus.Cancelled;
            }
            lich_hen.Invoice.UpdatedAt = DateTime.UtcNow;
        }

        string ten_thuc_hien = lich_hen.Patient?.User?.FullName ?? "Bệnh nhân";
        await _kho_lich_hen.them_nhat_ky_async(new AppointmentAuditLog
        {
            AppointmentId = lich_hen.AppointmentId,
            Action = AuditActionType.HuyLich.ToString(),
            OldStatus = trang_thai_cu,
            NewStatus = AppointmentStatus.Cancelled.ToString(),
            Description = (string.IsNullOrWhiteSpace(ly_do) ? "Hủy lịch hẹn và mở lại khung giờ." : $"Hủy lịch hẹn. Lý do: {ly_do}") + mo_ta_hoan_tien,
            PerformedByUserId = ma_nguoi_dung,
            PerformedByName = ten_thuc_hien,
            CreatedAt = DateTime.UtcNow
        });

        await _kho_lich_hen.luu_thay_doi_async();

        if (!string.IsNullOrWhiteSpace(lich_hen.Doctor?.User?.Email))
        {
            await _hang_doi_email.day_vao_hang_doi_async(new EmailThongBaoModel
            {
                LoaiEmail = "HuyLich",
                EmailNguoiNhan = lich_hen.Doctor.User.Email,
                TenBenhNhan = lich_hen.Doctor.User.FullName,
                MaLichHen = lich_hen.AppointmentCode,
                TenBacSi = lich_hen.Doctor.User.FullName,
                ChuyenKhoa = lich_hen.Doctor.Specialty.SpecialtyName,
                PhongKham = lich_hen.Doctor.ClinicRoom ?? "Đang cập nhật",
                NgayKham = lich_hen.Schedule.WorkDate,
                GioBatDau = lich_hen.Schedule.StartTime,
                GioKetThuc = lich_hen.Schedule.EndTime,
                GhiChuThem = $"Bệnh nhân {ten_thuc_hien} đã hủy lịch hẹn." + (string.IsNullOrWhiteSpace(ly_do) ? string.Empty : $" Lý do: {ly_do}")
            });
        }

        if (!string.IsNullOrWhiteSpace(lich_hen.Patient?.User?.Email) && !lich_hen.Patient.User.Email.EndsWith("@phone.clinic.local"))
        {
            await _hang_doi_email.day_vao_hang_doi_async(new EmailThongBaoModel
            {
                LoaiEmail = "HuyLich",
                EmailNguoiNhan = lich_hen.Patient.User.Email,
                TenBenhNhan = ten_thuc_hien,
                MaLichHen = lich_hen.AppointmentCode,
                TenBacSi = lich_hen.Doctor?.User?.FullName ?? "Bác sĩ",
                ChuyenKhoa = lich_hen.Doctor?.Specialty?.SpecialtyName ?? "Đa khoa",
                PhongKham = lich_hen.Doctor?.ClinicRoom ?? "Đang cập nhật",
                NgayKham = lich_hen.Schedule.WorkDate,
                GioBatDau = lich_hen.Schedule.StartTime,
                GioKetThuc = lich_hen.Schedule.EndTime,
                GhiChuThem = (string.IsNullOrWhiteSpace(ly_do) ? "Bạn đã hủy lịch khám." : $"Lý do: {ly_do}") + mo_ta_hoan_tien
            });
        }

        if (_thong_bao_realtime != null && lich_hen.Doctor != null)
        {
            await _thong_bao_realtime.thong_bao_khung_gio_thay_doi_async(lich_hen.DoctorId, lich_hen.Schedule.WorkDate, "HuyLich");
            await _thong_bao_realtime.thong_bao_lich_hen_cap_nhat_async(
                lich_hen.DoctorId,
                lich_hen.Doctor.UserId,
                lich_hen.PatientId,
                lich_hen.AppointmentCode,
                AppointmentStatus.Cancelled.ToString(),
                $"Lịch hẹn #{lich_hen.AppointmentCode} đã bị hủy.");
        }

        return chuyen_sang_dto(lich_hen);
    }

    public async Task<AppointmentDto> check_in_qr_async(int ma_nguoi_dung, string vai_tro, CheckInQrRequest yeu_cau)
    {
        if (vai_tro != UserRole.Receptionist.ToString())
        {
            throw new KhongCoQuyenException("Chỉ Lễ tân mới có quyền tiếp đón check-in QR tại quầy.");
        }

        var lich_hen = await _kho_lich_hen.lay_theo_ma_qr_hoac_ma_hen_async(yeu_cau.Code)
            ?? throw new KhongTimThayException("Mã QR hoặc mã lịch hẹn không tồn tại.");

        DateOnly hom_nay = ThoiGianHelper.lay_ngay_viet_nam_hien_tai();
        if (lich_hen.Schedule.WorkDate != hom_nay)
        {
            throw new NghiepVuException("Mã QR chỉ có hiệu lực trong ngày khám hôm nay.");
        }

        kiem_tra_chuyen_trang_thai(lich_hen.Status, AppointmentStatus.CheckedIn);

        var nguoi_dung = await _kho_nguoi_dung.lay_theo_id_async(ma_nguoi_dung);
        string ten_thuc_hien = nguoi_dung?.FullName ?? "Lễ tân";

        string trang_thai_cu = lich_hen.Status.ToString();
        int so_thu_tu = Math.Max(1, await _kho_lich_hen.lay_so_thu_tu_tiep_theo_async(lich_hen.DoctorId, lich_hen.Schedule.WorkDate));

        lich_hen.Status = AppointmentStatus.CheckedIn;
        lich_hen.CheckedInAt = DateTime.UtcNow;
        lich_hen.QueueNumber = so_thu_tu;
        lich_hen.UpdatedAt = DateTime.UtcNow;

        await _kho_lich_hen.them_nhat_ky_async(new AppointmentAuditLog
        {
            AppointmentId = lich_hen.AppointmentId,
            Action = AuditActionType.CheckInQR.ToString(),
            OldStatus = trang_thai_cu,
            NewStatus = AppointmentStatus.CheckedIn.ToString(),
            Description = $"Lễ tân tiếp đón mã QR thành công. Cấp số thứ tự khám #{so_thu_tu:D2}.",
            PerformedByUserId = ma_nguoi_dung,
            PerformedByName = ten_thuc_hien,
            CreatedAt = DateTime.UtcNow
        });

        await _kho_lich_hen.luu_thay_doi_async();

        if (_thong_bao_realtime != null)
        {
            await _thong_bao_realtime.thong_bao_lich_hen_cap_nhat_async(
                lich_hen.DoctorId,
                lich_hen.Doctor.UserId,
                lich_hen.PatientId,
                lich_hen.AppointmentCode,
                AppointmentStatus.CheckedIn.ToString(),
                $"Bệnh nhân {lich_hen.Patient.User.FullName} đã check-in QR (STT #{so_thu_tu:D2}).",
                so_thu_tu);
        }

        return chuyen_sang_dto(lich_hen);
    }

    public async Task<AppointmentDto> hoan_tac_check_in_async(int ma_lich_hen, int ma_nguoi_dung, string vai_tro)
    {
        if (vai_tro != UserRole.Receptionist.ToString())
        {
            throw new KhongCoQuyenException("Chỉ Lễ tân mới có quyền hoàn tác tiếp đón.");
        }

        var lich_hen = await _kho_lich_hen.lay_theo_id_async(ma_lich_hen)
            ?? throw new KhongTimThayException("Không tìm thấy lịch hẹn.");

        if (lich_hen.Status != AppointmentStatus.CheckedIn || lich_hen.MedicalRecord != null)
        {
            throw new NghiepVuException("Không thể hoàn tác tiếp đón khi lịch chưa check-in hoặc đã có bệnh án.");
        }

        int han_hoan_tac_phut = await lay_tham_so_so_nguyen_async("BR08_HAN_HOAN_TAC_CHECKIN", MAC_DINH_BR08_HAN_HOAN_TAC_PHUT);
        if (!lich_hen.CheckedInAt.HasValue || DateTime.UtcNow - lich_hen.CheckedInAt.Value > TimeSpan.FromMinutes(han_hoan_tac_phut))
        {
            throw new NghiepVuException($"Đã quá thời hạn {han_hoan_tac_phut} phút để hoàn tác tiếp đón.");
        }

        var nguoi_dung = await _kho_nguoi_dung.lay_theo_id_async(ma_nguoi_dung);
        string ten_thuc_hien = nguoi_dung?.FullName ?? "Lễ tân";

        lich_hen.Status = AppointmentStatus.Confirmed;
        lich_hen.CheckedInAt = null;
        lich_hen.QueueNumber = null;
        lich_hen.UpdatedAt = DateTime.UtcNow;

        await _kho_lich_hen.them_nhat_ky_async(new AppointmentAuditLog
        {
            AppointmentId = lich_hen.AppointmentId,
            Action = AuditActionType.HoanTacCheckIn.ToString(),
            OldStatus = AppointmentStatus.CheckedIn.ToString(),
            NewStatus = AppointmentStatus.Confirmed.ToString(),
            Description = $"Lễ tân hoàn tác tiếp đón trong vòng {han_hoan_tac_phut} phút.",
            PerformedByUserId = ma_nguoi_dung,
            PerformedByName = ten_thuc_hien,
            CreatedAt = DateTime.UtcNow
        });

        await _kho_lich_hen.luu_thay_doi_async();

        if (_thong_bao_realtime != null)
        {
            await _thong_bao_realtime.thong_bao_lich_hen_cap_nhat_async(
                lich_hen.DoctorId,
                lich_hen.Doctor.UserId,
                lich_hen.PatientId,
                lich_hen.AppointmentCode,
                AppointmentStatus.Confirmed.ToString(),
                $"Lịch hẹn #{lich_hen.AppointmentCode} đã hoàn tác tiếp đón.");
        }

        return chuyen_sang_dto(lich_hen);
    }

    public async Task<AppointmentDto> tiep_don_walk_in_async(int ma_le_tan, WalkInCheckInRequest yeu_cau)
    {
        string sdt_sach = yeu_cau.PhoneNumber.Trim();
        var nguoi_dung_tim = await _kho_nguoi_dung.lay_theo_dinh_danh_async(sdt_sach);
        if (nguoi_dung_tim != null && nguoi_dung_tim.Role.RoleName != UserRole.Patient.ToString())
        {
            throw new NghiepVuException("Số điện thoại này thuộc tài khoản nhân viên, không thể dùng cho bệnh nhân vãng lai.", StatusCodes.Status409Conflict);
        }

        var khung_gio = await _kho_khung_gio.lay_theo_id_async(yeu_cau.ScheduleId)
            ?? throw new KhongTimThayException("Không tìm thấy ca khám.");

        DateTime gio_vn_hien_tai = ThoiGianHelper.lay_gio_viet_nam_hien_tai();
        DateOnly hom_nay = DateOnly.FromDateTime(gio_vn_hien_tai);

        if (!khung_gio.IsAvailable || khung_gio.WorkDate != hom_nay || khung_gio.WorkDate.ToDateTime(khung_gio.EndTime) <= gio_vn_hien_tai)
        {
            throw new NghiepVuException("Ca khám không còn trống, không thuộc hôm nay hoặc đã kết thúc.");
        }

        if (nguoi_dung_tim == null)
        {
            string? email_nhap = string.IsNullOrWhiteSpace(yeu_cau.Email) ? null : yeu_cau.Email.Trim().ToLowerInvariant();
            if (email_nhap != null && await _kho_nguoi_dung.kiem_tra_email_ton_tai_async(email_nhap))
            {
                throw new NghiepVuException("Email đã được sử dụng cho tài khoản khác.", StatusCodes.Status409Conflict);
            }

            var vai_tro_bn = await _kho_nguoi_dung.lay_vai_tro_theo_ten_async(UserRole.Patient.ToString())
                ?? throw new InvalidOperationException("Chưa khởi tạo vai trò Patient.");

            string email_tao = email_nhap ?? $"walkin_{sdt_sach}@phone.clinic.local";
            string mk_tam = BCrypt.Net.BCrypt.HashPassword($"WI@{Guid.NewGuid():N}"[..12]);
            nguoi_dung_tim = new User
            {
                RoleId = vai_tro_bn.RoleId,
                Role = vai_tro_bn,
                FullName = yeu_cau.FullName.Trim(),
                Email = email_tao,
                PhoneNumber = sdt_sach,
                PasswordHash = mk_tam,
                IsActive = true,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow,
                Patient = new Patient
                {
                    Address = "Đăng ký vãng lai tại quầy",
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                }
            };
            await _kho_nguoi_dung.them_async(nguoi_dung_tim);
            await _kho_nguoi_dung.luu_thay_doi_async();
        }
        else
        {
            bool bi_trung = await _kho_lich_hen.kiem_tra_trung_khung_gio_async(
                nguoi_dung_tim.UserId,
                null,
                khung_gio.WorkDate,
                khung_gio.StartTime,
                khung_gio.EndTime);
            if (bi_trung)
            {
                throw new NghiepVuException("Bệnh nhân đã có lịch hẹn trùng khung giờ này.", StatusCodes.Status409Conflict);
            }
        }

        var le_tan = await _kho_nguoi_dung.lay_theo_id_async(ma_le_tan);
        string ten_le_tan = le_tan?.FullName ?? "Lễ tân";

        int so_thu_tu = Math.Max(1, await _kho_lich_hen.lay_so_thu_tu_tiep_theo_async(khung_gio.DoctorId, hom_nay));
        int dem_ngay = await _kho_lich_hen.dem_so_lich_hen_trong_ngay_async(hom_nay) + 1;
        string ma_lich = $"WI-{hom_nay:yyyyMMdd}-{dem_ngay:D3}-{Random.Shared.Next(10, 99)}";
        string ma_qr = QrHelper.sinh_ma_qr_ngau_nhien();

        var hoa_don = new Invoice
        {
            TotalAmount = khung_gio.Doctor.ConsultationFee,
            Status = InvoiceStatus.Unpaid,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        var lich_walkin = new Appointment
        {
            AppointmentCode = ma_lich,
            PatientId = nguoi_dung_tim.UserId,
            ScheduleId = khung_gio.ScheduleId,
            DoctorId = khung_gio.DoctorId,
            Fee = khung_gio.Doctor.ConsultationFee,
            Status = AppointmentStatus.CheckedIn,
            QRCode = ma_qr,
            Symptom = string.IsNullOrWhiteSpace(yeu_cau.Symptom) ? "Tiếp đón vãng lai tại quầy" : yeu_cau.Symptom.Trim(),
            CheckedInAt = DateTime.UtcNow,
            QueueNumber = so_thu_tu,
            Invoice = hoa_don,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        khung_gio.IsAvailable = false;
        khung_gio.UpdatedAt = DateTime.UtcNow;

        await _kho_lich_hen.them_async(lich_walkin);
        await _kho_lich_hen.luu_thay_doi_async();

        await _kho_lich_hen.them_nhat_ky_async(new AppointmentAuditLog
        {
            AppointmentId = lich_walkin.AppointmentId,
            Action = AuditActionType.CheckInWalkIn.ToString(),
            OldStatus = null,
            NewStatus = AppointmentStatus.CheckedIn.ToString(),
            Description = $"Tiếp đón vãng lai tại quầy. Cấp STT #{so_thu_tu:D2} và tạo hóa đơn chờ thu.",
            PerformedByUserId = ma_le_tan,
            PerformedByName = ten_le_tan,
            CreatedAt = DateTime.UtcNow
        });
        await _kho_lich_hen.luu_thay_doi_async();

        lich_walkin.Patient = nguoi_dung_tim.Patient ?? new Patient { PatientId = nguoi_dung_tim.UserId, User = nguoi_dung_tim };
        lich_walkin.Patient.User = nguoi_dung_tim;
        lich_walkin.Schedule = khung_gio;
        lich_walkin.Doctor = khung_gio.Doctor;

        if (_thong_bao_realtime != null)
        {
            await _thong_bao_realtime.thong_bao_khung_gio_thay_doi_async(khung_gio.DoctorId, hom_nay, "WalkIn");
            await _thong_bao_realtime.thong_bao_lich_hen_cap_nhat_async(
                khung_gio.DoctorId,
                khung_gio.Doctor.UserId,
                lich_walkin.PatientId,
                lich_walkin.AppointmentCode,
                AppointmentStatus.CheckedIn.ToString(),
                $"Bệnh nhân vãng lai {nguoi_dung_tim.FullName} đã tiếp đón (STT #{so_thu_tu:D2}).",
                so_thu_tu);
        }

        return chuyen_sang_dto(lich_walkin);
    }

    public async Task<AppointmentDto> de_xuat_doi_huy_async(int ma_lich_hen, int ma_nguoi_dung, ProposeChangeRequest yeu_cau)
    {
        var bac_si = await _kho_bac_si.lay_theo_ma_nguoi_dung_async(ma_nguoi_dung)
            ?? throw new KhongCoQuyenException("Tài khoản không phải bác sĩ.");

        var lich_hen = await _kho_lich_hen.lay_theo_id_async(ma_lich_hen)
            ?? throw new KhongTimThayException("Không tìm thấy lịch hẹn.");

        if (lich_hen.DoctorId != bac_si.DoctorId)
        {
            throw new KhongCoQuyenException("Bạn chỉ được đề xuất dời/hủy cho lịch hẹn thuộc ca khám của mình.");
        }

        if (lich_hen.Status != AppointmentStatus.Confirmed)
        {
            throw new NghiepVuException("Chỉ được gửi đề xuất dời/hủy đối với lịch hẹn ở trạng thái Confirmed.");
        }

        int han_de_xuat_gio = await lay_tham_so_so_nguyen_async("BR04_HAN_DE_XUAT_BS", MAC_DINH_BR04_HAN_DE_XUAT_GIO);
        DateTime gio_hien_tai = ThoiGianHelper.lay_gio_viet_nam_hien_tai();
        DateTime gio_kham = lich_hen.Schedule.WorkDate.ToDateTime(lich_hen.Schedule.StartTime);

        if (gio_kham <= gio_hien_tai)
        {
            throw new NghiepVuException("Ca khám đã qua giờ bắt đầu.");
        }

        if (gio_kham - gio_hien_tai < TimeSpan.FromHours(han_de_xuat_gio))
        {
            throw new NghiepVuException($"Chỉ được gửi đề xuất dời/hủy trước giờ khám tối thiểu {han_de_xuat_gio} giờ (BR-04).");
        }

        await _kho_lich_hen.them_nhat_ky_async(new AppointmentAuditLog
        {
            AppointmentId = lich_hen.AppointmentId,
            Action = AuditActionType.DeXuatDoiHuy.ToString(),
            OldStatus = AppointmentStatus.Confirmed.ToString(),
            NewStatus = AppointmentStatus.Confirmed.ToString(),
            Description = $"[Chờ Admin điều phối] {yeu_cau.Reason.Trim()}",
            PerformedByUserId = ma_nguoi_dung,
            PerformedByName = bac_si.User?.FullName ?? "Bác sĩ",
            CreatedAt = DateTime.UtcNow
        });

        await _kho_lich_hen.luu_thay_doi_async();

        if (_thong_bao_realtime != null)
        {
            await _thong_bao_realtime.thong_bao_lich_hen_cap_nhat_async(
                lich_hen.DoctorId,
                bac_si.UserId,
                lich_hen.PatientId,
                lich_hen.AppointmentCode,
                lich_hen.Status.ToString(),
                $"Bác sĩ đề xuất điều phối ca #{lich_hen.AppointmentCode}: {yeu_cau.Reason.Trim()}");
        }

        return chuyen_sang_dto(lich_hen);
    }

    public async Task<AppointmentDto> chuyen_ca_lich_hen_async(
        int ma_lich_hen,
        ReassignAppointmentRequest yeu_cau,
        string? vai_tro = null,
        int? ma_nguoi_thuc_hien = null)
    {
        if (vai_tro != UserRole.Admin.ToString())
        {
            throw new KhongCoQuyenException("Chỉ Quản trị viên mới có quyền điều phối chuyển ca khám.");
        }

        await using var giao_dich = await _kho_lich_hen.bat_dau_giao_dich_async();
        try
        {
            var lich_hen = await _kho_lich_hen.lay_theo_id_async(ma_lich_hen)
                ?? throw new KhongTimThayException("Không tìm thấy lịch hẹn.");

            if (lich_hen.Status != AppointmentStatus.Confirmed)
            {
                throw new NghiepVuException("Chỉ được điều phối chuyển ca cho lịch hẹn ở trạng thái Confirmed.");
            }

            DateTime gio_hien_tai = ThoiGianHelper.lay_gio_viet_nam_hien_tai();
            DateTime gio_kham = lich_hen.Schedule.WorkDate.ToDateTime(lich_hen.Schedule.StartTime);
            if (gio_kham <= gio_hien_tai)
            {
                throw new NghiepVuException("Ca khám hiện tại đã qua giờ bắt đầu.");
            }

            var khung_gio_moi = await _kho_khung_gio.lay_theo_id_async(yeu_cau.NewScheduleId)
                ?? throw new KhongTimThayException("Không tìm thấy khung giờ mới.");

            DateTime gio_kham_moi = khung_gio_moi.WorkDate.ToDateTime(khung_gio_moi.StartTime);
            if (!khung_gio_moi.IsAvailable || gio_kham_moi <= gio_hien_tai)
            {
                throw new NghiepVuException("Khung giờ mới không còn trống hoặc đã qua giờ.", StatusCodes.Status409Conflict);
            }

            if (khung_gio_moi.Doctor.SpecialtyId != lich_hen.Doctor.SpecialtyId)
            {
                throw new NghiepVuException("Chỉ được điều phối chuyển ca sang bác sĩ cùng chuyên khoa.");
            }

            bool bi_trung = await _kho_lich_hen.kiem_tra_trung_khung_gio_async(
                lich_hen.PatientId,
                lich_hen.FamilyMemberId,
                khung_gio_moi.WorkDate,
                khung_gio_moi.StartTime,
                khung_gio_moi.EndTime,
                lich_hen.AppointmentId);
            if (bi_trung)
            {
                throw new NghiepVuException("Bệnh nhân có lịch trùng vào khung giờ mới.", StatusCodes.Status409Conflict);
            }

            var ma_bs_cu = lich_hen.DoctorId;
            var ma_user_bs_cu = lich_hen.Doctor.UserId;
            var email_bs_cu = lich_hen.Doctor.User.Email;
            var ngay_cu = lich_hen.Schedule.WorkDate;
            var gio_bd_cu = lich_hen.Schedule.StartTime;
            var gio_kt_cu = lich_hen.Schedule.EndTime;
            var ten_bac_si_cu = lich_hen.Doctor.User.FullName;

            var ten_bac_si_moi = khung_gio_moi.Doctor.User.FullName;
            var ten_benh_nhan = lich_hen.Patient.User.FullName;
            var sdt_benh_nhan = lich_hen.Patient.User.PhoneNumber;
            var email_benh_nhan = lich_hen.Patient.User.Email;
            var ma_so_lich_hen = lich_hen.AppointmentCode;
            var phong_kham_moi = khung_gio_moi.Doctor.ClinicRoom ?? "P.101";
            var chuyen_khoa_moi = khung_gio_moi.Doctor.Specialty?.SpecialtyName ?? "Đa khoa";

            lich_hen.Schedule.IsAvailable = true;
            lich_hen.Schedule.UpdatedAt = DateTime.UtcNow;

            khung_gio_moi.IsAvailable = false;
            khung_gio_moi.UpdatedAt = DateTime.UtcNow;

            lich_hen.ScheduleId = khung_gio_moi.ScheduleId;
            lich_hen.Schedule = khung_gio_moi;
            lich_hen.DoctorId = khung_gio_moi.DoctorId;
            lich_hen.Doctor = khung_gio_moi.Doctor;
            lich_hen.Reminded24h = false;
            lich_hen.Reminded2h = false;
            lich_hen.UpdatedAt = DateTime.UtcNow;

            string ten_nguoi_thuc_hien = "Quản trị viên";
            if (ma_nguoi_thuc_hien.HasValue)
            {
                var u = await _kho_nguoi_dung.lay_theo_id_async(ma_nguoi_thuc_hien.Value);
                if (u != null) ten_nguoi_thuc_hien = u.FullName;
            }

            bool cung_bac_si = khung_gio_moi.DoctorId == ma_bs_cu;
            string mo_ta_doi = cung_bac_si
                ? $"Admin điều phối dời lịch từ {ngay_cu:dd/MM/yyyy} ({gio_bd_cu:HH:mm}-{gio_kt_cu:HH:mm}) sang {khung_gio_moi.WorkDate:dd/MM/yyyy} ({khung_gio_moi.StartTime:HH:mm}-{khung_gio_moi.EndTime:HH:mm})."
                : $"Admin điều phối chuyển ca từ {ten_bac_si_cu} ({ngay_cu:dd/MM/yyyy} {gio_bd_cu:HH:mm}) sang {ten_bac_si_moi} ({khung_gio_moi.WorkDate:dd/MM/yyyy} {khung_gio_moi.StartTime:HH:mm}).";

            await _kho_lich_hen.them_nhat_ky_async(new AppointmentAuditLog
            {
                AppointmentId = lich_hen.AppointmentId,
                Action = AuditActionType.AdminDieuPhoi.ToString(),
                OldStatus = lich_hen.Status.ToString(),
                NewStatus = lich_hen.Status.ToString(),
                Description = mo_ta_doi,
                PerformedByUserId = ma_nguoi_thuc_hien,
                PerformedByName = ten_nguoi_thuc_hien,
                CreatedAt = DateTime.UtcNow
            });

            await _kho_lich_hen.luu_thay_doi_async();
            await giao_dich.CommitAsync();

            string danh_xung_bs = ten_bac_si_moi.StartsWith("BS") ? ten_bac_si_moi : $"BS. {ten_bac_si_moi}";
            string noi_dung_sms = $"[ClinicBooking] Kính gửi {ten_benh_nhan}, lịch hẹn khám #{ma_so_lich_hen} với {danh_xung_bs} ({phong_kham_moi}) đã được chuyển sang thời gian mới: {khung_gio_moi.WorkDate:dd/MM/yyyy} ({khung_gio_moi.StartTime:HH:mm}-{khung_gio_moi.EndTime:HH:mm}).";

            if (!string.IsNullOrWhiteSpace(email_benh_nhan) && !email_benh_nhan.EndsWith("@phone.clinic.local"))
            {
                await _hang_doi_email.day_vao_hang_doi_async(new EmailThongBaoModel
                {
                    LoaiEmail = "DoiLich",
                    EmailNguoiNhan = email_benh_nhan,
                    TenBenhNhan = ten_benh_nhan,
                    MaLichHen = ma_so_lich_hen,
                    TenBacSi = ten_bac_si_moi,
                    ChuyenKhoa = chuyen_khoa_moi,
                    PhongKham = phong_kham_moi,
                    NgayKham = khung_gio_moi.WorkDate,
                    GioBatDau = khung_gio_moi.StartTime,
                    GioKetThuc = khung_gio_moi.EndTime,
                    MaQr = lich_hen.QRCode,
                    GhiChuThem = mo_ta_doi
                });
            }

            if (!string.IsNullOrWhiteSpace(khung_gio_moi.Doctor.User.Email))
            {
                await _hang_doi_email.day_vao_hang_doi_async(new EmailThongBaoModel
                {
                    LoaiEmail = "DoiLich",
                    EmailNguoiNhan = khung_gio_moi.Doctor.User.Email,
                    TenBenhNhan = ten_bac_si_moi,
                    MaLichHen = ma_so_lich_hen,
                    TenBacSi = ten_bac_si_moi,
                    ChuyenKhoa = chuyen_khoa_moi,
                    PhongKham = phong_kham_moi,
                    NgayKham = khung_gio_moi.WorkDate,
                    GioBatDau = khung_gio_moi.StartTime,
                    GioKetThuc = khung_gio_moi.EndTime,
                    GhiChuThem = $"Điều phối mới cho bệnh nhân {ten_benh_nhan}. {mo_ta_doi}"
                });
            }

            if (!cung_bac_si && !string.IsNullOrWhiteSpace(email_bs_cu))
            {
                await _hang_doi_email.day_vao_hang_doi_async(new EmailThongBaoModel
                {
                    LoaiEmail = "DoiLich",
                    EmailNguoiNhan = email_bs_cu,
                    TenBenhNhan = ten_bac_si_cu,
                    MaLichHen = ma_so_lich_hen,
                    TenBacSi = ten_bac_si_moi,
                    ChuyenKhoa = chuyen_khoa_moi,
                    PhongKham = phong_kham_moi,
                    NgayKham = khung_gio_moi.WorkDate,
                    GioBatDau = khung_gio_moi.StartTime,
                    GioKetThuc = khung_gio_moi.EndTime,
                    GhiChuThem = mo_ta_doi
                });
            }

            if (_thong_bao_realtime != null)
            {
                await _thong_bao_realtime.thong_bao_khung_gio_thay_doi_async(ma_bs_cu, ngay_cu, "AdminDieuPhoi");
                await _thong_bao_realtime.thong_bao_khung_gio_thay_doi_async(khung_gio_moi.DoctorId, khung_gio_moi.WorkDate, "AdminDieuPhoi");
                await _thong_bao_realtime.thong_bao_lich_hen_cap_nhat_async(
                    khung_gio_moi.DoctorId,
                    khung_gio_moi.Doctor.UserId,
                    lich_hen.PatientId,
                    ma_so_lich_hen,
                    lich_hen.Status.ToString(),
                    mo_ta_doi);
                if (ma_user_bs_cu != khung_gio_moi.Doctor.UserId)
                {
                    await _thong_bao_realtime.thong_bao_lich_hen_cap_nhat_async(
                        ma_bs_cu,
                        ma_user_bs_cu,
                        lich_hen.PatientId,
                        ma_so_lich_hen,
                        lich_hen.Status.ToString(),
                        mo_ta_doi);
                }
            }

            var dto = chuyen_sang_dto(lich_hen);
            dto.SmsNotification = !string.IsNullOrWhiteSpace(sdt_benh_nhan) ? noi_dung_sms : null;
            return dto;
        }
        catch (DbUpdateException)
        {
            await giao_dich.RollbackAsync();
            throw new NghiepVuException("Không thể chuyển ca do xung đột khung giờ.", StatusCodes.Status409Conflict);
        }
    }

    public async Task<IReadOnlyList<AppointmentAuditLogDto>> lay_nhat_ky_lich_hen_async(
        int ma_lich_hen,
        int ma_nguoi_dung,
        string vai_tro)
    {
        var lich_hen = await _kho_lich_hen.lay_theo_id_async(ma_lich_hen)
            ?? throw new KhongTimThayException("Không tìm thấy lịch hẹn.");

        await kiem_tra_quyen_xem_lich_hen_async(lich_hen, ma_nguoi_dung, vai_tro);

        var danh_sach = await _kho_lich_hen.lay_nhat_ky_lich_hen_async(ma_lich_hen);
        return danh_sach.Select(l => new AppointmentAuditLogDto
        {
            AuditLogId = l.AuditLogId,
            AppointmentId = l.AppointmentId,
            Action = l.Action,
            OldStatus = l.OldStatus,
            NewStatus = l.NewStatus,
            Description = l.Description,
            PerformedByName = l.PerformedByName,
            CreatedAt = DateTime.SpecifyKind(l.CreatedAt, DateTimeKind.Utc)
        }).ToList();
    }

    public async Task<ClinicQueueDto> lay_hang_doi_kham_async(
        int? ma_bac_si,
        DateOnly? ngay_kham,
        int ma_nguoi_dung,
        string vai_tro)
    {
        int id_bac_si;
        if (vai_tro == UserRole.Doctor.ToString() && !ma_bac_si.HasValue)
        {
            var bs_hien_tai = await _kho_bac_si.lay_theo_ma_nguoi_dung_async(ma_nguoi_dung)
                ?? throw new KhongCoQuyenException("Tài khoản không phải bác sĩ.");
            id_bac_si = bs_hien_tai.DoctorId;
        }
        else if (ma_bac_si.HasValue)
        {
            id_bac_si = ma_bac_si.Value;
        }
        else
        {
            throw new NghiepVuException("Vui lòng cung cấp mã bác sĩ cần xem hàng đợi.");
        }

        var bac_si = await _kho_bac_si.lay_theo_id_async(id_bac_si)
            ?? throw new KhongTimThayException("Không tìm thấy bác sĩ.");

        DateOnly ngay = ngay_kham ?? ThoiGianHelper.lay_ngay_viet_nam_hien_tai();
        var ds_ngay = await _kho_lich_hen.lay_hang_doi_bac_si_async(id_bac_si, ngay);

        bool la_benh_nhan = vai_tro == UserRole.Patient.ToString();
        var ds_dang_cho = ds_ngay
            .Where(a => a.Status == AppointmentStatus.CheckedIn)
            .OrderBy(a => a.QueueNumber ?? int.MaxValue)
            .ThenBy(a => a.CheckedInAt ?? a.CreatedAt)
            .ToList();

        int da_kham_xong = ds_ngay.Count(a => a.Status == AppointmentStatus.Completed);

        var cac_muc = ds_dang_cho.Select((a, idx) =>
        {
            string ten_day_du = a.FamilyMember != null
                ? $"{a.FamilyMember.FullName} ({a.FamilyMember.Relationship})"
                : a.Patient.User.FullName;

            bool la_toi = la_benh_nhan && a.PatientId == ma_nguoi_dung;
            string ten_hien_thi = !la_benh_nhan || la_toi ? ten_day_du : an_bot_ho_ten(ten_day_du);

            return new QueueItemDto
            {
                AppointmentId = a.AppointmentId,
                AppointmentCode = a.AppointmentCode,
                QueueNumber = a.QueueNumber ?? (idx + 1),
                PatientDisplayName = ten_hien_thi,
                StartTime = a.Schedule.StartTime,
                EndTime = a.Schedule.EndTime,
                CheckedInAt = a.CheckedInAt.HasValue ? DateTime.SpecifyKind(a.CheckedInAt.Value, DateTimeKind.Utc) : null,
                IsCurrentUser = la_toi
            };
        }).ToList();

        QueueItemDto? dang_kham = cac_muc.FirstOrDefault();
        var cho_tiep_theo = cac_muc.Skip(1).ToList();

        int? stt_cua_toi = null;
        int? so_nguoi_truoc = null;
        int? thoi_gian_cho = null;

        if (la_benh_nhan)
        {
            int vi_tri = cac_muc.FindIndex(x => x.IsCurrentUser);
            if (vi_tri >= 0)
            {
                stt_cua_toi = cac_muc[vi_tri].QueueNumber;
                so_nguoi_truoc = vi_tri;
                thoi_gian_cho = vi_tri * 15;
            }
        }

        return new ClinicQueueDto
        {
            DoctorId = bac_si.DoctorId,
            DoctorName = bac_si.User.FullName,
            SpecialtyName = bac_si.Specialty.SpecialtyName,
            ClinicRoom = bac_si.ClinicRoom,
            WorkDate = ngay,
            CurrentServing = dang_kham,
            WaitingList = cho_tiep_theo,
            CompletedCount = da_kham_xong,
            WaitingCount = cac_muc.Count,
            MyQueueNumber = stt_cua_toi,
            PatientsAhead = so_nguoi_truoc,
            EstimatedWaitMinutes = thoi_gian_cho
        };
    }

    public async Task<IReadOnlyList<PatientReminderDto>> lay_nhac_lich_benh_nhan_async(int ma_benh_nhan)
    {
        DateTime gio_vn = ThoiGianHelper.lay_gio_viet_nam_hien_tai();
        DateOnly hom_nay = DateOnly.FromDateTime(gio_vn);
        var ket_qua = new List<PatientReminderDto>();

        var lich_hen = await _kho_lich_hen.lay_theo_benh_nhan_async(ma_benh_nhan);
        foreach (var lh in lich_hen.Where(a => a.Status == AppointmentStatus.Confirmed || a.Status == AppointmentStatus.Pending))
        {
            DateTime gio_kham = lh.Schedule.WorkDate.ToDateTime(lh.Schedule.StartTime);
            TimeSpan con_lai = gio_kham - gio_vn;
            if (con_lai > TimeSpan.Zero && con_lai <= TimeSpan.FromHours(48))
            {
                string nhan_thoi_gian = lh.Status == AppointmentStatus.Pending
                    ? "Lịch tái khám chờ xác nhận"
                    : con_lai.TotalHours <= 2
                        ? $"Còn khoảng {Math.Max(1, (int)Math.Round(con_lai.TotalMinutes))} phút nữa"
                        : lh.Schedule.WorkDate == hom_nay
                            ? "Diễn ra trong hôm nay"
                            : lh.Schedule.WorkDate == hom_nay.AddDays(1)
                                ? "Diễn ra vào ngày mai"
                                : $"Diễn ra ngày {lh.Schedule.WorkDate:dd/MM/yyyy}";

                ket_qua.Add(new PatientReminderDto
                {
                    Type = lh.Status == AppointmentStatus.Pending ? "FollowUpConfirm" : "Appointment",
                    AppointmentId = lh.AppointmentId,
                    AppointmentCode = lh.AppointmentCode,
                    DoctorName = lh.Doctor.User.FullName,
                    SpecialtyName = lh.Doctor.Specialty.SpecialtyName,
                    ClinicRoom = lh.Doctor.ClinicRoom,
                    Date = lh.Schedule.WorkDate,
                    StartTime = lh.Schedule.StartTime,
                    Message = $"{nhan_thoi_gian} — {lh.Schedule.StartTime:HH:mm} với {lh.Doctor.User.FullName} ({lh.Doctor.ClinicRoom ?? "Phòng khám"})."
                });
            }
        }

        var tai_kham = await _kho_lich_hen.lay_lich_tai_kham_sap_toi_async(ma_benh_nhan, hom_nay, hom_nay.AddDays(7));
        foreach (var ba in tai_kham)
        {
            if (!ba.FollowUpDate.HasValue) continue;
            ket_qua.Add(new PatientReminderDto
            {
                Type = "FollowUp",
                AppointmentId = ba.AppointmentId,
                AppointmentCode = ba.Appointment.AppointmentCode,
                DoctorName = ba.Appointment.Doctor.User.FullName,
                SpecialtyName = ba.Appointment.Doctor.Specialty.SpecialtyName,
                ClinicRoom = ba.Appointment.Doctor.ClinicRoom,
                Date = ba.FollowUpDate.Value,
                StartTime = null,
                Message = $"Nhắc tái khám dự kiến ngày {ba.FollowUpDate.Value:dd/MM/yyyy} theo bệnh án #{ba.Appointment.AppointmentCode} ({ba.Appointment.Doctor.Specialty.SpecialtyName})."
            });
        }

        return ket_qua.OrderBy(r => r.Date).ThenBy(r => r.StartTime).ToList();
    }

    public static void kiem_tra_chuyen_trang_thai(AppointmentStatus hien_tai, AppointmentStatus moi)
    {
        bool hop_le = (hien_tai, moi) switch
        {
            (AppointmentStatus.Pending, AppointmentStatus.Confirmed) => true,
            (AppointmentStatus.Pending, AppointmentStatus.Cancelled) => true,
            (AppointmentStatus.Confirmed, AppointmentStatus.CheckedIn) => true,
            (AppointmentStatus.Confirmed, AppointmentStatus.Cancelled) => true,
            (AppointmentStatus.Confirmed, AppointmentStatus.NoShow) => true,
            (AppointmentStatus.CheckedIn, AppointmentStatus.Completed) => true,
            (AppointmentStatus.CheckedIn, AppointmentStatus.Expired) => true,
            (AppointmentStatus.CheckedIn, AppointmentStatus.NoShow) => true,
            _ => false
        };

        if (!hop_le)
        {
            throw new NghiepVuException($"Không thể chuyển trạng thái từ '{hien_tai}' sang '{moi}'.");
        }
    }

    private async Task<int> lay_tham_so_so_nguyen_async(string ma_tham_so, int mac_dinh)
    {
        if (_cau_hinh_he_thong == null) return mac_dinh;
        return await _cau_hinh_he_thong.lay_gia_tri_so_nguyen_async(ma_tham_so, mac_dinh);
    }

    private static string an_bot_ho_ten(string ho_ten)
    {
        var tu = ho_ten.Split(' ', StringSplitOptions.RemoveEmptyEntries);
        if (tu.Length <= 1) return "***";
        return $"{tu[0]} *** {tu[^1]}";
    }

    private async Task kiem_tra_quyen_xem_lich_hen_async(Appointment lich_hen, int ma_nguoi_dung, string vai_tro)
    {
        if (vai_tro == UserRole.Admin.ToString() || vai_tro == UserRole.Receptionist.ToString()) return;
        if (vai_tro == UserRole.Patient.ToString() && lich_hen.PatientId == ma_nguoi_dung) return;

        if (vai_tro == UserRole.Doctor.ToString())
        {
            var bac_si = await _kho_bac_si.lay_theo_ma_nguoi_dung_async(ma_nguoi_dung);
            if (bac_si != null && bac_si.DoctorId == lich_hen.DoctorId) return;
        }

        throw new KhongCoQuyenException("Bạn không có quyền truy cập lịch hẹn này.");
    }

    private static AppointmentDto chuyen_sang_dto(Appointment lich_hen)
    {
        var gd_thanh_cong = lich_hen.Invoice?.Payments?.LastOrDefault(p => p.IsSuccess);
        var de_xuat_moi_nhat = lich_hen.AuditLogs?
            .OrderByDescending(l => l.CreatedAt)
            .FirstOrDefault(l => l.Action == AuditActionType.DeXuatDoiHuy.ToString()
                || l.Action == AuditActionType.AdminDieuPhoi.ToString()
                || l.Action == AuditActionType.DoiLich.ToString()
                || l.Action == AuditActionType.HuyLich.ToString());

        bool co_de_xuat = lich_hen.Status == AppointmentStatus.Confirmed
            && de_xuat_moi_nhat != null
            && de_xuat_moi_nhat.Action == AuditActionType.DeXuatDoiHuy.ToString();

        return new AppointmentDto
        {
            AppointmentId = lich_hen.AppointmentId,
            AppointmentCode = lich_hen.AppointmentCode,
            PatientId = lich_hen.PatientId,
            PatientName = lich_hen.Patient.User.FullName,
            PatientEmail = lich_hen.Patient.User.Email,
            PatientPhone = lich_hen.Patient.User.PhoneNumber,
            FamilyMemberId = lich_hen.FamilyMemberId,
            FamilyMemberName = lich_hen.FamilyMember?.FullName,
            FamilyMemberRelationship = lich_hen.FamilyMember?.Relationship,
            OriginalAppointmentId = lich_hen.OriginalAppointmentId,
            ScheduleId = lich_hen.ScheduleId,
            DoctorId = lich_hen.DoctorId,
            DoctorName = lich_hen.Doctor.User.FullName,
            DoctorTitle = lich_hen.Doctor.Title,
            SpecialtyName = lich_hen.Doctor.Specialty.SpecialtyName,
            ClinicRoom = lich_hen.Doctor.ClinicRoom,
            WorkDate = lich_hen.Schedule.WorkDate,
            StartTime = lich_hen.Schedule.StartTime,
            EndTime = lich_hen.Schedule.EndTime,
            Fee = lich_hen.Fee,
            Status = lich_hen.Status.ToString(),
            QRCode = lich_hen.QRCode,
            Symptom = lich_hen.Symptom,
            CancelReason = lich_hen.CancelReason,
            CancelledAt = lich_hen.CancelledAt.HasValue
                ? DateTime.SpecifyKind(lich_hen.CancelledAt.Value, DateTimeKind.Utc)
                : null,
            CheckedInAt = lich_hen.CheckedInAt.HasValue
                ? DateTime.SpecifyKind(lich_hen.CheckedInAt.Value, DateTimeKind.Utc)
                : null,
            QueueNumber = lich_hen.QueueNumber,
            CreatedAt = DateTime.SpecifyKind(lich_hen.CreatedAt, DateTimeKind.Utc),
            HasMedicalRecord = lich_hen.MedicalRecord != null,
            HasReview = lich_hen.Review != null,
            ReviewRating = lich_hen.Review?.Rating,
            InvoiceId = lich_hen.Invoice?.InvoiceId,
            InvoiceStatus = lich_hen.Invoice?.Status.ToString(),
            PaymentMethod = gd_thanh_cong?.Method.ToString(),
            HasRescheduleProposal = co_de_xuat,
            ProposalReason = co_de_xuat ? de_xuat_moi_nhat!.Description : null
        };
    }
}