namespace ClinicBooking.Api.Helpers;

/// <summary>
/// Ngoai le cho cac loi nghiep vu (tra ve 400 hoac 409).
/// </summary>
public class NghiepVuException : Exception
{
    public int MaTrangThai { get; }

    public NghiepVuException(string thong_bao, int ma_trang_thai = StatusCodes.Status400BadRequest)
        : base(thong_bao)
    {
        MaTrangThai = ma_trang_thai;
    }
}
