namespace ClinicBooking.Api.Models.Enums;

/// <summary>
/// Trang thai cua lich hen kham benh.
/// </summary>
public enum AppointmentStatus
{
    Pending,
    Confirmed,
    CheckedIn,
    Completed,
    Cancelled,
    NoShow,
    Expired
}