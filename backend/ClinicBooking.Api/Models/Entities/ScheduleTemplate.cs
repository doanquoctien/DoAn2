using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ClinicBooking.Api.Models.Entities;

/// <summary>
/// Mau lich ranh / xin nghi dinh ky do Bac si dang ky va Quan tri vien duyet sinh ca.
/// </summary>
[Table("MauLichDinhKy")]
public class ScheduleTemplate
{
    [Key]
    public int TemplateId { get; set; }

    public int DoctorId { get; set; }

    /// <summary>
    /// LichRanh | XinNghi
    /// </summary>
    [Required]
    [MaxLength(30)]
    public string RequestType { get; set; } = "LichRanh";

    /// <summary>
    /// Thu trong tuan theo quy uoc Viet Nam: 2 (Thu 2) .. 8 (Chu nhat).
    /// </summary>
    [Range(2, 8)]
    public int DayOfWeekNumber { get; set; }

    public TimeOnly StartTime { get; set; }

    public TimeOnly EndTime { get; set; }

    public int SlotDurationMinutes { get; set; } = 30;

    public bool IsActive { get; set; } = false;

    [MaxLength(500)]
    public string? Notes { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    [ForeignKey(nameof(DoctorId))]
    public Doctor Doctor { get; set; } = null!;

    public ICollection<Schedule> Schedules { get; set; } = new List<Schedule>();
}