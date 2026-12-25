using System.ComponentModel.DataAnnotations;

namespace ClinicBooking.Api.Models.Dtos;

public class InvoiceDto
{
    public int InvoiceId { get; set; }
    public int AppointmentId { get; set; }
    public string AppointmentCode { get; set; } = string.Empty;
    public string AppointmentStatus { get; set; } = string.Empty;
    public string PatientName { get; set; } = string.Empty;
    public string? PatientPhone { get; set; }
    public string DoctorName { get; set; } = string.Empty;
    public string SpecialtyName { get; set; } = string.Empty;
    public DateOnly WorkDate { get; set; }
    public TimeOnly StartTime { get; set; }
    public decimal TotalAmount { get; set; }
    public string Status { get; set; } = string.Empty;
    public bool RequiresOnlinePayment { get; set; }
    public DateTime? OnlinePaymentDeadline { get; set; }
    public DateTime CreatedAt { get; set; }
    public List<PaymentDto> Payments { get; set; } = new();
}

public class PaymentDto
{
    public int PaymentId { get; set; }
    public int InvoiceId { get; set; }
    public decimal Amount { get; set; }
    public string Method { get; set; } = string.Empty;
    public string? ExternalTransactionCode { get; set; }
    public bool IsSuccess { get; set; }
    public DateTime PaidAt { get; set; }
}

public class CollectPaymentRequest
{
    /// <summary>
    /// Cash | VNPay | VietQR
    /// </summary>
    [Required]
    public string PaymentMethod { get; set; } = "Cash";

    public bool SimulateSuccess { get; set; } = true;
}

public class PayOnlineRequest
{
    /// <summary>
    /// VNPay | VietQR
    /// </summary>
    [Required]
    public string PaymentMethod { get; set; } = "VNPay";

    public bool SimulateSuccess { get; set; } = true;
}