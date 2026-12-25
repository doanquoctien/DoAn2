using ClinicBooking.Api.Helpers;
using ClinicBooking.Api.Models.Dtos;
using ClinicBooking.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClinicBooking.Api.Controllers;

[ApiController]
[Route("api/users")]
[Authorize]
public class UsersController : ControllerBase
{
    private readonly IAuthService _dich_vu_xac_thuc;

    public UsersController(IAuthService dich_vu_xac_thuc)
    {
        _dich_vu_xac_thuc = dich_vu_xac_thuc;
    }

    [HttpGet("me")]
    public async Task<ActionResult<ApiResponse<UserDto>>> lay_ho_so_ca_nhan_async()
    {
        int ma_nguoi_dung = User.lay_ma_nguoi_dung();
        var ket_qua = await _dich_vu_xac_thuc.lay_thong_tin_ca_nhan_async(ma_nguoi_dung);
        return Ok(ApiResponse<UserDto>.thanh_cong(ket_qua));
    }

    [HttpPut("me")]
    public async Task<ActionResult<ApiResponse<UserDto>>> cap_nhat_ho_so_ca_nhan_async([FromBody] UpdateProfileRequest yeu_cau)
    {
        int ma_nguoi_dung = User.lay_ma_nguoi_dung();
        var ket_qua = await _dich_vu_xac_thuc.cap_nhat_thong_tin_ca_nhan_async(ma_nguoi_dung, yeu_cau);
        return Ok(ApiResponse<UserDto>.thanh_cong(ket_qua, "Cập nhật thông tin cá nhân thành công."));
    }

    [HttpGet]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<UserDto>>>> lay_danh_sach_nguoi_dung_async(
        [FromQuery] string? keyword,
        [FromQuery] string? role)
    {
        var ket_qua = await _dich_vu_xac_thuc.lay_danh_sach_nguoi_dung_async(keyword, role);
        return Ok(ApiResponse<IReadOnlyList<UserDto>>.thanh_cong(ket_qua));
    }

    [HttpPost("staff")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<ApiResponse<UserDto>>> tao_nhan_vien_async([FromBody] CreateStaffRequest yeu_cau)
    {
        var ket_qua = await _dich_vu_xac_thuc.tao_nhan_vien_async(yeu_cau);
        return StatusCode(StatusCodes.Status201Created,
            ApiResponse<UserDto>.thanh_cong(ket_qua, "Tạo tài khoản nhân viên thành công."));
    }

    [HttpPut("{id:int}/status")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<ApiResponse<UserDto>>> cap_nhat_trang_thai_async(
        int id,
        [FromBody] UpdateUserStatusRequest yeu_cau)
    {
        var ket_qua = await _dich_vu_xac_thuc.cap_nhat_trang_thai_nguoi_dung_async(
            id,
            yeu_cau.IsActive,
            User.lay_ma_nguoi_dung());
        string thong_bao = yeu_cau.IsActive ? "Đã mở khóa tài khoản." : "Đã khóa tài khoản.";
        return Ok(ApiResponse<UserDto>.thanh_cong(ket_qua, thong_bao));
    }
}