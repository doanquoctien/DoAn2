using ClinicBooking.Api.BackgroundJobs;
using ClinicBooking.Api.Helpers;
using ClinicBooking.Api.Models.Dtos;
using ClinicBooking.Api.Models.Entities;
using ClinicBooking.Api.Models.Enums;
using ClinicBooking.Api.Repositories.Interfaces;
using ClinicBooking.Api.Services.Interfaces;

namespace ClinicBooking.Api.Services;

public class MedicalRecordService : IMedicalRecordService
{
    private readonly IMedicalRecordRepository _kho_benh_an;
    private readonly IAppointmentRepository _kho_lich_hen;
    private readonly IDoctorRepository _kho_bac_si;
    private readonly IScheduleRepository _kho_khung_gio;
    private readonly IClinicRealtimeNotifier? _thong_bao_realtime;
    private readonly IEmailBackgroundQueue? _hang_doi_email;
    private readonly IPdfExportService? _dich_vu_pdf;

    public MedicalRecordService(
        IMedicalRecordRepository kho_benh_an,
        IAppointmentRepository kho_lich_hen,
        IDoctorRepository kho_bac_si,
        IScheduleRepository kho_khung_gio,
        IClinicRealtimeNotifier? thong_bao_realtime = null,
        IEmailBackgroundQueue? hang_doi_email = null,
        IPdfExportService? dich_vu_pdf = null)
    {
        _kho_benh_an = kho_benh_an;
        _kho_lich_hen = kho_lich_hen;
        _kho_bac_si = kho_bac_si;
        _kho_khung_gio = kho_khung_gio;
        _thong_bao_realtime = thong_bao_realtime;
        _hang_doi_email = hang_doi_email;
        _dich_vu_pdf = dich_vu_pdf;
    }

    public async Task<MedicalRecordDto> tao_benh_an_async(int ma_nguoi_dung, CreateMedicalRecordRequest yeu_cau)
    {
        var bac_si = await _kho_bac_si.lay_theo_ma_nguoi_dung_async(ma_nguoi_dung)
            ?? throw new KhongCoQuyenException("Tài khoản không phải bác sĩ.");

        var lich_hen = await _kho_lich_hen.lay_theo_id_async(yeu_cau.AppointmentId)
            ?? throw new KhongTimThayException("Không tìm thấy lịch hẹn.");

        if (lich_hen.DoctorId != bac_si.DoctorId)
        {
            throw new KhongCoQuyenException("Bạn chỉ được lưu bệnh án cho lịch hẹn của mình.");
        }

        if (lich_hen.Status != AppointmentStatus.CheckedIn)
        {
            throw new NghiepVuException("Chỉ được lập bệnh án cho lịch hẹn đã tiếp đón (CheckedIn).");
        }

        var benh_an_ton_tai = await _kho_benh_an.lay_theo_lich_hen_async(yeu_cau.AppointmentId);
        if (benh_an_ton_tai != null)
        {
            throw new NghiepVuException("Lịch hẹn này đã có bệnh án.", StatusCodes.Status409Conflict);
        }

        DateOnly hom_nay = ThoiGianHelper.lay_ngay_viet_nam_hien_tai();
        if (yeu_cau.FollowUpDate.HasValue && yeu_cau.FollowUpDate.Value <= hom_nay)
        {
            throw new NghiepVuException("Ngày tái khám dự kiến phải ở tương lai.");
        }

        DateOnly? ngay_tai_kham = yeu_cau.FollowUpDate;
        Appointment? lich_tai_kham = null;
        Schedule? khung_tai_kham = null;

        if (yeu_cau.FollowUpScheduleId.HasValue)
        {
            khung_tai_kham = await _kho_khung_gio.lay_theo_id_async(yeu_cau.FollowUpScheduleId.Value)
                ?? throw new KhongTimThayException("Không tìm thấy ca tái khám.");

            DateTime gio_tk = khung_tai_kham.WorkDate.ToDateTime(khung_tai_kham.StartTime);
            if (!khung_tai_kham.IsAvailable || khung_tai_kham.DoctorId != bac_si.DoctorId || gio_tk <= ThoiGianHelper.lay_gio_viet_nam_hien_tai())
            {
                throw new NghiepVuException("Ca tái khám không khả dụng hoặc không thuộc lịch của bạn.", StatusCodes.Status409Conflict);
            }

            bool bi_trung = await _kho_lich_hen.kiem_tra_trung_khung_gio_async(
                lich_hen.PatientId,
                lich_hen.FamilyMemberId,
                khung_tai_kham.WorkDate,
                khung_tai_kham.StartTime,
                khung_tai_kham.EndTime);
            if (bi_trung)
            {
                throw new NghiepVuException("Ca tái khám trùng với lịch khác của bệnh nhân.", StatusCodes.Status409Conflict);
            }

            ngay_tai_kham = khung_tai_kham.WorkDate;
            int so_thu_tu = await _kho_lich_hen.dem_so_lich_hen_trong_ngay_async(khung_tai_kham.WorkDate) + 1;
            string ma_lh_tai_kham = $"APT-{khung_tai_kham.WorkDate:yyyyMMdd}-{so_thu_tu:D3}-{Random.Shared.Next(10, 99)}";
            lich_tai_kham = new Appointment
            {
                AppointmentCode = ma_lh_tai_kham,
                PatientId = lich_hen.PatientId,
                FamilyMemberId = lich_hen.FamilyMemberId,
                OriginalAppointmentId = lich_hen.AppointmentId,
                ScheduleId = khung_tai_kham.ScheduleId,
                DoctorId = bac_si.DoctorId,
                Fee = bac_si.ConsultationFee,
                Status = AppointmentStatus.Pending,
                QRCode = QrHelper.sinh_ma_qr_ngau_nhien(),
                Symptom = $"Tái khám theo bệnh án {lich_hen.AppointmentCode}",
                Invoice = new Invoice
                {
                    TotalAmount = bac_si.ConsultationFee,
                    Status = InvoiceStatus.Unpaid,
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                },
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };
            khung_tai_kham.IsAvailable = false;
            khung_tai_kham.UpdatedAt = DateTime.UtcNow;
            await _kho_lich_hen.them_async(lich_tai_kham);
        }

        var benh_an = new MedicalRecord
        {
            AppointmentId = lich_hen.AppointmentId,
            Appointment = lich_hen,
            Diagnosis = yeu_cau.Diagnosis.Trim(),
            Prescription = yeu_cau.Prescription?.Trim(),
            Notes = yeu_cau.Notes?.Trim(),
            FollowUpDate = ngay_tai_kham,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        string trang_thai_cu = lich_hen.Status.ToString();
        lich_hen.Status = AppointmentStatus.Completed;
        lich_hen.UpdatedAt = DateTime.UtcNow;

        await _kho_lich_hen.them_nhat_ky_async(new AppointmentAuditLog
        {
            AppointmentId = lich_hen.AppointmentId,
            Action = AuditActionType.HoanThanhKham.ToString(),
            OldStatus = trang_thai_cu,
            NewStatus = AppointmentStatus.Completed.ToString(),
            Description = lich_tai_kham != null
                ? $"Hoàn tất khám và lưu bệnh án. Hẹn tái khám {lich_tai_kham.AppointmentCode} ngày {ngay_tai_kham:dd/MM/yyyy} (Pending chờ BN xác nhận)."
                : ngay_tai_kham.HasValue
                    ? $"Hoàn tất khám và lưu bệnh án. Ngày tái khám dự kiến {ngay_tai_kham.Value:dd/MM/yyyy}."
                    : "Hoàn tất khám và lưu bệnh án.",
            PerformedByUserId = ma_nguoi_dung,
            PerformedByName = bac_si.User?.FullName ?? "Bác sĩ",
            CreatedAt = DateTime.UtcNow
        });

        await _kho_benh_an.them_async(benh_an);
        await _kho_benh_an.luu_thay_doi_async();

        if (lich_tai_kham != null)
        {
            await _kho_lich_hen.them_nhat_ky_async(new AppointmentAuditLog
            {
                AppointmentId = lich_tai_kham.AppointmentId,
                Action = AuditActionType.HenTaiKham.ToString(),
                OldStatus = null,
                NewStatus = AppointmentStatus.Pending.ToString(),
                Description = $"Tạo lịch tái khám từ bệnh án #{lich_hen.AppointmentCode}, chờ bệnh nhân xác nhận.",
                PerformedByUserId = ma_nguoi_dung,
                PerformedByName = bac_si.User?.FullName ?? "Bác sĩ",
                CreatedAt = DateTime.UtcNow
            });
            await _kho_lich_hen.luu_thay_doi_async();

            if (_hang_doi_email != null
                && !string.IsNullOrWhiteSpace(lich_hen.Patient.User.Email)
                && !lich_hen.Patient.User.Email.EndsWith("@phone.clinic.local"))
            {
                await _hang_doi_email.day_vao_hang_doi_async(new EmailThongBaoModel
                {
                    LoaiEmail = "MoiXacNhanTaiKham",
                    EmailNguoiNhan = lich_hen.Patient.User.Email,
                    TenBenhNhan = lich_hen.Patient.User.FullName,
                    MaLichHen = lich_tai_kham.AppointmentCode,
                    TenBacSi = bac_si.User?.FullName ?? "Bác sĩ",
                    ChuyenKhoa = bac_si.Specialty.SpecialtyName,
                    PhongKham = bac_si.ClinicRoom ?? "Phòng khám",
                    NgayKham = khung_tai_kham!.WorkDate,
                    GioBatDau = khung_tai_kham.StartTime,
                    GioKetThuc = khung_tai_kham.EndTime,
                    MaQr = lich_tai_kham.QRCode,
                    GhiChuThem = "Bác sĩ đã hẹn lịch tái khám cho bạn. Vui lòng đăng nhập và xác nhận lịch hẹn để giữ chỗ."
                });
            }
        }

        if (_thong_bao_realtime != null)
        {
            await _thong_bao_realtime.thong_bao_lich_hen_cap_nhat_async(
                lich_hen.DoctorId,
                bac_si.UserId,
                lich_hen.PatientId,
                lich_hen.AppointmentCode,
                AppointmentStatus.Completed.ToString(),
                $"Hoàn tất khám bệnh án #{lich_hen.AppointmentCode}.");
        }

        return chuyen_sang_dto(benh_an);
    }

    public async Task<MedicalRecordDto> lay_theo_lich_hen_async(int ma_lich_hen, int ma_nguoi_dung, string vai_tro)
    {
        var benh_an = await _kho_benh_an.lay_theo_lich_hen_async(ma_lich_hen)
            ?? throw new KhongTimThayException("Không tìm thấy bệnh án cho lịch hẹn này.");

        await kiem_tra_quyen_xem_benh_an_async(benh_an, ma_nguoi_dung, vai_tro);
        return chuyen_sang_dto(benh_an);
    }

    public async Task<IReadOnlyList<MedicalRecordDto>> lay_cua_benh_nhan_async(int ma_benh_nhan)
    {
        var danh_sach = await _kho_benh_an.lay_theo_benh_nhan_async(ma_benh_nhan);
        return danh_sach.Select(chuyen_sang_dto).ToList();
    }

    public async Task<IReadOnlyList<MedicalRecordDto>> lay_cua_bac_si_async(int ma_nguoi_dung)
    {
        var bac_si = await _kho_bac_si.lay_theo_ma_nguoi_dung_async(ma_nguoi_dung)
            ?? throw new KhongCoQuyenException("Tài khoản không phải bác sĩ.");

        var danh_sach = await _kho_benh_an.lay_theo_bac_si_async(bac_si.DoctorId);
        return danh_sach.Select(chuyen_sang_dto).ToList();
    }

    public async Task<(byte[] NoiDung, string TenTep)> xuat_benh_an_pdf_async(int ma_lich_hen, int ma_nguoi_dung, string vai_tro)
    {
        var benh_an = await _kho_benh_an.lay_theo_lich_hen_async(ma_lich_hen)
            ?? throw new KhongTimThayException("Không tìm thấy bệnh án cho lịch hẹn này.");

        await kiem_tra_quyen_xem_benh_an_async(benh_an, ma_nguoi_dung, vai_tro);

        var dich_vu_pdf = _dich_vu_pdf ?? new QuestPdfExportService();
        byte[] pdf = dich_vu_pdf.sinh_pdf_benh_an(benh_an);
        return (pdf, $"BenhAn_{benh_an.Appointment.AppointmentCode}.pdf");
    }

    private async Task kiem_tra_quyen_xem_benh_an_async(MedicalRecord benh_an, int ma_nguoi_dung, string vai_tro)
    {
        bool duoc_phep = vai_tro == UserRole.Admin.ToString()
            || (vai_tro == UserRole.Patient.ToString() && benh_an.Appointment.PatientId == ma_nguoi_dung);

        if (!duoc_phep && vai_tro == UserRole.Doctor.ToString())
        {
            var bac_si = await _kho_bac_si.lay_theo_ma_nguoi_dung_async(ma_nguoi_dung);
            duoc_phep = bac_si != null && bac_si.DoctorId == benh_an.Appointment.DoctorId;
        }

        if (!duoc_phep)
        {
            throw new KhongCoQuyenException("Bạn không có quyền xem bệnh án này.");
        }
    }

    private static MedicalRecordDto chuyen_sang_dto(MedicalRecord benh_an)
    {
        return new MedicalRecordDto
        {
            MedicalRecordId = benh_an.MedicalRecordId,
            AppointmentId = benh_an.AppointmentId,
            AppointmentCode = benh_an.Appointment.AppointmentCode,
            PatientName = benh_an.Appointment.Patient.User.FullName,
            FamilyMemberId = benh_an.Appointment.FamilyMemberId,
            FamilyMemberName = benh_an.Appointment.FamilyMember?.FullName,
            FamilyMemberRelationship = benh_an.Appointment.FamilyMember?.Relationship,
            DoctorName = benh_an.Appointment.Doctor.User.FullName,
            SpecialtyName = benh_an.Appointment.Doctor.Specialty.SpecialtyName,
            WorkDate = benh_an.Appointment.Schedule.WorkDate,
            Diagnosis = benh_an.Diagnosis,
            Prescription = benh_an.Prescription,
            Notes = benh_an.Notes,
            FollowUpDate = benh_an.FollowUpDate,
            CreatedAt = benh_an.CreatedAt
        };
    }
}