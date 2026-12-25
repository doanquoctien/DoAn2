using System.ComponentModel.DataAnnotations;

namespace ClinicBooking.Api.Models.Dtos;

public class CreateMedicalRecordRequest
{
    [Required]
    public int AppointmentId { get; set; }

    [Required(ErrorMessage = "Chẩn đoán không được để trống.")]
    [MaxLength(1000)]
    public string Diagnosis { get; set; } = string.Empty;

    [MaxLength(2000)]
    public string? Prescription { get; set; }

    [MaxLength(1000)]
    public string? Notes { get; set; }

    public DateOnly? FollowUpDate { get; set; }

    public int? FollowUpScheduleId { get; set; }
}

public class MedicalRecordDto
{
    public int MedicalRecordId { get; set; }
    public int AppointmentId { get; set; }
    public string AppointmentCode { get; set; } = string.Empty;
    public string PatientName { get; set; } = string.Empty;
    public int? FamilyMemberId { get; set; }
    public string? FamilyMemberName { get; set; }
    public string? FamilyMemberRelationship { get; set; }
    public string DoctorName { get; set; } = string.Empty;
    public string SpecialtyName { get; set; } = string.Empty;
    public DateOnly WorkDate { get; set; }
    public string Diagnosis { get; set; } = string.Empty;
    public string? Prescription { get; set; }
    public string? Notes { get; set; }
    public DateOnly? FollowUpDate { get; set; }
    public DateTime CreatedAt { get; set; }
}
