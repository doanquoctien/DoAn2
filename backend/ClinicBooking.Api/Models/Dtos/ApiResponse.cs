namespace ClinicBooking.Api.Models.Dtos;

/// <summary>
/// Dinh dang phan hoi chuan cua API.
/// </summary>
public class ApiResponse<T>
{
    public bool Success { get; set; }
    public string Message { get; set; } = string.Empty;
    public T? Data { get; set; }
    public List<string>? Errors { get; set; }

    public static ApiResponse<T> thanh_cong(T? du_lieu, string thong_bao = "Thành công")
    {
        return new ApiResponse<T>
        {
            Success = true,
            Message = thong_bao,
            Data = du_lieu
        };
    }

    public static ApiResponse<T> that_bai(string thong_bao, List<string>? danh_sach_loi = null)
    {
        return new ApiResponse<T>
        {
            Success = false,
            Message = thong_bao,
            Errors = danh_sach_loi ?? new List<string>()
        };
    }
}
