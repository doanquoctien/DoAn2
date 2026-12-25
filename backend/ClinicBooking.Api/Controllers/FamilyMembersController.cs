using ClinicBooking.Api.Data;
using ClinicBooking.Api.Helpers;
using ClinicBooking.Api.Models.Dtos;
using ClinicBooking.Api.Models.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ClinicBooking.Api.Controllers;

[ApiController]
[Route("api/family-members")]
[Authorize(Roles = "Patient")]
public class FamilyMembersController : ControllerBase
{
    private readonly ClinicDbContext _ngu_canh;

    public FamilyMembersController(ClinicDbContext ngu_canh)
    {
        _ngu_canh = ngu_canh;
    }

    [HttpGet]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<FamilyMemberDto>>>> lay_danh_sach_async()
    {
        int ma_nguoi_dung = User.lay_ma_nguoi_dung();
        var danh_sach = await _ngu_canh.FamilyMembers
            .AsNoTracking()
            .Where(f => f.PatientId == ma_nguoi_dung && f.IsActive)
            .OrderBy(f => f.FullName)
            .Select(f => chuyen_sang_dto(f))
            .ToListAsync();

        return Ok(ApiResponse<IReadOnlyList<FamilyMemberDto>>.thanh_cong(danh_sach));
    }

    [HttpPost]
    public async Task<ActionResult<ApiResponse<FamilyMemberDto>>> tao_moi_async([FromBody] FamilyMemberRequest yeu_cau)
    {
        int ma_nguoi_dung = User.lay_ma_nguoi_dung();
        var nguoi_than = new FamilyMember
        {
            PatientId = ma_nguoi_dung,
            FullName = yeu_cau.FullName.Trim(),
            Relationship = yeu_cau.Relationship.Trim(),
            PhoneNumber = yeu_cau.PhoneNumber?.Trim(),
            Gender = yeu_cau.Gender?.Trim(),
            DateOfBirth = yeu_cau.DateOfBirth,
            MedicalHistory = yeu_cau.MedicalHistory?.Trim(),
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        await _ngu_canh.FamilyMembers.AddAsync(nguoi_than);
        await _ngu_canh.SaveChangesAsync();

        return StatusCode(
            StatusCodes.Status201Created,
            ApiResponse<FamilyMemberDto>.thanh_cong(chuyen_sang_dto(nguoi_than), "Đã thêm hồ sơ người thân."));
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<ApiResponse<FamilyMemberDto>>> cap_nhat_async(int id, [FromBody] FamilyMemberRequest yeu_cau)
    {
        int ma_nguoi_dung = User.lay_ma_nguoi_dung();
        var nguoi_than = await _ngu_canh.FamilyMembers
            .FirstOrDefaultAsync(f => f.FamilyMemberId == id && f.PatientId == ma_nguoi_dung && f.IsActive)
            ?? throw new KhongTimThayException("Không tìm thấy hồ sơ người thân.");

        nguoi_than.FullName = yeu_cau.FullName.Trim();
        nguoi_than.Relationship = yeu_cau.Relationship.Trim();
        nguoi_than.PhoneNumber = yeu_cau.PhoneNumber?.Trim();
        nguoi_than.Gender = yeu_cau.Gender?.Trim();
        nguoi_than.DateOfBirth = yeu_cau.DateOfBirth;
        nguoi_than.MedicalHistory = yeu_cau.MedicalHistory?.Trim();
        nguoi_than.UpdatedAt = DateTime.UtcNow;

        await _ngu_canh.SaveChangesAsync();
        return Ok(ApiResponse<FamilyMemberDto>.thanh_cong(chuyen_sang_dto(nguoi_than), "Cập nhật hồ sơ người thân thành công."));
    }

    [HttpDelete("{id:int}")]
    public async Task<ActionResult<ApiResponse<object>>> xoa_async(int id)
    {
        int ma_nguoi_dung = User.lay_ma_nguoi_dung();
        var nguoi_than = await _ngu_canh.FamilyMembers
            .FirstOrDefaultAsync(f => f.FamilyMemberId == id && f.PatientId == ma_nguoi_dung && f.IsActive)
            ?? throw new KhongTimThayException("Không tìm thấy hồ sơ người thân.");

        bool co_lich_hen = await _ngu_canh.Appointments.AnyAsync(a => a.FamilyMemberId == id);
        if (co_lich_hen)
        {
            nguoi_than.IsActive = false;
            nguoi_than.UpdatedAt = DateTime.UtcNow;
        }
        else
        {
            _ngu_canh.FamilyMembers.Remove(nguoi_than);
        }

        await _ngu_canh.SaveChangesAsync();
        return Ok(ApiResponse<object>.thanh_cong(null, "Đã xóa hồ sơ người thân."));
    }

    private static FamilyMemberDto chuyen_sang_dto(FamilyMember f)
    {
        return new FamilyMemberDto
        {
            FamilyMemberId = f.FamilyMemberId,
            UserId = f.PatientId,
            FullName = f.FullName,
            Relationship = f.Relationship,
            PhoneNumber = f.PhoneNumber,
            Gender = f.Gender,
            DateOfBirth = f.DateOfBirth,
            MedicalHistory = f.MedicalHistory
        };
    }
}
