using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ClinicBooking.Api.Models.Entities;

/// <summary>
/// Thuc the ca lam viec va khung gio kham cua bac si.
/// </summary>
[Table("CaLamViec")]
public class Schedule
{
    [Key]
    public int ScheduleId { get; set; }

    public int DoctorId { get; set; }

    public int? TemplateId { get; set; }

    public DateOnly WorkDate { get; set; }

    public TimeOnly StartTime { get; set; }

    public TimeOnly EndTime { get; set; }

    public int DurationMinutes { get; set; } = 30;

    public DateTime? StartDateTime { get; set; }

    public DateTime? EndDateTime { get; set; }

    public bool IsAvailable { get; set; } = true;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    [ForeignKey(nameof(DoctorId))]
    public Doctor Doctor { get; set; } = null!;

    [ForeignKey(nameof(TemplateId))]
    public ScheduleTemplate? Template { get; set; }

    public ICollection<Appointment> Appointments { get; set; } = new List<Appointment>();
}