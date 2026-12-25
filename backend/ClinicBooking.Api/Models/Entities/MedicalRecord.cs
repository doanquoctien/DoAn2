using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ClinicBooking.Api.Models.Entities;

/// <summary>
/// Thuc the benh an va ket qua kham.
/// </summary>
[Table("MedicalRecords")]
public class MedicalRecord
{
    [Key]
    public int MedicalRecordId { get; set; }

    public int AppointmentId { get; set; }

    [Required]
    [MaxLength(1000)]
    public string Diagnosis { get; set; } = string.Empty;

    [MaxLength(2000)]
    public string? Prescription { get; set; }

    [MaxLength(1000)]
    public string? Notes { get; set; }

    public DateOnly? FollowUpDate { get; set; }

    public bool FollowUpReminded { get; set; } = false;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    [ForeignKey(nameof(AppointmentId))]
    public Appointment Appointment { get; set; } = null!;
}
