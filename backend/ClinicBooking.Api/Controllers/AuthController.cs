using ClinicBooking.Api.Models.Dtos;
using ClinicBooking.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace ClinicBooking.Api.Controllers;

[ApiController]
[Route("api/auth")]
[EnableRateLimiting("auth")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _dich_vu_xac_thuc;

    public AuthController(IAuthService dich_vu_xac_thuc)
    {
        _dich_vu_xac_thuc = dich_vu_xac_thuc;
    }

    [HttpPost("register")]
    [AllowAnonymous]
    public async Task<ActionResult<ApiResponse<AuthResponse>>> dang_ky_async([FromBody] RegisterRequest yeu_cau)
    {
        var ket_qua = await _dich_vu_xac_thuc.dang_ky_async(yeu_cau);
        return StatusCode(StatusCodes.Status201Created, ApiResponse<AuthResponse>.thanh_cong(ket_qua, "Đăng ký tài khoản thành công."));
    }

    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<ActionResult<ApiResponse<AuthResponse>>> dang_nhap_async([FromBody] LoginRequest yeu_cau)
    {
        var ket_qua = await _dich_vu_xac_thuc.dang_nhap_async(yeu_cau);
        return Ok(ApiResponse<AuthResponse>.thanh_cong(ket_qua, "Đăng nhập thành công."));
    }
}
