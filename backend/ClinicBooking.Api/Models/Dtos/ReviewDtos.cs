using System.ComponentModel.DataAnnotations;

namespace ClinicBooking.Api.Models.Dtos;

public class CreateReviewRequest
{
    [Required]
    public int AppointmentId { get; set; }

    [Range(1, 5, ErrorMessage = "Số sao đánh giá phải từ 1 đến 5.")]
    public int Rating { get; set; }

    [MaxLength(1000)]
    public string? Comment { get; set; }
}

public class DoctorReviewDto
{
    public int ReviewId { get; set; }
    public int AppointmentId { get; set; }
    public int DoctorId { get; set; }
    public string PatientName { get; set; } = string.Empty;
    public int Rating { get; set; }
    public string? Comment { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class DoctorReviewSummaryDto
{
    public int DoctorId { get; set; }
    public double AverageRating { get; set; }
    public int ReviewCount { get; set; }
    public Dictionary<int, int> StarCounts { get; set; } = new();
    public List<DoctorReviewDto> Reviews { get; set; } = new();
}
