using ClinicBooking.Api.Models.Entities;
using Microsoft.EntityFrameworkCore.Storage;

namespace ClinicBooking.Api.Repositories.Interfaces;

public interface IAppointmentRepository
{
    Task<IDbContextTransaction> bat_dau_giao_dich_async();
    Task<Appointment?> lay_theo_id_async(int ma_lich_hen);
    Task<Appointment?> lay_theo_ma_qr_hoac_ma_hen_async(string ma_tra_cuu);
    Task<IReadOnlyList<Appointment>> lay_theo_benh_nhan_async(int ma_benh_nhan);
    Task<IReadOnlyList<Appointment>> lay_theo_bac_si_async(int ma_bac_si, DateOnly? ngay_kham);
    Task<IReadOnlyList<Appointment>> lay_tat_ca_async(DateOnly? ngay_kham, string? trang_thai);
    Task<int> dem_so_lich_hen_trong_ngay_async(DateOnly ngay_kham);
    Task<int> lay_so_thu_tu_tiep_theo_async(int ma_bac_si, DateOnly ngay_kham);
    Task<bool> kiem_tra_trung_khung_gio_async(int ma_benh_nhan, int? ma_nguoi_than, DateOnly ngay_lam, TimeOnly gio_bat_dau, TimeOnly gio_ket_thuc, int? ma_lich_bo_qua = null);
    Task<FamilyMember?> lay_nguoi_than_cua_benh_nhan_async(int ma_nguoi_than, int ma_benh_nhan);
    Task them_nhat_ky_async(AppointmentAuditLog nhat_ky);
    Task<IReadOnlyList<AppointmentAuditLog>> lay_nhat_ky_lich_hen_async(int ma_lich_hen);
    Task<IReadOnlyList<Appointment>> lay_hang_doi_bac_si_async(int ma_bac_si, DateOnly ngay_kham);
    Task<IReadOnlyList<MedicalRecord>> lay_lich_tai_kham_sap_toi_async(int ma_benh_nhan, DateOnly tu_ngay, DateOnly den_ngay);
    Task them_async(Appointment lich_hen);
    Task luu_thay_doi_async();
}