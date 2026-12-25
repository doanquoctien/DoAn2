using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ClinicBooking.Api.Models.Entities;

/// <summary>
/// Nhat ky vong doi trang thai lich hen (dat lich, doi lich, check-in, hoan tat, huy, no-show).
/// </summary>
[Table("LichSuLichHen")]
public class AppointmentAuditLog
{
    [Key]
    public int AuditLogId { get; set; }

    public int AppointmentId { get; set; }

    [Required]
    [MaxLength(50)]
    public string Action { get; set; } = string.Empty;

    [MaxLength(30)]
    public string? OldStatus { get; set; }

    [Required]
    [MaxLength(30)]
    public string NewStatus { get; set; } = string.Empty;

    [MaxLength(500)]
    public string? Description { get; set; }

    public int? PerformedByUserId { get; set; }

    [MaxLength(150)]
    public string? PerformedByName { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    [ForeignKey(nameof(AppointmentId))]
    public Appointment Appointment { get; set; } = null!;

    [ForeignKey(nameof(PerformedByUserId))]
    public User? PerformedByUser { get; set; }
}
