namespace ClinicBooking.Api.Helpers;

/// <summary>
/// Ngoai le khi khong tim thay tai nguyen (tra ve 404).
/// </summary>
public class KhongTimThayException : Exception
{
    public KhongTimThayException(string thong_bao) : base(thong_bao)
    {
    }
}
