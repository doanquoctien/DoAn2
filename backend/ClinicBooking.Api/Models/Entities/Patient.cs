using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ClinicBooking.Api.Models.Entities;

/// <summary>
/// Thuc the ho so chuyen biet Benh nhan (tach bang rieng BenhNhan theo chien luoc TPT 1-0..1 voi NguoiDung).
/// </summary>
[Table("BenhNhan")]
public class Patient
{
    [Key]
    public int PatientId { get; set; }

    [MaxLength(20)]
    public string? Gender { get; set; }

    public DateOnly? DateOfBirth { get; set; }

    [MaxLength(300)]
    public string? Address { get; set; }

    [MaxLength(1000)]
    public string? MedicalHistory { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    [ForeignKey(nameof(PatientId))]
    public User User { get; set; } = null!;

    public ICollection<Appointment> Appointments { get; set; } = new List<Appointment>();

    public ICollection<FamilyMember> FamilyMembers { get; set; } = new List<FamilyMember>();

    public ICollection<DoctorReview> DoctorReviews { get; set; } = new List<DoctorReview>();
}