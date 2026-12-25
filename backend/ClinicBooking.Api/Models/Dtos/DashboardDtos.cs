namespace ClinicBooking.Api.Models.Dtos;

public class DashboardStatsDto
{
    public int TotalPatients { get; set; }
    public int TotalDoctors { get; set; }
    public int TotalSpecialties { get; set; }
    public int TotalAppointments { get; set; }
    public int TodayAppointments { get; set; }
    public int CompletedAppointments { get; set; }
    public int CancelledAppointments { get; set; }
    public int NoShowAppointments { get; set; }
    public int ExpiredAppointments { get; set; }
    public decimal TotalRevenue { get; set; }
    public decimal MonthlyRevenue { get; set; }
    public decimal RefundedRevenue { get; set; }
    public double AverageClinicRating { get; set; }
    public int TotalReviews { get; set; }
    public IReadOnlyList<SpecialtyRevenueDto> RevenueBySpecialty { get; set; } = Array.Empty<SpecialtyRevenueDto>();
    public IReadOnlyList<DoctorPerformanceDto> DoctorPerformance { get; set; } = Array.Empty<DoctorPerformanceDto>();
    public IReadOnlyList<DailyAppointmentCountDto> RecentDailyCounts { get; set; } = Array.Empty<DailyAppointmentCountDto>();
}

public class DoctorPerformanceDto
{
    public int DoctorId { get; set; }
    public string DoctorName { get; set; } = string.Empty;
    public string SpecialtyName { get; set; } = string.Empty;
    public int TotalAppointments { get; set; }
    public int CompletedAppointments { get; set; }
    public int CancelledAppointments { get; set; }
    public int NoShowAppointments { get; set; }
    public decimal Revenue { get; set; }
    public double AverageRating { get; set; }
    public int ReviewCount { get; set; }
}

public class SpecialtyRevenueDto
{
    public string SpecialtyName { get; set; } = string.Empty;
    public int AppointmentCount { get; set; }
    public decimal Revenue { get; set; }
}

public class DailyAppointmentCountDto
{
    public DateOnly Date { get; set; }
    public int Count { get; set; }
}

public class AppointmentChartDto
{
    public string PeriodType { get; set; } = "7days";
    public int? Month { get; set; }
    public int Year { get; set; }
    public int TotalInPeriod { get; set; }
    public IReadOnlyList<ChartItemDto> Items { get; set; } = Array.Empty<ChartItemDto>();
}

public class ChartItemDto
{
    public string Label { get; set; } = string.Empty;
    public string FullDate { get; set; } = string.Empty;
    public int Count { get; set; }
}
