using System.Security.Claims;

namespace ClinicBooking.Api.Helpers;

/// <summary>
/// Ho tro doc thong tin nguoi dung tu JWT claims.
/// </summary>
public static class ClaimsHelper
{
    public static int lay_ma_nguoi_dung(this ClaimsPrincipal nguoi_dung)
    {
        string? gia_tri = nguoi_dung.FindFirstValue("UserId")
            ?? nguoi_dung.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!int.TryParse(gia_tri, out int ma_nguoi_dung))
        {
            throw new UnauthorizedAccessException("Token không hợp lệ.");
        }
        return ma_nguoi_dung;
    }

    public static string lay_vai_tro(this ClaimsPrincipal nguoi_dung)
    {
        return nguoi_dung.FindFirstValue(ClaimTypes.Role)
            ?? throw new UnauthorizedAccessException("Token thiếu thông tin vai trò.");
    }
}
