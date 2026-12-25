using ClinicBooking.Api.Models.Dtos;

namespace ClinicBooking.Api.Services.Interfaces;

public interface IScheduleService
{
    Task<IReadOnlyList<ScheduleDto>> lay_theo_bac_si_async(int ma_bac_si, DateOnly? ngay_lam);
    Task<ScheduleDto> tao_moi_async(int ma_nguoi_dung, string vai_tro, int? ma_bac_si_chi_dinh, CreateScheduleRequest yeu_cau);
    Task<IReadOnlyList<ScheduleDto>> tao_hang_loat_async(int ma_nguoi_dung, string vai_tro, int? ma_bac_si_chi_dinh, CreateBulkSchedulesRequest yeu_cau);
    Task<IReadOnlyList<ScheduleDto>> tao_lich_dinh_ky_async(int ma_nguoi_dung, string vai_tro, int? ma_bac_si_chi_dinh, CreateRecurringScheduleRequest yeu_cau);
    Task<ScheduleDto> cap_nhat_async(int ma_khung_gio, int ma_nguoi_dung, string vai_tro, UpdateScheduleRequest yeu_cau);
    Task xoa_async(int ma_khung_gio, int ma_nguoi_dung, string vai_tro);
}
