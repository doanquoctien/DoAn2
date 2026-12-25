using System.ComponentModel.DataAnnotations;

namespace ClinicBooking.Api.Models.Dtos;

public class SpecialtyDto
{
    public int SpecialtyId { get; set; }
    public string SpecialtyName { get; set; } = string.Empty;
    public string? Description { get; set; }
    public bool IsActive { get; set; }
    public int DoctorCount { get; set; }
}

public class SpecialtyRequest
{
    [Required(ErrorMessage = "Tên chuyên khoa không được để trống.")]
    [MaxLength(150)]
    public string SpecialtyName { get; set; } = string.Empty;

    [MaxLength(500)]
    public string? Description { get; set; }

    public bool IsActive { get; set; } = true;
}
