using ClinicBooking.Api.Models.Dtos;
using ClinicBooking.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinicBooking.Api.Controllers;

[ApiController]
[Route("api/system-configs")]
[Authorize(Roles = "Admin")]
public class SystemConfigController : ControllerBase
{
    private readonly ISystemConfigService _dich_vu_cau_hinh;

    public SystemConfigController(ISystemConfigService dich_vu_cau_hinh)
    {
        _dich_vu_cau_hinh = dich_vu_cau_hinh;
    }

    [HttpGet]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<SystemConfigDto>>>> lay_tat_ca_async()
    {
        var ket_qua = await _dich_vu_cau_hinh.lay_tat_ca_async();
        return Ok(ApiResponse<IReadOnlyList<SystemConfigDto>>.thanh_cong(ket_qua));
    }

    [HttpGet("{key}")]
    public async Task<ActionResult<ApiResponse<SystemConfigDto>>> lay_theo_ma_async(string key)
    {
        var danh_sach = await _dich_vu_cau_hinh.lay_tat_ca_async();
        var muc = danh_sach.FirstOrDefault(x => x.ConfigKey == key);
        if (muc == null)
        {
            return NotFound(ApiResponse<SystemConfigDto>.that_bai("Không tìm thấy tham số cấu hình."));
        }
        return Ok(ApiResponse<SystemConfigDto>.thanh_cong(muc));
    }

    [HttpPut("{key}")]
    public async Task<ActionResult<ApiResponse<SystemConfigDto>>> cap_nhat_async(
        string key,
        [FromBody] UpdateSystemConfigRequest yeu_cau)
    {
        var ket_qua = await _dich_vu_cau_hinh.cap_nhat_async(key, yeu_cau);
        return Ok(ApiResponse<SystemConfigDto>.thanh_cong(ket_qua, "Cập nhật tham số cấu hình thành công."));
    }
}