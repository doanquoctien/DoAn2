using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using ClinicBooking.Api.Models.Enums;

namespace ClinicBooking.Api.Models.Entities;

/// <summary>
/// Giao dich thanh toan thuoc ve mot HoaDon (Cash, VNPay, VietQR).
/// </summary>
[Table("ThanhToan")]
public class Payment
{
    [Key]
    public int PaymentId { get; set; }

    public int InvoiceId { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal Amount { get; set; }

    public PaymentMethod Method { get; set; } = PaymentMethod.Cash;

    [MaxLength(100)]
    public string? ExternalTransactionCode { get; set; }

    public bool IsSuccess { get; set; } = true;

    public DateTime PaidAt { get; set; } = DateTime.UtcNow;

    [ForeignKey(nameof(InvoiceId))]
    public Invoice Invoice { get; set; } = null!;
}