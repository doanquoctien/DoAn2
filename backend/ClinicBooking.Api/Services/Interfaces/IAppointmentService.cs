using ClinicBooking.Api.Models.Dtos;

namespace ClinicBooking.Api.Services.Interfaces;

public interface IAppointmentService
{
    Task<AppointmentDto> dat_lich_kham_async(int ma_benh_nhan, CreateAppointmentRequest yeu_cau);
    Task<IReadOnlyList<AppointmentDto>> lay_lich_su_benh_nhan_async(int ma_benh_nhan);
    Task<IReadOnlyList<AppointmentDto>> lay_lich_kham_bac_si_async(int ma_nguoi_dung, DateOnly? ngay_kham);
    Task<IReadOnlyList<AppointmentDto>> lay_tat_ca_lich_hen_async(DateOnly? ngay_kham, string? trang_thai);
    Task<byte[]> lay_anh_qr_async(int ma_lich_hen, int ma_nguoi_dung, string vai_tro);
    Task<AppointmentDto> xac_nhan_tai_kham_async(int ma_lich_hen, int ma_benh_nhan);
    Task<AppointmentDto> doi_lich_benh_nhan_async(int ma_lich_hen, int ma_benh_nhan, RescheduleAppointmentRequest yeu_cau);
    Task<AppointmentDto> huy_lich_hen_async(int ma_lich_hen, int ma_nguoi_dung, string vai_tro, CancelAppointmentRequest? yeu_cau);
    Task<AppointmentDto> check_in_qr_async(int ma_nguoi_dung, string vai_tro, CheckInQrRequest yeu_cau);
    Task<AppointmentDto> hoan_tac_check_in_async(int ma_lich_hen, int ma_nguoi_dung, string vai_tro);
    Task<AppointmentDto> tiep_don_walk_in_async(int ma_le_tan, WalkInCheckInRequest yeu_cau);
    Task<AppointmentDto> de_xuat_doi_huy_async(int ma_lich_hen, int ma_nguoi_dung, ProposeChangeRequest yeu_cau);
    Task<AppointmentDto> chuyen_ca_lich_hen_async(int ma_lich_hen, ReassignAppointmentRequest yeu_cau, string? vai_tro = null, int? ma_nguoi_thuc_hien = null);
    Task<IReadOnlyList<AppointmentAuditLogDto>> lay_nhat_ky_lich_hen_async(int ma_lich_hen, int ma_nguoi_dung, string vai_tro);
    Task<ClinicQueueDto> lay_hang_doi_kham_async(int? ma_bac_si, DateOnly? ngay_kham, int ma_nguoi_dung, string vai_tro);
    Task<IReadOnlyList<PatientReminderDto>> lay_nhac_lich_benh_nhan_async(int ma_benh_nhan);
}