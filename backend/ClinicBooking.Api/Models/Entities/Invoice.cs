using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using ClinicBooking.Api.Models.Enums;

namespace ClinicBooking.Api.Models.Entities;

/// <summary>
/// Hoa don gan 1-1 voi LichHen.
/// </summary>
[Table("HoaDon")]
public class Invoice
{
    [Key]
    public int InvoiceId { get; set; }

    public int AppointmentId { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal TotalAmount { get; set; }

    public InvoiceStatus Status { get; set; } = InvoiceStatus.Unpaid;

    public bool RequiresOnlinePayment { get; set; } = false;

    public DateTime? OnlinePaymentDeadline { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    [ForeignKey(nameof(AppointmentId))]
    public Appointment Appointment { get; set; } = null!;

    public ICollection<Payment> Payments { get; set; } = new List<Payment>();
}