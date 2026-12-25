using ClinicBooking.Api.Models.Dtos;
using ClinicBooking.Api.Models.Entities;

namespace ClinicBooking.Api.Repositories.Interfaces;

public interface IDoctorRepository
{
    Task<(IReadOnlyList<Doctor> danh_sach, int tong_so)> tim_kiem_phan_trang_async(DoctorFilterQuery bo_loc);
    Task<Doctor?> lay_theo_id_async(int ma_bac_si);
    Task<Doctor?> lay_theo_ma_nguoi_dung_async(int ma_nguoi_dung);
    Task them_async(Doctor bac_si);
    Task<bool> kiem_tra_co_lich_hen_async(int ma_bac_si, int ma_nguoi_dung);
    Task xoa_async(Doctor bac_si);
    Task luu_thay_doi_async();
}
