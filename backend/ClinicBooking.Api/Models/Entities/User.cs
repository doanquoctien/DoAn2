using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ClinicBooking.Api.Models.Entities;

/// <summary>
/// Thuc the tai khoan nguoi dung goc (cha chung theo chien luoc TPT cho BenhNhan, NhanVien -> BacSi/LeTan/QuanTriVien).
/// </summary>
[Table("NguoiDung")]
public class User
{
    [Key]
    public int UserId { get; set; }

    public int RoleId { get; set; }

    [Required]
    [MaxLength(150)]
    public string FullName { get; set; } = string.Empty;

    [Required]
    [MaxLength(150)]
    public string Email { get; set; } = string.Empty;

    [Required]
    [MaxLength(255)]
    public string PasswordHash { get; set; } = string.Empty;

    [MaxLength(20)]
    public string? PhoneNumber { get; set; }

    public bool IsActive { get; set; } = true;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    [ForeignKey(nameof(RoleId))]
    public Role Role { get; set; } = null!;

    public Patient? Patient { get; set; }

    public Staff? Staff { get; set; }

    public Doctor? Doctor { get; set; }
}