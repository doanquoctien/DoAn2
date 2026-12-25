using ClinicBooking.Api.Models.Entities;

namespace ClinicBooking.Api.Repositories.Interfaces;

public interface IUserRepository
{
    Task<User?> lay_theo_id_async(int ma_nguoi_dung);
    Task<User?> lay_theo_email_async(string email);
    Task<User?> lay_theo_dinh_danh_async(string dinh_danh);
    Task<Role?> lay_vai_tro_theo_ten_async(string ten_vai_tro);
    Task<IReadOnlyList<User>> lay_tat_ca_async(string? tu_khoa, string? vai_tro);
    Task<bool> kiem_tra_email_ton_tai_async(string email);
    Task<bool> kiem_tra_so_dien_thoai_async(string so_dien_thoai);
    Task them_async(User nguoi_dung);
    Task luu_thay_doi_async();
}
