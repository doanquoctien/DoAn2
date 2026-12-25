using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ClinicBooking.Api.Models.Entities;

/// <summary>
/// Bang tham so cau hinh nghiep vu he thong (BR01 - BR10).
/// </summary>
[Table("CauHinhHeThong")]
public class SystemConfig
{
    [Key]
    [MaxLength(60)]
    public string ConfigKey { get; set; } = string.Empty;

    [Required]
    [MaxLength(200)]
    public string ConfigValue { get; set; } = string.Empty;

    [MaxLength(500)]
    public string? Description { get; set; }

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}