using System.ComponentModel.DataAnnotations;

namespace ClinicBooking.Api.Models.Dtos;

public class FamilyMemberRequest
{
    [Required(ErrorMessage = "Họ tên người thân không được để trống.")]
    [MaxLength(150)]
    public string FullName { get; set; } = string.Empty;

    [Required(ErrorMessage = "Mối quan hệ không được để trống.")]
    [MaxLength(50)]
    public string Relationship { get; set; } = string.Empty;

    [MaxLength(20)]
    public string? PhoneNumber { get; set; }

    [MaxLength(20)]
    public string? Gender { get; set; }

    public DateOnly? DateOfBirth { get; set; }

    [MaxLength(500)]
    public string? MedicalHistory { get; set; }
}

public class FamilyMemberDto
{
    public int FamilyMemberId { get; set; }
    public int UserId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Relationship { get; set; } = string.Empty;
    public string? PhoneNumber { get; set; }
    public string? Gender { get; set; }
    public DateOnly? DateOfBirth { get; set; }
    public string? MedicalHistory { get; set; }
}
