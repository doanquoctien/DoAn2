using ClinicBooking.Api.Models.Entities;

namespace ClinicBooking.Api.Repositories.Interfaces;

public interface IScheduleRepository
{
    Task<IReadOnlyList<Schedule>> lay_theo_bac_si_va_ngay_async(int ma_bac_si, DateOnly? ngay_lam);
    Task<Schedule?> lay_theo_id_async(int ma_khung_gio);
    Task<bool> kiem_tra_trung_gio_async(int ma_bac_si, DateOnly ngay_lam, TimeOnly gio_bat_dau, TimeOnly gio_ket_thuc, int? bo_qua_id = null);
    Task<bool> kiem_tra_co_lich_hen_hoat_dong_async(int ma_khung_gio);
    Task them_async(Schedule khung_gio);
    Task them_nhieu_async(IEnumerable<Schedule> danh_sach_khung_gio);
    Task xoa_async(Schedule khung_gio);
    Task luu_thay_doi_async();
}
