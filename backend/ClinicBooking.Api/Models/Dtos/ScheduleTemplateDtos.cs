using System.ComponentModel.DataAnnotations;

namespace ClinicBooking.Api.Models.Dtos;

public class ScheduleTemplateDto
{
    public int TemplateId { get; set; }
    public int DoctorId { get; set; }
    public string DoctorName { get; set; } = string.Empty;
    public string SpecialtyName { get; set; } = string.Empty;
    public string RequestType { get; set; } = "LichRanh";
    public int DayOfWeekNumber { get; set; }
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
    public int SlotDurationMinutes { get; set; }
    public bool IsActive { get; set; }
    public string? Notes { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class CreateScheduleTemplateRequest
{
    /// <summary>
    /// XinNghi (Bac si chi duoc dang ky xin nghi; Admin xep lich lam viec)
    /// </summary>
    public string RequestType { get; set; } = "XinNghi";

    /// <summary>
    /// 2 (Thu 2) .. 8 (Chu nhat)
    /// </summary>
    [Range(2, 8, ErrorMessage = "Thứ trong tuần phải từ 2 (Thứ 2) đến 8 (Chủ nhật).")]
    public int DayOfWeekNumber { get; set; }

    [Required]
    public TimeOnly StartTime { get; set; }

    [Required]
    public TimeOnly EndTime { get; set; }

    [MaxLength(500)]
    public string? Notes { get; set; }
}

public class ApproveScheduleTemplateRequest
{
    [Required]
    public DateOnly FromDate { get; set; }

    [Required]
    public DateOnly ToDate { get; set; }
}

public class AdminCreateScheduleTemplateRequest
{
    [Required]
    public int DoctorId { get; set; }

    [Range(2, 8)]
    public int DayOfWeekNumber { get; set; }

    [Required]
    public TimeOnly StartTime { get; set; }

    [Required]
    public TimeOnly EndTime { get; set; }

    [Required]
    public DateOnly FromDate { get; set; }

    [Required]
    public DateOnly ToDate { get; set; }

    [MaxLength(500)]
    public string? Notes { get; set; }
}