using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using ClinicBooking.Api.Models.Entities;
using Microsoft.IdentityModel.Tokens;

namespace ClinicBooking.Api.Helpers;

/// <summary>
/// Ho tro tao JWT access token cho nguoi dung.
/// </summary>
public class JwtHelper
{
    private readonly IConfiguration _cau_hinh;

    public JwtHelper(IConfiguration cau_hinh)
    {
        _cau_hinh = cau_hinh;
    }

    public (string token, DateTime het_han) tao_token_jwt(User nguoi_dung)
    {
        string? khoa_bi_mat = _cau_hinh["Jwt:Key"];
        if (string.IsNullOrWhiteSpace(khoa_bi_mat) || Encoding.UTF8.GetByteCount(khoa_bi_mat) < 32)
        {
            throw new InvalidOperationException("Chưa cấu hình khóa bí mật JWT hợp lệ (Jwt:Key phải có tối thiểu 32 ký tự).");
        }
        string nha_phat_hanh = _cau_hinh["Jwt:Issuer"] ?? "ClinicBooking.Api";
        string doi_tuong = _cau_hinh["Jwt:Audience"] ?? "ClinicBooking.Frontend";
        int so_phut_het_han = int.TryParse(_cau_hinh["Jwt:ExpireMinutes"], out int phut) ? phut : 60;

        var danh_sach_claim = new List<Claim>
        {
            new Claim(ClaimTypes.NameIdentifier, nguoi_dung.UserId.ToString()),
            new Claim("UserId", nguoi_dung.UserId.ToString()),
            new Claim(ClaimTypes.Role, nguoi_dung.Role.RoleName),
            new Claim(ClaimTypes.Email, nguoi_dung.Email),
            new Claim(ClaimTypes.Name, nguoi_dung.FullName)
        };

        var khoa_ky = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(khoa_bi_mat));
        var thong_tin_ky = new SigningCredentials(khoa_ky, SecurityAlgorithms.HmacSha256);
        DateTime thoi_diem_het_han = DateTime.UtcNow.AddMinutes(so_phut_het_han);

        var mo_ta_token = new JwtSecurityToken(
            issuer: nha_phat_hanh,
            audience: doi_tuong,
            claims: danh_sach_claim,
            expires: thoi_diem_het_han,
            signingCredentials: thong_tin_ky
        );

        string chuoi_token = new JwtSecurityTokenHandler().WriteToken(mo_ta_token);
        return (chuoi_token, thoi_diem_het_han);
    }
}
