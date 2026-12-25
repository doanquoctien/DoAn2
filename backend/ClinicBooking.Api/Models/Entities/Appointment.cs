using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using ClinicBooking.Api.Models.Enums;

namespace ClinicBooking.Api.Models.Entities;

/// <summary>
/// Thuc the lich hen kham benh.
/// </summary>
[Table("LichHen")]
public class Appointment
{
    [Key]
    public int AppointmentId { get; set; }

    [Required]
    [MaxLength(30)]
    public string AppointmentCode { get; set; } = string.Empty;

    public int PatientId { get; set; }

    public int ScheduleId { get; set; }

    public int DoctorId { get; set; }

    public int? OriginalAppointmentId { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal Fee { get; set; }

    public AppointmentStatus Status { get; set; } = AppointmentStatus.Confirmed;

    [Required]
    [MaxLength(128)]
    public string QRCode { get; set; } = string.Empty;

    [MaxLength(500)]
    public string? Symptom { get; set; }

    [MaxLength(300)]
    public string? CancelReason { get; set; }

    public DateTime? CancelledAt { get; set; }

    public DateTime? CheckedInAt { get; set; }

    public int? QueueNumber { get; set; }

    public int? FamilyMemberId { get; set; }

    public bool Reminded24h { get; set; } = false;

    public bool Reminded2h { get; set; } = false;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    [ForeignKey(nameof(PatientId))]
    public Patient Patient { get; set; } = null!;

    [ForeignKey(nameof(ScheduleId))]
    public Schedule Schedule { get; set; } = null!;

    [ForeignKey(nameof(DoctorId))]
    public Doctor Doctor { get; set; } = null!;

    [ForeignKey(nameof(FamilyMemberId))]
    public FamilyMember? FamilyMember { get; set; }

    [ForeignKey(nameof(OriginalAppointmentId))]
    public Appointment? OriginalAppointment { get; set; }

    public ICollection<Appointment> FollowUpAppointments { get; set; } = new List<Appointment>();

    public MedicalRecord? MedicalRecord { get; set; }

    public DoctorReview? Review { get; set; }

    public Invoice? Invoice { get; set; }

    public ICollection<AppointmentAuditLog> AuditLogs { get; set; } = new List<AppointmentAuditLog>();
}