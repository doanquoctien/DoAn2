using ClinicBooking.Api.Models.Entities;

namespace ClinicBooking.Api.Repositories.Interfaces;

public interface ISpecialtyRepository
{
    Task<IReadOnlyList<Specialty>> lay_tat_ca_async(bool chi_dang_hoat_dong = true);
    Task<Specialty?> lay_theo_id_async(int ma_chuyen_khoa);
    Task<bool> kiem_tra_ten_ton_tai_async(string ten_chuyen_khoa, int? bo_qua_id = null);
    Task<bool> kiem_tra_co_bac_si_async(int ma_chuyen_khoa);
    Task them_async(Specialty chuyen_khoa);
    Task xoa_async(Specialty chuyen_khoa);
    Task luu_thay_doi_async();
}
