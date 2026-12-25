using ClinicBooking.Api.Helpers;
using ClinicBooking.Api.Models.Dtos;
using ClinicBooking.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinicBooking.Api.Controllers;

[ApiController]
[Route("api/appointments")]
[Authorize]
public class AppointmentsController : ControllerBase
{
    private readonly IAppointmentService _dich_vu_lich_hen;

    public AppointmentsController(IAppointmentService dich_vu_lich_hen)
    {
        _dich_vu_lich_hen = dich_vu_lich_hen;
    }

    [HttpPost]
    [Authorize(Roles = "Patient")]
    public async Task<ActionResult<ApiResponse<AppointmentDto>>> dat_lich_kham_async([FromBody] CreateAppointmentRequest yeu_cau)
    {
        var ket_qua = await _dich_vu_lich_hen.dat_lich_kham_async(User.lay_ma_nguoi_dung(), yeu_cau);
        return StatusCode(StatusCodes.Status201Created, ApiResponse<AppointmentDto>.thanh_cong(ket_qua, "Đặt lịch khám thành công."));
    }

    [HttpGet("my-history")]
    [Authorize(Roles = "Patient")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<AppointmentDto>>>> lay_lich_su_cua_toi_async()
    {
        var ket_qua = await _dich_vu_lich_hen.lay_lich_su_benh_nhan_async(User.lay_ma_nguoi_dung());
        return Ok(ApiResponse<IReadOnlyList<AppointmentDto>>.thanh_cong(ket_qua));
    }

    [HttpGet("doctor")]
    [Authorize(Roles = "Doctor")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<AppointmentDto>>>> lay_lich_kham_bac_si_async([FromQuery] DateOnly? date)
    {
        var ket_qua = await _dich_vu_lich_hen.lay_lich_kham_bac_si_async(User.lay_ma_nguoi_dung(), date);
        return Ok(ApiResponse<IReadOnlyList<AppointmentDto>>.thanh_cong(ket_qua));
    }

    [HttpGet]
    [Authorize(Roles = "Admin,Receptionist")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<AppointmentDto>>>> lay_tat_ca_async(
        [FromQuery] DateOnly? date,
        [FromQuery] string? status)
    {
        var ket_qua = await _dich_vu_lich_hen.lay_tat_ca_lich_hen_async(date, status);
        return Ok(ApiResponse<IReadOnlyList<AppointmentDto>>.thanh_cong(ket_qua));
    }

    [HttpGet("{id:int}/qr-image")]
    public async Task<IActionResult> lay_anh_qr_async(int id)
    {
        byte[] du_lieu_anh = await _dich_vu_lich_hen.lay_anh_qr_async(id, User.lay_ma_nguoi_dung(), User.lay_vai_tro());
        return File(du_lieu_anh, "image/png");
    }

    [HttpPut("{id:int}/confirm")]
    [Authorize(Roles = "Patient")]
    public async Task<ActionResult<ApiResponse<AppointmentDto>>> xac_nhan_tai_kham_async(int id)
    {
        var ket_qua = await _dich_vu_lich_hen.xac_nhan_tai_kham_async(id, User.lay_ma_nguoi_dung());
        return Ok(ApiResponse<AppointmentDto>.thanh_cong(ket_qua, "Xác nhận lịch tái khám thành công."));
    }

    [HttpPut("{id:int}/reschedule")]
    [Authorize(Roles = "Patient")]
    public async Task<ActionResult<ApiResponse<AppointmentDto>>> doi_lich_benh_nhan_async(
        int id,
        [FromBody] RescheduleAppointmentRequest yeu_cau)
    {
        var ket_qua = await _dich_vu_lich_hen.doi_lich_benh_nhan_async(id, User.lay_ma_nguoi_dung(), yeu_cau);
        return Ok(ApiResponse<AppointmentDto>.thanh_cong(ket_qua, "Đổi lịch khám thành công."));
    }

    [HttpPut("{id:int}/cancel")]
    [Authorize(Roles = "Patient")]
    public async Task<ActionResult<ApiResponse<AppointmentDto>>> huy_lich_hen_async(
        int id,
        [FromBody] CancelAppointmentRequest? yeu_cau)
    {
        var ket_qua = await _dich_vu_lich_hen.huy_lich_hen_async(
            id,
            User.lay_ma_nguoi_dung(),
            User.lay_vai_tro(),
            yeu_cau);
        return Ok(ApiResponse<AppointmentDto>.thanh_cong(ket_qua, "Hủy lịch hẹn thành công."));
    }

    [HttpPost("checkin-qr")]
    [Authorize(Roles = "Receptionist")]
    public async Task<ActionResult<ApiResponse<AppointmentDto>>> check_in_qr_async([FromBody] CheckInQrRequest yeu_cau)
    {
        var ket_qua = await _dich_vu_lich_hen.check_in_qr_async(
            User.lay_ma_nguoi_dung(),
            User.lay_vai_tro(),
            yeu_cau);
        return Ok(ApiResponse<AppointmentDto>.thanh_cong(ket_qua, "Tiếp đón check-in QR thành công."));
    }

    [HttpPut("{id:int}/undo-checkin")]
    [Authorize(Roles = "Receptionist")]
    public async Task<ActionResult<ApiResponse<AppointmentDto>>> hoan_tac_check_in_async(int id)
    {
        var ket_qua = await _dich_vu_lich_hen.hoan_tac_check_in_async(
            id,
            User.lay_ma_nguoi_dung(),
            User.lay_vai_tro());
        return Ok(ApiResponse<AppointmentDto>.thanh_cong(ket_qua, "Đã hoàn tác tiếp đón thành công."));
    }

    [HttpPost("walk-in")]
    [Authorize(Roles = "Receptionist")]
    public async Task<ActionResult<ApiResponse<AppointmentDto>>> tiep_don_walk_in_async(
        [FromBody] WalkInCheckInRequest yeu_cau)
    {
        var ket_qua = await _dich_vu_lich_hen.tiep_don_walk_in_async(User.lay_ma_nguoi_dung(), yeu_cau);
        return StatusCode(StatusCodes.Status201Created,
            ApiResponse<AppointmentDto>.thanh_cong(ket_qua, "Tiếp đón bệnh nhân vãng lai thành công."));
    }

    [HttpPost("{id:int}/propose-change")]
    [Authorize(Roles = "Doctor")]
    public async Task<ActionResult<ApiResponse<AppointmentDto>>> de_xuat_doi_huy_async(
        int id,
        [FromBody] ProposeChangeRequest yeu_cau)
    {
        var ket_qua = await _dich_vu_lich_hen.de_xuat_doi_huy_async(id, User.lay_ma_nguoi_dung(), yeu_cau);
        return Ok(ApiResponse<AppointmentDto>.thanh_cong(ket_qua, "Đã gửi đề xuất dời/hủy tới Quản trị viên."));
    }

    [HttpPut("{id:int}/reassign")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<ApiResponse<AppointmentDto>>> chuyen_ca_async(
        int id,
        [FromBody] ReassignAppointmentRequest yeu_cau)
    {
        var ket_qua = await _dich_vu_lich_hen.chuyen_ca_lich_hen_async(
            id,
            yeu_cau,
            User.lay_vai_tro(),
            User.lay_ma_nguoi_dung());
        string thong_diep = !string.IsNullOrWhiteSpace(ket_qua.PatientPhone)
            ? $"Điều phối chuyển ca thành công. Đã gửi thông báo tới SĐT {ket_qua.PatientPhone}."
            : "Điều phối chuyển ca thành công.";
        return Ok(ApiResponse<AppointmentDto>.thanh_cong(ket_qua, thong_diep));
    }

    [HttpGet("{id:int}/history")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<AppointmentAuditLogDto>>>> lay_nhat_ky_async(int id)
    {
        var ket_qua = await _dich_vu_lich_hen.lay_nhat_ky_lich_hen_async(
            id,
            User.lay_ma_nguoi_dung(),
            User.lay_vai_tro());
        return Ok(ApiResponse<IReadOnlyList<AppointmentAuditLogDto>>.thanh_cong(ket_qua));
    }

    [HttpGet("queue")]
    public async Task<ActionResult<ApiResponse<ClinicQueueDto>>> lay_hang_doi_async(
        [FromQuery] int? doctorId,
        [FromQuery] DateOnly? date)
    {
        var ket_qua = await _dich_vu_lich_hen.lay_hang_doi_kham_async(
            doctorId,
            date,
            User.lay_ma_nguoi_dung(),
            User.lay_vai_tro());
        return Ok(ApiResponse<ClinicQueueDto>.thanh_cong(ket_qua));
    }

    [HttpGet("my-reminders")]
    [Authorize(Roles = "Patient")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<PatientReminderDto>>>> lay_nhac_lich_cua_toi_async()
    {
        var ket_qua = await _dich_vu_lich_hen.lay_nhac_lich_benh_nhan_async(User.lay_ma_nguoi_dung());
        return Ok(ApiResponse<IReadOnlyList<PatientReminderDto>>.thanh_cong(ket_qua));
    }
}