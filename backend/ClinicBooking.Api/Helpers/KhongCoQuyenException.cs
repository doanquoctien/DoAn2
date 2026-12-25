namespace ClinicBooking.Api.Helpers;

/// <summary>
/// Ngoai le khi nguoi dung khong co quyen truy cap tai nguyen (tra ve 403).
/// </summary>
public class KhongCoQuyenException : Exception
{
    public KhongCoQuyenException(string thong_bao = "Bạn không có quyền thực hiện thao tác này.")
        : base(thong_bao)
    {
    }
}
