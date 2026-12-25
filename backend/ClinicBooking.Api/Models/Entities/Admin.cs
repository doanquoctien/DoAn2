using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ClinicBooking.Api.Models.Entities;

/// <summary>
/// Thuc the ho so chuyen biet Quan tri vien (ke thua NhanVien theo chien luoc TPT).
/// </summary>
[Table("QuanTriVien")]
public class Admin
{
    [Key]
    public int AdminId { get; set; }

    [Required]
    [MaxLength(50)]
    public string PermissionLevel { get; set; } = "ToanQuyen";

    [Required]
    [MaxLength(100)]
    public string ManagementScope { get; set; } = "HeThong";

    public DateOnly? AppointedDate { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    [ForeignKey(nameof(AdminId))]
    public Staff Staff { get; set; } = null!;
}