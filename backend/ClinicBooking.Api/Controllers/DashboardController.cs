using ClinicBooking.Api.BackgroundJobs;
using ClinicBooking.Api.Models.Dtos;
using ClinicBooking.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinicBooking.Api.Controllers;

[ApiController]
[Route("api/dashboard")]
[Authorize(Roles = "Admin")]
public class DashboardController : ControllerBase
{
    private readonly IDashboardService _dich_vu_thong_ke;
    private readonly AppointmentReminderBackgroundService _bo_dinh_thoi;

    public DashboardController(
        IDashboardService dich_vu_thong_ke,
        AppointmentReminderBackgroundService bo_dinh_thoi)
    {
        _dich_vu_thong_ke = dich_vu_thong_ke;
        _bo_dinh_thoi = bo_dinh_thoi;
    }

    [HttpGet("stats")]
    public async Task<ActionResult<ApiResponse<DashboardStatsDto>>> lay_thong_ke_async(
        [FromQuery] DateOnly? fromDate,
        [FromQuery] DateOnly? toDate)
    {
        var ket_qua = await _dich_vu_thong_ke.lay_thong_ke_async(fromDate, toDate);
        return Ok(ApiResponse<DashboardStatsDto>.thanh_cong(ket_qua));
    }

    [HttpGet("appointment-chart")]
    public async Task<ActionResult<ApiResponse<AppointmentChartDto>>> lay_bieu_do_lich_hen_async(
        [FromQuery] string? type,
        [FromQuery] int? month,
        [FromQuery] int? year)
    {
        var ket_qua = await _dich_vu_thong_ke.lay_bieu_do_lich_hen_async(type, month, year);
        return Ok(ApiResponse<AppointmentChartDto>.thanh_cong(ket_qua));
    }

    [HttpGet("export-report")]
    public async Task<IActionResult> xuat_bao_cao_async(
        [FromQuery] DateOnly? fromDate,
        [FromQuery] DateOnly? toDate,
        [FromQuery] string? format,
        [FromQuery] string? type,
        [FromQuery] int? month,
        [FromQuery] int? year)
    {
        var (noi_dung, ten_tep, loai_noi_dung) = await _dich_vu_thong_ke.xuat_bao_cao_async(
            fromDate,
            toDate,
            format,
            type,
            month,
            year);
        return File(noi_dung, loai_noi_dung, ten_tep);
    }

    [HttpPost("run-scheduler")]
    public async Task<ActionResult<ApiResponse<object>>> chay_bo_dinh_thoi_async()
    {
        var kq = await _bo_dinh_thoi.xu_ly_chu_ky_day_du_async();
        return Ok(ApiResponse<object>.thanh_cong(new
        {
            cancelledOverdue = kq.SoHuyQuaHan,
            markedNoShow = kq.SoNoShow,
            remindersSent = kq.SoNhacLich,
            followUpRemindersSent = kq.SoNhacTaiKham,
            closedExpired = kq.SoDongExpired
        }, "Đã chạy xong 1 chu kỳ Bộ định thời Hệ thống (UC-16)."));
    }
}