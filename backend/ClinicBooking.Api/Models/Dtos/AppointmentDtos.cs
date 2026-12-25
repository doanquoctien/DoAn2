using System.ComponentModel.DataAnnotations;

namespace ClinicBooking.Api.Models.Dtos;

public class CreateAppointmentRequest
{
    [Required(ErrorMessage = "Vui lòng chọn khung giờ khám.")]
    public int ScheduleId { get; set; }

    [MaxLength(500)]
    public string? Symptom { get; set; }

    public int? FamilyMemberId { get; set; }

    /// <summary>
    /// null / Counter | VNPay | VietQR
    /// </summary>
    [MaxLength(30)]
    public string? PaymentMethod { get; set; }

    public bool SimulatePaymentSuccess { get; set; } = true;

    public bool SimulateOnlinePendingTimeout { get; set; } = false;
}

public class CancelAppointmentRequest
{
    [MaxLength(300)]
    public string? CancelReason { get; set; }
}

public class RescheduleAppointmentRequest
{
    [Required(ErrorMessage = "Vui lòng chọn khung giờ mới.")]
    public int NewScheduleId { get; set; }

    [MaxLength(300)]
    public string? Reason { get; set; }
}

public class CheckInQrRequest
{
    [Required(ErrorMessage = "Mã QR hoặc mã lịch hẹn không được để trống.")]
    public string Code { get; set; } = string.Empty;
}

public class WalkInCheckInRequest
{
    [Required(ErrorMessage = "Họ tên bệnh nhân không được để trống.")]
    [MaxLength(150)]
    public string FullName { get; set; } = string.Empty;

    [EmailAddress(ErrorMessage = "Email không đúng định dạng.")]
    [MaxLength(150)]
    public string? Email { get; set; }

    [Required(ErrorMessage = "Số điện thoại không được để trống.")]
    [Phone(ErrorMessage = "Số điện thoại không hợp lệ.")]
    [MaxLength(20)]
    public string PhoneNumber { get; set; } = string.Empty;

    [Required(ErrorMessage = "Vui lòng chọn ca khám trống hôm nay.")]
    public int ScheduleId { get; set; }

    [MaxLength(500)]
    public string? Symptom { get; set; }
}

public class ProposeChangeRequest
{
    [Required(ErrorMessage = "Vui lòng nhập lý do đề xuất dời/hủy.")]
    [MaxLength(300)]
    public string Reason { get; set; } = string.Empty;
}

public class ReassignAppointmentRequest
{
    [Required]
    public int NewScheduleId { get; set; }
}

public class AppointmentDto
{
    public int AppointmentId { get; set; }
    public string AppointmentCode { get; set; } = string.Empty;
    public int PatientId { get; set; }
    public string PatientName { get; set; } = string.Empty;
    public string PatientEmail { get; set; } = string.Empty;
    public string? PatientPhone { get; set; }
    public int? FamilyMemberId { get; set; }
    public string? FamilyMemberName { get; set; }
    public string? FamilyMemberRelationship { get; set; }
    public int? OriginalAppointmentId { get; set; }
    public int ScheduleId { get; set; }
    public int DoctorId { get; set; }
    public string DoctorName { get; set; } = string.Empty;
    public string? DoctorTitle { get; set; }
    public string SpecialtyName { get; set; } = string.Empty;
    public string? ClinicRoom { get; set; }
    public DateOnly WorkDate { get; set; }
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
    public decimal Fee { get; set; }
    public string Status { get; set; } = string.Empty;
    public string QRCode { get; set; } = string.Empty;
    public string? Symptom { get; set; }
    public string? CancelReason { get; set; }
    public DateTime? CancelledAt { get; set; }
    public DateTime? CheckedInAt { get; set; }
    public int? QueueNumber { get; set; }
    public DateTime CreatedAt { get; set; }
    public bool HasMedicalRecord { get; set; }
    public bool HasReview { get; set; }
    public int? ReviewRating { get; set; }
    public int? InvoiceId { get; set; }
    public string? InvoiceStatus { get; set; }
    public string? PaymentMethod { get; set; }
    public bool HasRescheduleProposal { get; set; }
    public string? ProposalReason { get; set; }
    public string? SmsNotification { get; set; }
}

public class AppointmentAuditLogDto
{
    public int AuditLogId { get; set; }
    public int AppointmentId { get; set; }
    public string Action { get; set; } = string.Empty;
    public string? OldStatus { get; set; }
    public string NewStatus { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string? PerformedByName { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class QueueItemDto
{
    public int AppointmentId { get; set; }
    public string AppointmentCode { get; set; } = string.Empty;
    public int QueueNumber { get; set; }
    public string PatientDisplayName { get; set; } = string.Empty;
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
    public DateTime? CheckedInAt { get; set; }
    public bool IsCurrentUser { get; set; }
}

public class ClinicQueueDto
{
    public int DoctorId { get; set; }
    public string DoctorName { get; set; } = string.Empty;
    public string SpecialtyName { get; set; } = string.Empty;
    public string? ClinicRoom { get; set; }
    public DateOnly WorkDate { get; set; }
    public QueueItemDto? CurrentServing { get; set; }
    public List<QueueItemDto> WaitingList { get; set; } = new();
    public int CompletedCount { get; set; }
    public int WaitingCount { get; set; }
    public int? MyQueueNumber { get; set; }
    public int? PatientsAhead { get; set; }
    public int? EstimatedWaitMinutes { get; set; }
}

public class PatientReminderDto
{
    public string Type { get; set; } = "Appointment";
    public int AppointmentId { get; set; }
    public string AppointmentCode { get; set; } = string.Empty;
    public string DoctorName { get; set; } = string.Empty;
    public string SpecialtyName { get; set; } = string.Empty;
    public string? ClinicRoom { get; set; }
    public DateOnly Date { get; set; }
    public TimeOnly? StartTime { get; set; }
    public string Message { get; set; } = string.Empty;
}