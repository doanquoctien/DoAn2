using ClinicBooking.Api.Helpers;
using ClinicBooking.Api.Models.Dtos;
using ClinicBooking.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinicBooking.Api.Controllers;

[ApiController]
[Route("api/invoices")]
[Authorize]
public class InvoicesController : ControllerBase
{
    private readonly IInvoiceService _dich_vu_hoa_don;

    public InvoicesController(IInvoiceService dich_vu_hoa_don)
    {
        _dich_vu_hoa_don = dich_vu_hoa_don;
    }

    [HttpGet]
    [Authorize(Roles = "Receptionist,Admin")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<InvoiceDto>>>> lay_danh_sach_async(
        [FromQuery] string? status,
        [FromQuery] DateOnly? fromDate,
        [FromQuery] DateOnly? toDate)
    {
        var ket_qua = await _dich_vu_hoa_don.lay_danh_sach_async(status, fromDate, toDate);
        return Ok(ApiResponse<IReadOnlyList<InvoiceDto>>.thanh_cong(ket_qua));
    }

    [HttpGet("appointment/{appointmentId:int}")]
    public async Task<ActionResult<ApiResponse<InvoiceDto>>> lay_theo_lich_hen_async(int appointmentId)
    {
        var ket_qua = await _dich_vu_hoa_don.lay_theo_lich_hen_async(
            appointmentId,
            User.lay_ma_nguoi_dung(),
            User.lay_vai_tro());
        return Ok(ApiResponse<InvoiceDto>.thanh_cong(ket_qua));
    }

    [HttpPost("appointment/{appointmentId:int}/collect")]
    [Authorize(Roles = "Receptionist")]
    public async Task<ActionResult<ApiResponse<InvoiceDto>>> thu_phi_tai_quay_async(
        int appointmentId,
        [FromBody] CollectPaymentRequest yeu_cau)
    {
        var ket_qua = await _dich_vu_hoa_don.thu_phi_tai_quay_async(
            appointmentId,
            yeu_cau,
            User.lay_ma_nguoi_dung());
        return Ok(ApiResponse<InvoiceDto>.thanh_cong(ket_qua, "Thu phí hóa đơn thành công."));
    }

    [HttpPost("appointment/{appointmentId:int}/pay-online")]
    [Authorize(Roles = "Patient")]
    public async Task<ActionResult<ApiResponse<InvoiceDto>>> thanh_toan_online_async(
        int appointmentId,
        [FromBody] PayOnlineRequest yeu_cau)
    {
        var ket_qua = await _dich_vu_hoa_don.thanh_toan_online_async(
            appointmentId,
            yeu_cau,
            User.lay_ma_nguoi_dung());
        return Ok(ApiResponse<InvoiceDto>.thanh_cong(ket_qua, "Thanh toán trực tuyến thành công."));
    }

    [HttpGet("appointment/{appointmentId:int}/pdf")]
    public async Task<IActionResult> xuat_hoa_don_pdf_async(int appointmentId)
    {
        var (noi_dung, ten_tep) = await _dich_vu_hoa_don.xuat_hoa_don_pdf_async(
            appointmentId,
            User.lay_ma_nguoi_dung(),
            User.lay_vai_tro());
        return File(noi_dung, "application/pdf", ten_tep);
    }
}