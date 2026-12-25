using ClinicBooking.Api.Models.Dtos;
using ClinicBooking.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinicBooking.Api.Controllers;

[ApiController]
[Route("api/specialties")]
public class SpecialtiesController : ControllerBase
{
    private readonly ISpecialtyService _dich_vu_chuyen_khoa;

    public SpecialtiesController(ISpecialtyService dich_vu_chuyen_khoa)
    {
        _dich_vu_chuyen_khoa = dich_vu_chuyen_khoa;
    }

    [HttpGet]
    [AllowAnonymous]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<SpecialtyDto>>>> lay_danh_sach_async([FromQuery] bool includeInactive = false)
    {
        bool chi_hoat_dong = !(includeInactive && User.IsInRole("Admin"));
        var ket_qua = await _dich_vu_chuyen_khoa.lay_danh_sach_async(chi_hoat_dong);
        return Ok(ApiResponse<IReadOnlyList<SpecialtyDto>>.thanh_cong(ket_qua));
    }

    [HttpGet("{id:int}")]
    [AllowAnonymous]
    public async Task<ActionResult<ApiResponse<SpecialtyDto>>> lay_chi_tiet_async(int id)
    {
        var ket_qua = await _dich_vu_chuyen_khoa.lay_chi_tiet_async(id);
        return Ok(ApiResponse<SpecialtyDto>.thanh_cong(ket_qua));
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<ApiResponse<SpecialtyDto>>> tao_moi_async([FromBody] SpecialtyRequest yeu_cau)
    {
        var ket_qua = await _dich_vu_chuyen_khoa.tao_moi_async(yeu_cau);
        return StatusCode(StatusCodes.Status201Created, ApiResponse<SpecialtyDto>.thanh_cong(ket_qua, "Thêm chuyên khoa thành công."));
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<ApiResponse<SpecialtyDto>>> cap_nhat_async(int id, [FromBody] SpecialtyRequest yeu_cau)
    {
        var ket_qua = await _dich_vu_chuyen_khoa.cap_nhat_async(id, yeu_cau);
        return Ok(ApiResponse<SpecialtyDto>.thanh_cong(ket_qua, "Cập nhật chuyên khoa thành công."));
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<ApiResponse<object>>> xoa_async(int id)
    {
        await _dich_vu_chuyen_khoa.xoa_async(id);
        return Ok(ApiResponse<object>.thanh_cong(null, "Đã xóa hoặc ngừng kích hoạt chuyên khoa."));
    }
}
