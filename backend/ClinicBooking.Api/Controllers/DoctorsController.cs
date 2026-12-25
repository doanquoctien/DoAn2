using ClinicBooking.Api.Models.Dtos;
using ClinicBooking.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinicBooking.Api.Controllers;

[ApiController]
[Route("api/doctors")]
public class DoctorsController : ControllerBase
{
    private readonly IDoctorService _dich_vu_bac_si;

    public DoctorsController(IDoctorService dich_vu_bac_si)
    {
        _dich_vu_bac_si = dich_vu_bac_si;
    }

    [HttpGet]
    [AllowAnonymous]
    public async Task<ActionResult<ApiResponse<PagedResult<DoctorDto>>>> lay_danh_sach_async([FromQuery] DoctorFilterQuery bo_loc)
    {
        if (bo_loc.IncludeInactive && !User.IsInRole("Admin"))
        {
            bo_loc.IncludeInactive = false;
        }
        var ket_qua = await _dich_vu_bac_si.tim_kiem_async(bo_loc);
        return Ok(ApiResponse<PagedResult<DoctorDto>>.thanh_cong(ket_qua));
    }

    [HttpGet("{id:int}")]
    [AllowAnonymous]
    public async Task<ActionResult<ApiResponse<DoctorDto>>> lay_chi_tiet_async(int id)
    {
        var ket_qua = await _dich_vu_bac_si.lay_chi_tiet_async(id);
        return Ok(ApiResponse<DoctorDto>.thanh_cong(ket_qua));
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<ApiResponse<DoctorDto>>> tao_moi_async([FromBody] CreateDoctorRequest yeu_cau)
    {
        var ket_qua = await _dich_vu_bac_si.tao_moi_async(yeu_cau);
        return StatusCode(StatusCodes.Status201Created, ApiResponse<DoctorDto>.thanh_cong(ket_qua, "Thêm bác sĩ thành công."));
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<ApiResponse<DoctorDto>>> cap_nhat_async(int id, [FromBody] UpdateDoctorRequest yeu_cau)
    {
        var ket_qua = await _dich_vu_bac_si.cap_nhat_async(id, yeu_cau);
        return Ok(ApiResponse<DoctorDto>.thanh_cong(ket_qua, "Cập nhật thông tin bác sĩ thành công."));
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<ApiResponse<object>>> xoa_async(int id)
    {
        bool da_xoa_han = await _dich_vu_bac_si.xoa_async(id);
        string thong_bao = da_xoa_han
            ? "Đã xóa bác sĩ thành công."
            : "Bác sĩ đã có lịch hẹn liên kết nên hệ thống đã ngừng kích hoạt tài khoản bác sĩ.";
        return Ok(ApiResponse<object>.thanh_cong(new { daXoaHan = da_xoa_han }, thong_bao));
    }
}
