using ClinicBooking.Api.Data;
using ClinicBooking.Api.Helpers;
using ClinicBooking.Api.Models.Dtos;
using ClinicBooking.Api.Models.Entities;
using ClinicBooking.Api.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace ClinicBooking.Api.Services;

public class SystemConfigService : ISystemConfigService
{
    private static readonly IReadOnlyList<(string Ma, string GiaTri, string MoTa)> THAM_SO_MAC_DINH =
    [
        ("BR01_THOI_LUONG_CA", "30", "Thời lượng mỗi ca khám (phút)"),
        ("BR02_HAN_HUY_LICH_BN", "2", "Số giờ tối thiểu trước giờ khám bệnh nhân được tự hủy"),
        ("BR03_HAN_DOI_LICH_BN", "4", "Số giờ tối thiểu trước giờ khám bệnh nhân được tự dời lịch"),
        ("BR04_HAN_DE_XUAT_BS", "12", "Số giờ tối thiểu trước giờ khám bác sĩ gửi đề xuất dời/hủy"),
        ("BR05_HAN_XAC_NHAN_TAI_KHAM", "48", "Thời hạn bệnh nhân xác nhận lịch tái khám Pending (giờ)"),
        ("BR06_HAN_THANH_TOAN_ONLINE", "15", "Thời hạn hoàn tất thanh toán online sau khi đặt lịch (phút)"),
        ("BR07_HAN_CHECKIN_NOSHOW", "30", "Số phút quá giờ bắt đầu ca chưa check-in thì đánh dấu NoShow"),
        ("BR08_HAN_HOAN_TAC_CHECKIN", "5", "Thời hạn Lễ tân được hoàn tác tiếp đón (phút)"),
        ("BR09_MOC_NHAC_LICH", "24,2", "Các mốc gửi email nhắc lịch trước giờ khám (giờ)"),
        ("BR10_CHU_KY", "5", "Chu kỳ chạy Bộ định thời Hệ thống UC-16 (phút)")
    ];

    private readonly ClinicDbContext _ngu_canh;

    public SystemConfigService(ClinicDbContext ngu_canh)
    {
        _ngu_canh = ngu_canh;
    }

    public async Task<IReadOnlyList<SystemConfigDto>> lay_tat_ca_async()
    {
        await dam_bao_du_tham_so_async();

        var danh_sach = await _ngu_canh.SystemConfigs
            .AsNoTracking()
            .OrderBy(c => c.ConfigKey)
            .ToListAsync();

        return danh_sach.Select(c => new SystemConfigDto
        {
            ConfigKey = c.ConfigKey,
            ConfigValue = c.ConfigValue,
            Description = c.Description,
            UpdatedAt = DateTime.SpecifyKind(c.UpdatedAt, DateTimeKind.Utc)
        }).ToList();
    }

    public async Task<string> lay_gia_tri_async(string ma_tham_so, string gia_tri_mac_dinh)
    {
        var tham_so = await _ngu_canh.SystemConfigs
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.ConfigKey == ma_tham_so);

        return tham_so?.ConfigValue ?? gia_tri_mac_dinh;
    }

    public async Task<int> lay_gia_tri_so_nguyen_async(string ma_tham_so, int gia_tri_mac_dinh)
    {
        string chuoi = await lay_gia_tri_async(ma_tham_so, gia_tri_mac_dinh.ToString());
        return int.TryParse(chuoi, out int ket_qua) && ket_qua > 0 ? ket_qua : gia_tri_mac_dinh;
    }

    public async Task<SystemConfigDto> cap_nhat_async(string ma_tham_so, UpdateSystemConfigRequest yeu_cau)
    {
        await dam_bao_du_tham_so_async();

        var tham_so = await _ngu_canh.SystemConfigs.FirstOrDefaultAsync(c => c.ConfigKey == ma_tham_so)
            ?? throw new KhongTimThayException("Không tìm thấy tham số cấu hình.");

        tham_so.ConfigValue = yeu_cau.ConfigValue.Trim();
        if (!string.IsNullOrWhiteSpace(yeu_cau.Description))
        {
            tham_so.Description = yeu_cau.Description.Trim();
        }
        tham_so.UpdatedAt = DateTime.UtcNow;

        await _ngu_canh.SaveChangesAsync();

        return new SystemConfigDto
        {
            ConfigKey = tham_so.ConfigKey,
            ConfigValue = tham_so.ConfigValue,
            Description = tham_so.Description,
            UpdatedAt = DateTime.SpecifyKind(tham_so.UpdatedAt, DateTimeKind.Utc)
        };
    }

    private async Task dam_bao_du_tham_so_async()
    {
        var khoa_da_co = await _ngu_canh.SystemConfigs.Select(c => c.ConfigKey).ToListAsync();
        var thieu = THAM_SO_MAC_DINH
            .Where(t => !khoa_da_co.Contains(t.Ma))
            .Select(t => new SystemConfig
            {
                ConfigKey = t.Ma,
                ConfigValue = t.GiaTri,
                Description = t.MoTa,
                UpdatedAt = DateTime.UtcNow
            })
            .ToList();

        if (thieu.Count > 0)
        {
            await _ngu_canh.SystemConfigs.AddRangeAsync(thieu);
            await _ngu_canh.SaveChangesAsync();
        }
    }
}