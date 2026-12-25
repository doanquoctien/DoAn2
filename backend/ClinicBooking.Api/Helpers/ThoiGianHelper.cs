namespace ClinicBooking.Api.Helpers;

/// <summary>
/// Ho tro quy doi mui gio Viet Nam (UTC+7) thong nhat cho nghiep vu dat/huy/check-in.
/// </summary>
public static class ThoiGianHelper
{
    private static readonly TimeZoneInfo MUI_GIO_VIET_NAM = lay_mui_gio_viet_nam();

    private static TimeZoneInfo lay_mui_gio_viet_nam()
    {
        try
        {
            return TimeZoneInfo.FindSystemTimeZoneById("SE Asia Standard Time");
        }
        catch
        {
            return TimeZoneInfo.CreateCustomTimeZone("VN", TimeSpan.FromHours(7), "Vietnam", "Vietnam");
        }
    }

    public static DateTime lay_gio_viet_nam_hien_tai()
    {
        return TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, MUI_GIO_VIET_NAM);
    }

    public static DateOnly lay_ngay_viet_nam_hien_tai()
    {
        return DateOnly.FromDateTime(lay_gio_viet_nam_hien_tai());
    }
}
