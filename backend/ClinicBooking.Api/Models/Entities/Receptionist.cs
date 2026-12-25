using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ClinicBooking.Api.Models.Entities;

/// <summary>
/// Thuc the ho so chuyen biet Le tan (ke thua NhanVien).
/// </summary>
[Table("LeTan")]
public class Receptionist
{
    [Key]
    public int ReceptionistId { get; set; }

    [MaxLength(100)]
    public string? ReceptionDesk { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    [ForeignKey(nameof(ReceptionistId))]
    public Staff Staff { get; set; } = null!;
}