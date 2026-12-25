using ClinicBooking.Api.Models.Dtos;

namespace ClinicBooking.Api.Services.Interfaces;

public interface IAuthService
{
    Task<AuthResponse> dang_ky_async(RegisterRequest yeu_cau);
    Task<AuthResponse> dang_nhap_async(LoginRequest yeu_cau);
    Task<UserDto> lay_thong_tin_ca_nhan_async(int ma_nguoi_dung);
    Task<UserDto> cap_nhat_thong_tin_ca_nhan_async(int ma_nguoi_dung, UpdateProfileRequest yeu_cau);
    Task<IReadOnlyList<UserDto>> lay_danh_sach_nguoi_dung_async(string? tu_khoa, string? vai_tro);
    Task<UserDto> cap_nhat_trang_thai_nguoi_dung_async(int ma_nguoi_dung, bool dang_hoat_dong, int? ma_quan_tri_hien_tai = null);
    Task<UserDto> tao_nhan_vien_async(CreateStaffRequest yeu_cau);
}