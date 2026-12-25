using System.Security.Cryptography;
using QRCoder;

namespace ClinicBooking.Api.Helpers;

/// <summary>
/// Ho tro sinh ma QR ngau nhien va anh PNG QR.
/// </summary>
public static class QrHelper
{
    public static string sinh_ma_qr_ngau_nhien()
    {
        byte[] mang_byte = RandomNumberGenerator.GetBytes(24);
        return Convert.ToHexString(mang_byte).ToLowerInvariant();
    }

    public static byte[] sinh_anh_qr_png(string noi_dung_qr)
    {
        using var bo_tao_qr = new QRCodeGenerator();
        using var du_lieu_qr = bo_tao_qr.CreateQrCode(noi_dung_qr, QRCodeGenerator.ECCLevel.Q);
        var anh_qr = new PngByteQRCode(du_lieu_qr);
        return anh_qr.GetGraphic(8);
    }
}
