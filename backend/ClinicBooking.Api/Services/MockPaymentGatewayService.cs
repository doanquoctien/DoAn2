using ClinicBooking.Api.Models.Enums;
using ClinicBooking.Api.Services.Interfaces;

namespace ClinicBooking.Api.Services;

/// <summary>
/// Cong thanh toan mo phong (Mock Gateway) cho VNPay va VietQR phuc vu kiem thu & bao ve do an.
/// </summary>
public class MockPaymentGatewayService : ICongThanhToanService
{
    public Task<KetQuaThanhToanCong> khoi_tao_thanh_toan_async(
        int ma_hoa_don,
        decimal so_tien,
        PaymentMethod phuong_thuc,
        bool gia_lap_thanh_cong = true)
    {
        string tien_to = phuong_thuc switch
        {
            PaymentMethod.VNPay => "VNPAY",
            PaymentMethod.VietQR => "VIETQR",
            _ => "CASH"
        };

        string ma_gd = $"{tien_to}-{ma_hoa_don}-{DateTime.UtcNow:yyyyMMddHHmmss}-{Random.Shared.Next(100, 999)}";
        string? noi_dung_qr = phuong_thuc == PaymentMethod.VietQR
            ? $"VIETQR|970415|108866889999|CLINICBOOKING|HD{ma_hoa_don}|{(long)so_tien}"
            : null;

        if (!gia_lap_thanh_cong)
        {
            return Task.FromResult(new KetQuaThanhToanCong(
                ma_gd,
                false,
                "Cổng thanh toán mô phỏng từ chối giao dịch.",
                noi_dung_qr));
        }

        return Task.FromResult(new KetQuaThanhToanCong(
            ma_gd,
            true,
            $"Thanh toán {phuong_thuc} thành công.",
            noi_dung_qr));
    }

    public Task<KetQuaThanhToanCong> hoan_tien_async(
        int ma_hoa_don,
        decimal so_tien,
        string? ma_giao_dich_goc)
    {
        string ma_hoan = $"REFUND-{ma_hoa_don}-{DateTime.UtcNow:yyyyMMddHHmmss}";
        return Task.FromResult(new KetQuaThanhToanCong(
            ma_hoan,
            true,
            $"Đã hoàn tiền {so_tien:N0} VNĐ cho giao dịch {ma_giao_dich_goc ?? "N/A"}."));
    }
}