using System.Security.Claims;
using Microsoft.AspNetCore.SignalR;

namespace ClinicBooking.Api.Hubs;

/// <summary>
/// SignalR Hub dong bo khung gio trong, hang doi kham va thong bao lich hen theo thoi gian thuc.
/// </summary>
public class ClinicHub : Hub
{
    public override async Task OnConnectedAsync()
    {
        string? ma_nguoi_dung = Context.User?.FindFirstValue("UserId")
            ?? Context.User?.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!string.IsNullOrWhiteSpace(ma_nguoi_dung))
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, $"user-{ma_nguoi_dung}");
        }

        if (Context.User?.IsInRole("Admin") == true)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, "admin");
        }

        await base.OnConnectedAsync();
    }

    public async Task tham_gia_kenh_bac_si(int ma_bac_si)
    {
        await Groups.AddToGroupAsync(Context.ConnectionId, $"doctor-{ma_bac_si}");
    }

    public async Task roi_kenh_bac_si(int ma_bac_si)
    {
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"doctor-{ma_bac_si}");
    }
}
