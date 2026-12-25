using System.Text.Json;
using ClinicBooking.Api.Helpers;
using ClinicBooking.Api.Models.Dtos;

namespace ClinicBooking.Api.Middlewares;

/// <summary>
/// Middleware xu ly loi tap trung va tra ve JSON chuan.
/// </summary>
public class ExceptionHandlingMiddleware
{
    private readonly RequestDelegate _tiep_theo;
    private readonly ILogger<ExceptionHandlingMiddleware> _nhat_ky;

    public ExceptionHandlingMiddleware(RequestDelegate tiep_theo, ILogger<ExceptionHandlingMiddleware> nhat_ky)
    {
        _tiep_theo = tiep_theo;
        _nhat_ky = nhat_ky;
    }

    public async Task InvokeAsync(HttpContext ngu_canh)
    {
        try
        {
            await _tiep_theo(ngu_canh);
        }
        catch (Exception ngoai_le)
        {
            await xu_ly_ngoai_le_async(ngu_canh, ngoai_le);
        }
    }

    private async Task xu_ly_ngoai_le_async(HttpContext ngu_canh, Exception ngoai_le)
    {
        int ma_trang_thai = StatusCodes.Status500InternalServerError;
        string thong_bao = "Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.";

        switch (ngoai_le)
        {
            case NghiepVuException loi_nghiep_vu:
                ma_trang_thai = loi_nghiep_vu.MaTrangThai;
                thong_bao = loi_nghiep_vu.Message;
                break;
            case KhongTimThayException loi_khong_thay:
                ma_trang_thai = StatusCodes.Status404NotFound;
                thong_bao = loi_khong_thay.Message;
                break;
            case KhongCoQuyenException loi_quyen:
                ma_trang_thai = StatusCodes.Status403Forbidden;
                thong_bao = loi_quyen.Message;
                break;
            case UnauthorizedAccessException loi_xac_thuc:
                ma_trang_thai = StatusCodes.Status401Unauthorized;
                thong_bao = loi_xac_thuc.Message;
                break;
            default:
                _nhat_ky.LogError(ngoai_le, "Lỗi hệ thống chưa được xử lý.");
                break;
        }

        ngu_canh.Response.ContentType = "application/json";
        ngu_canh.Response.StatusCode = ma_trang_thai;

        var phan_hoi = ApiResponse<object>.that_bai(thong_bao);
        var tuy_chon_json = new JsonSerializerOptions
        {
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase
        };
        await ngu_canh.Response.WriteAsync(JsonSerializer.Serialize(phan_hoi, tuy_chon_json));
    }
}
