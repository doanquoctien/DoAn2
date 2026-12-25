using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ClinicBooking.Api.Models.Entities;

/// <summary>
/// Thuc the thong tin chuyen mon bac si (ke thua NhanVien).
/// </summary>
[Table("BacSi")]
public class Doctor
{
    [Key]
    public int DoctorId { get; set; }

    public int UserId { get; set; }

    public int SpecialtyId { get; set; }

    [MaxLength(100)]
    public string? Title { get; set; }

    [MaxLength(100)]
    public string? ClinicRoom { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal ConsultationFee { get; set; }

    public int ExperienceYears { get; set; }

    [Column(TypeName = "decimal(3,2)")]
    public decimal AverageRating { get; set; } = 0m;

    [MaxLength(1000)]
    public string? Bio { get; set; }

    [MaxLength(500)]
    public string? AvatarUrl { get; set; }

    public bool IsActive { get; set; } = true;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    [ForeignKey(nameof(UserId))]
    public User User { get; set; } = null!;

    [ForeignKey(nameof(SpecialtyId))]
    public Specialty Specialty { get; set; } = null!;

    public ICollection<ScheduleTemplate> ScheduleTemplates { get; set; } = new List<ScheduleTemplate>();

    public ICollection<Schedule> Schedules { get; set; } = new List<Schedule>();

    public ICollection<Appointment> Appointments { get; set; } = new List<Appointment>();

    public ICollection<DoctorReview> Reviews { get; set; } = new List<DoctorReview>();
}