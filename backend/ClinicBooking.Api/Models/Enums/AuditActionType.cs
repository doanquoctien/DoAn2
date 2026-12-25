namespace ClinicBooking.Api.Models.Enums;

/// <summary>
/// Loai hanh dong ghi nhan trong nhat ky lich hen (LichSuLichHen).
/// </summary>
public enum AuditActionType
{
    DatLich,
    XacNhanLich,
    DeXuatDoiHuy,
    HuyLich,
    DoiLich,
    CheckInQR,
    CheckInWalkIn,
    HoanTacCheckIn,
    HenTaiKham,
    HoanThanhKham,
    AdminDieuPhoi,
    TuDongNoShow,
    TuDongHuyQuaHan,
    TuDongDongQuaHan
}