using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ClinicBooking.Api.Models.Entities;

/// <summary>
/// Thuc the nhan vien chung (ke thua NguoiDung theo TPT cho QuanTriVien, BacSi, LeTan).
/// </summary>
[Table("NhanVien")]
public class Staff
{
    [Key]
    public int StaffId { get; set; }

    [Required]
    [MaxLength(30)]
    public string EmployeeCode { get; set; } = string.Empty;

    public DateOnly HireDate { get; set; } = DateOnly.FromDateTime(DateTime.UtcNow);

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    [ForeignKey(nameof(StaffId))]
    public User User { get; set; } = null!;

    public Admin? Admin { get; set; }

    public Receptionist? Receptionist { get; set; }
}