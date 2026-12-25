using ClinicBooking.Api.Hubs;
using ClinicBooking.Api.Services.Interfaces;
using Microsoft.AspNetCore.SignalR;

namespace ClinicBooking.Api.Services;

public class ClinicRealtimeNotifier : IClinicRealtimeNotifier
{
    private readonly IHubContext<ClinicHub> _hub_context;
    private readonly ILogger<ClinicRealtimeNotifier> _nhat_ky;

    public ClinicRealtimeNotifier(
        IHubContext<ClinicHub> hub_context,
        ILogger<ClinicRealtimeNotifier> nhat_ky)
    {
        _hub_context = hub_context;
        _nhat_ky = nhat_ky;
    }

    public async Task thong_bao_khung_gio_thay_doi_async(int ma_bac_si, DateOnly ngay_lam, string ly_do)
    {
        try
        {
            var du_lieu = new
            {
                doctorId = ma_bac_si,
                workDate = ngay_lam.ToString("yyyy-MM-dd"),
                reason = ly_do,
                timestamp = DateTime.UtcNow
            };
            await _hub_context.Clients.All.SendAsync("KhungGioCapNhat", du_lieu);
        }
        catch (Exception ex)
        {
            _nhat_ky.LogWarning(ex, "Không thể phát sự kiện SignalR KhungGioCapNhat.");
        }
    }

    public async Task thong_bao_lich_hen_moi_async(
        int ma_bac_si,
        int ma_nguoi_dung_bac_si,
        int ma_benh_nhan,
        string ma_so_lich_hen,
        string ten_benh_nhan,
        DateOnly ngay_kham,
        TimeOnly gio_bat_dau)
    {
        try
        {
            var du_lieu = new
            {
                doctorId = ma_bac_si,
                appointmentCode = ma_so_lich_hen,
                patientName = ten_benh_nhan,
                workDate = ngay_kham.ToString("yyyy-MM-dd"),
                startTime = gio_bat_dau.ToString("HH:mm"),
                message = $"Lịch hẹn mới #{ma_so_lich_hen}: {ten_benh_nhan} ({ngay_kham:dd/MM/yyyy} lúc {gio_bat_dau:HH:mm}).",
                timestamp = DateTime.UtcNow
            };

            await _hub_context.Clients.Group($"user-{ma_nguoi_dung_bac_si}").SendAsync("LichHenMoi", du_lieu);
            await _hub_context.Clients.Group("admin").SendAsync("LichHenMoi", du_lieu);
            await _hub_context.Clients.Group($"user-{ma_benh_nhan}").SendAsync("LichHenCapNhat", du_lieu);
            await thong_bao_khung_gio_thay_doi_async(ma_bac_si, ngay_kham, "DatLichMoi");
        }
        catch (Exception ex)
        {
            _nhat_ky.LogWarning(ex, "Không thể phát sự kiện SignalR LichHenMoi.");
        }
    }

    public async Task thong_bao_lich_hen_cap_nhat_async(
        int ma_bac_si,
        int ma_nguoi_dung_bac_si,
        int ma_benh_nhan,
        string ma_so_lich_hen,
        string trang_thai,
        string thong_diep,
        int? so_thu_tu = null)
    {
        try
        {
            var du_lieu = new
            {
                doctorId = ma_bac_si,
                appointmentCode = ma_so_lich_hen,
                status = trang_thai,
                queueNumber = so_thu_tu,
                message = thong_diep,
                timestamp = DateTime.UtcNow
            };

            await _hub_context.Clients.Group($"user-{ma_nguoi_dung_bac_si}").SendAsync("LichHenCapNhat", du_lieu);
            await _hub_context.Clients.Group($"user-{ma_benh_nhan}").SendAsync("LichHenCapNhat", du_lieu);
            await _hub_context.Clients.Group("admin").SendAsync("LichHenCapNhat", du_lieu);
            await _hub_context.Clients.Group($"doctor-{ma_bac_si}").SendAsync("HangDoiCapNhat", du_lieu);
            await _hub_context.Clients.Group($"user-{ma_benh_nhan}").SendAsync("HangDoiCapNhat", du_lieu);
        }
        catch (Exception ex)
        {
            _nhat_ky.LogWarning(ex, "Không thể phát sự kiện SignalR LichHenCapNhat.");
        }
    }
}
