using ClinicBooking.Api.Helpers;
using ClinicBooking.Api.Models.Dtos;
using ClinicBooking.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinicBooking.Api.Controllers;

[ApiController]
[Route("api/schedule-templates")]
[Authorize]
public class ScheduleTemplatesController : ControllerBase
{
    private readonly IScheduleTemplateService _dich_vu_mau_lich;

    public ScheduleTemplatesController(IScheduleTemplateService dich_vu_mau_lich)
    {
        _dich_vu_mau_lich = dich_vu_mau_lich;
    }

    [HttpPost]
    [Authorize(Roles = "Doctor")]
    public async Task<ActionResult<ApiResponse<ScheduleTemplateDto>>> dang_ky_mau_lich_async(
        [FromBody] CreateScheduleTemplateRequest yeu_cau)
    {
        var ket_qua = await _dich_vu_mau_lich.dang_ky_mau_lich_async(User.lay_ma_nguoi_dung(), yeu_cau);
        return StatusCode(StatusCodes.Status201Created,
            ApiResponse<ScheduleTemplateDto>.thanh_cong(ket_qua, "Đã gửi đơn xin nghỉ chờ Quản trị viên duyệt."));
    }

    [HttpGet("doctor")]
    [Authorize(Roles = "Doctor")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<ScheduleTemplateDto>>>> lay_cua_bac_si_async()
    {
        var ket_qua = await _dich_vu_mau_lich.lay_cua_bac_si_async(User.lay_ma_nguoi_dung());
        return Ok(ApiResponse<IReadOnlyList<ScheduleTemplateDto>>.thanh_cong(ket_qua));
    }

    [HttpGet]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<ScheduleTemplateDto>>>> lay_tat_ca_async(
        [FromQuery] bool? onlyPending = null)
    {
        var ket_qua = await _dich_vu_mau_lich.lay_tat_ca_async(onlyPending);
        return Ok(ApiResponse<IReadOnlyList<ScheduleTemplateDto>>.thanh_cong(ket_qua));
    }

    [HttpPost("{id:int}/approve")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<ApiResponse<object>>> duyet_va_sinh_ca_async(
        int id,
        [FromBody] ApproveScheduleTemplateRequest yeu_cau)
    {
        var (mau, ca_moi) = await _dich_vu_mau_lich.duyet_va_sinh_ca_async(id, yeu_cau);
        string thong_diep = mau.RequestType == "XinNghi"
            ? "Đã duyệt đơn xin nghỉ của bác sĩ và tự động gỡ các ca trống trong khung giờ nghỉ."
            : $"Đã duyệt mẫu lịch và sinh {ca_moi.Count} ca làm việc mới.";
        return Ok(ApiResponse<object>.thanh_cong(
            new { template = mau, schedules = ca_moi },
            thong_diep));
    }

    [HttpPost("admin-create")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<ApiResponse<object>>> tao_truc_tiep_async(
        [FromBody] AdminCreateScheduleTemplateRequest yeu_cau)
    {
        var (mau, ca_moi) = await _dich_vu_mau_lich.tao_va_sinh_ca_truc_tiep_async(yeu_cau);
        return StatusCode(StatusCodes.Status201Created, ApiResponse<object>.thanh_cong(
            new { template = mau, schedules = ca_moi },
            $"Đã xếp lịch trực tiếp và sinh {ca_moi.Count} ca làm việc mới."));
    }
}