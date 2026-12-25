using ClinicBooking.Api.Models.Dtos;

namespace ClinicBooking.Api.Services.Interfaces;

public interface ISystemConfigService
{
    Task<IReadOnlyList<SystemConfigDto>> lay_tat_ca_async();
    Task<string> lay_gia_tri_async(string ma_tham_so, string gia_tri_mac_dinh);
    Task<int> lay_gia_tri_so_nguyen_async(string ma_tham_so, int gia_tri_mac_dinh);
    Task<SystemConfigDto> cap_nhat_async(string ma_tham_so, UpdateSystemConfigRequest yeu_cau);
}