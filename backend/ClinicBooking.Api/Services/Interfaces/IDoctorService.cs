using ClinicBooking.Api.Models.Dtos;

namespace ClinicBooking.Api.Services.Interfaces;

public interface IDoctorService
{
    Task<PagedResult<DoctorDto>> tim_kiem_async(DoctorFilterQuery bo_loc);
    Task<DoctorDto> lay_chi_tiet_async(int ma_bac_si);
    Task<DoctorDto> tao_moi_async(CreateDoctorRequest yeu_cau);
    Task<DoctorDto> cap_nhat_async(int ma_bac_si, UpdateDoctorRequest yeu_cau);
    Task<bool> xoa_async(int ma_bac_si);
}
