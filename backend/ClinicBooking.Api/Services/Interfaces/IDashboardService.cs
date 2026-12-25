using ClinicBooking.Api.Models.Dtos;

namespace ClinicBooking.Api.Services.Interfaces;

public interface IDashboardService
{
    Task<DashboardStatsDto> lay_thong_ke_async(DateOnly? tu_ngay = null, DateOnly? den_ngay = null);
    Task<AppointmentChartDto> lay_bieu_do_lich_hen_async(string? loai, int? thang, int? nam);
    Task<(byte[] NoiDung, string TenTep, string ContentType)> xuat_bao_cao_async(
        DateOnly? tu_ngay,
        DateOnly? den_ngay,
        string? dinh_dang,
        string? loai = null,
        int? thang = null,
        int? nam = null);
}