using System.ComponentModel.DataAnnotations;

namespace ClinicBooking.Api.Models.Dtos;

public class ScheduleDto
{
    public int ScheduleId { get; set; }
    public int DoctorId { get; set; }
    public DateOnly WorkDate { get; set; }
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
    public bool IsAvailable { get; set; }
}

public class CreateScheduleRequest
{
    [Required]
    public DateOnly WorkDate { get; set; }

    [Required]
    public TimeOnly StartTime { get; set; }

    [Required]
    public TimeOnly EndTime { get; set; }
}

public class CreateBulkSchedulesRequest
{
    [Required]
    public DateOnly WorkDate { get; set; }

    [Required]
    public TimeOnly StartTime { get; set; }

    [Required]
    public TimeOnly EndTime { get; set; }

    [Range(15, 120)]
    public int SlotMinutes { get; set; } = 30;
}

public class UpdateScheduleRequest
{
    [Required]
    public DateOnly WorkDate { get; set; }

    [Required]
    public TimeOnly StartTime { get; set; }

    [Required]
    public TimeOnly EndTime { get; set; }

    public bool IsAvailable { get; set; } = true;
}

public class CreateRecurringScheduleRequest
{
    [Required]
    public DateOnly FromDate { get; set; }

    [Required]
    public DateOnly ToDate { get; set; }

    /// <summary>
    /// 0 = Chu nhat, 1 = Thu 2 ... 6 = Thu 7.
    /// </summary>
    [Required]
    public List<int> DaysOfWeek { get; set; } = new();

    public bool IncludeMorning { get; set; } = true;

    public bool IncludeAfternoon { get; set; } = true;

    [Range(15, 120)]
    public int SlotMinutes { get; set; } = 30;
}
