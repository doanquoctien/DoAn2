using ClinicBooking.Api.Helpers;
using ClinicBooking.Api.Models.Dtos;
using ClinicBooking.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinicBooking.Api.Controllers;

[ApiController]
[Route("api/medical-records")]
[Authorize]
public class MedicalRecordsController : ControllerBase
{
    private readonly IMedicalRecordService _dich_vu_benh_an;

    public MedicalRecordsController(IMedicalRecordService dich_vu_benh_an)
    {
        _dich_vu_benh_an = dich_vu_benh_an;
    }

    [HttpPost]
    [Authorize(Roles = "Doctor")]
    public async Task<ActionResult<ApiResponse<MedicalRecordDto>>> tao_benh_an_async([FromBody] CreateMedicalRecordRequest yeu_cau)
    {
        var ket_qua = await _dich_vu_benh_an.tao_benh_an_async(User.lay_ma_nguoi_dung(), yeu_cau);
        return StatusCode(StatusCodes.Status201Created, ApiResponse<MedicalRecordDto>.thanh_cong(ket_qua, "Lưu bệnh án thành công."));
    }

    [HttpGet("appointment/{id:int}")]
    public async Task<ActionResult<ApiResponse<MedicalRecordDto>>> lay_theo_lich_hen_async(int id)
    {
        var ket_qua = await _dich_vu_benh_an.lay_theo_lich_hen_async(id, User.lay_ma_nguoi_dung(), User.lay_vai_tro());
        return Ok(ApiResponse<MedicalRecordDto>.thanh_cong(ket_qua));
    }

    [HttpGet("appointment/{id:int}/pdf")]
    public async Task<IActionResult> xuat_pdf_async(int id)
    {
        var (noi_dung, ten_tep) = await _dich_vu_benh_an.xuat_benh_an_pdf_async(
            id,
            User.lay_ma_nguoi_dung(),
            User.lay_vai_tro());
        return File(noi_dung, "application/pdf", ten_tep);
    }

    [HttpGet("my-records")]
    [Authorize(Roles = "Patient")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<MedicalRecordDto>>>> lay_cua_toi_async()
    {
        var ket_qua = await _dich_vu_benh_an.lay_cua_benh_nhan_async(User.lay_ma_nguoi_dung());
        return Ok(ApiResponse<IReadOnlyList<MedicalRecordDto>>.thanh_cong(ket_qua));
    }

    [HttpGet("doctor-records")]
    [Authorize(Roles = "Doctor")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<MedicalRecordDto>>>> lay_cua_bac_si_async()
    {
        var ket_qua = await _dich_vu_benh_an.lay_cua_bac_si_async(User.lay_ma_nguoi_dung());
        return Ok(ApiResponse<IReadOnlyList<MedicalRecordDto>>.thanh_cong(ket_qua));
    }
}