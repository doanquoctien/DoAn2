using ClinicBooking.Api.Helpers;
using ClinicBooking.Api.Models.Dtos;
using ClinicBooking.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinicBooking.Api.Controllers;

[ApiController]
[Route("api/schedules")]
public class SchedulesController : ControllerBase
{
    private readonly IScheduleService _dich_vu_khung_gio;

    public SchedulesController(IScheduleService dich_vu_khung_gio)
    {
        _dich_vu_khung_gio = dich_vu_khung_gio;
    }

    [HttpGet("doctor/{id:int}")]
    [AllowAnonymous]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<ScheduleDto>>>> lay_theo_bac_si_async(
        int id,
        [FromQuery] DateOnly? date,
        [FromQuery] bool onlyAvailable = false)
    {
        var ket_qua = await _dich_vu_khung_gio.lay_theo_bac_si_async(id, date);
        if (onlyAvailable)
        {
            ket_qua = ket_qua.Where(s => s.IsAvailable).ToList();
        }
        return Ok(ApiResponse<IReadOnlyList<ScheduleDto>>.thanh_cong(ket_qua));
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<ApiResponse<ScheduleDto>>> tao_moi_async(
        [FromBody] CreateScheduleRequest yeu_cau,
        [FromQuery] int? doctorId)
    {
        var ket_qua = await _dich_vu_khung_gio.tao_moi_async(
            User.lay_ma_nguoi_dung(),
            User.lay_vai_tro(),
            doctorId,
            yeu_cau);
        return StatusCode(StatusCodes.Status201Created, ApiResponse<ScheduleDto>.thanh_cong(ket_qua, "Tạo khung giờ thành công."));
    }

    [HttpPost("bulk")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<ScheduleDto>>>> tao_hang_loat_async(
        [FromBody] CreateBulkSchedulesRequest yeu_cau,
        [FromQuery] int? doctorId)
    {
        var ket_qua = await _dich_vu_khung_gio.tao_hang_loat_async(
            User.lay_ma_nguoi_dung(),
            User.lay_vai_tro(),
            doctorId,
            yeu_cau);
        return StatusCode(StatusCodes.Status201Created, ApiResponse<IReadOnlyList<ScheduleDto>>.thanh_cong(ket_qua, $"Đã tạo {ket_qua.Count} khung giờ làm việc."));
    }

    [HttpPost("recurring")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<ScheduleDto>>>> tao_lich_dinh_ky_async(
        [FromBody] CreateRecurringScheduleRequest yeu_cau,
        [FromQuery] int? doctorId)
    {
        var ket_qua = await _dich_vu_khung_gio.tao_lich_dinh_ky_async(
            User.lay_ma_nguoi_dung(),
            User.lay_vai_tro(),
            doctorId,
            yeu_cau);
        return StatusCode(StatusCodes.Status201Created, ApiResponse<IReadOnlyList<ScheduleDto>>.thanh_cong(ket_qua, $"Đã tạo định kỳ {ket_qua.Count} khung giờ làm việc mới."));
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<ApiResponse<ScheduleDto>>> cap_nhat_async(int id, [FromBody] UpdateScheduleRequest yeu_cau)
    {
        var ket_qua = await _dich_vu_khung_gio.cap_nhat_async(
            id,
            User.lay_ma_nguoi_dung(),
            User.lay_vai_tro(),
            yeu_cau);
        return Ok(ApiResponse<ScheduleDto>.thanh_cong(ket_qua, "Cập nhật khung giờ thành công."));
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<ApiResponse<object>>> xoa_async(int id)
    {
        await _dich_vu_khung_gio.xoa_async(id, User.lay_ma_nguoi_dung(), User.lay_vai_tro());
        return Ok(ApiResponse<object>.thanh_cong(null, "Đã xóa khung giờ làm việc."));
    }
}