using ClinicBooking.Api.Models.Dtos;

namespace ClinicBooking.Api.Services.Interfaces;

public interface ISpecialtyService
{
    Task<IReadOnlyList<SpecialtyDto>> lay_danh_sach_async(bool chi_dang_hoat_dong = true);
    Task<SpecialtyDto> lay_chi_tiet_async(int ma_chuyen_khoa);
    Task<SpecialtyDto> tao_moi_async(SpecialtyRequest yeu_cau);
    Task<SpecialtyDto> cap_nhat_async(int ma_chuyen_khoa, SpecialtyRequest yeu_cau);
    Task xoa_async(int ma_chuyen_khoa);
}
