using ClinicBooking.Api.Models.Enums;

namespace ClinicBooking.Api.Services.Interfaces;

public record KetQuaThanhToanCong(string MaGiaoDich, bool ThanhCong, string ThongDiep, string? NoiDungQr = null);

public interface ICongThanhToanService
{
    Task<KetQuaThanhToanCong> khoi_tao_thanh_toan_async(
        int ma_hoa_don,
        decimal so_tien,
        PaymentMethod phuong_thuc,
        bool gia_lap_thanh_cong = true);

    Task<KetQuaThanhToanCong> hoan_tien_async(
        int ma_hoa_don,
        decimal so_tien,
        string? ma_giao_dich_goc);
}