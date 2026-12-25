using System.Threading.Channels;

namespace ClinicBooking.Api.BackgroundJobs;

/// <summary>
/// Thong tin tac vu gui email thong bao lich hen (xac nhan, doi lich, nhac lich, nhac tai kham, huy lich).
/// </summary>
public class EmailThongBaoModel
{
    public string LoaiEmail { get; set; } = "XacNhan";
    public string EmailNguoiNhan { get; set; } = string.Empty;
    public string TenBenhNhan { get; set; } = string.Empty;
    public string MaLichHen { get; set; } = string.Empty;
    public string TenBacSi { get; set; } = string.Empty;
    public string ChuyenKhoa { get; set; } = string.Empty;
    public string PhongKham { get; set; } = string.Empty;
    public DateOnly NgayKham { get; set; }
    public TimeOnly GioBatDau { get; set; }
    public TimeOnly GioKetThuc { get; set; }
    public string MaQr { get; set; } = string.Empty;
    public string? GhiChuThem { get; set; }
}

/// <summary>
/// Hang doi gui email chay nen khong chan luong dat lich.
/// </summary>
public interface IEmailBackgroundQueue
{
    ValueTask day_vao_hang_doi_async(EmailThongBaoModel thong_tin_email, CancellationToken token_huy = default);
    ValueTask<EmailThongBaoModel> lay_tu_hang_doi_async(CancellationToken token_huy);
}

public class EmailBackgroundQueue : IEmailBackgroundQueue
{
    private readonly Channel<EmailThongBaoModel> _hang_doi = Channel.CreateUnbounded<EmailThongBaoModel>();

    public async ValueTask day_vao_hang_doi_async(EmailThongBaoModel thong_tin_email, CancellationToken token_huy = default)
    {
        await _hang_doi.Writer.WriteAsync(thong_tin_email, token_huy);
    }

    public async ValueTask<EmailThongBaoModel> lay_tu_hang_doi_async(CancellationToken token_huy)
    {
        return await _hang_doi.Reader.ReadAsync(token_huy);
    }
}
