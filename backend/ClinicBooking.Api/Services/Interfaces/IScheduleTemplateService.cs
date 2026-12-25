using ClinicBooking.Api.Models.Dtos;

namespace ClinicBooking.Api.Services.Interfaces;

public interface IScheduleTemplateService
{
    Task<ScheduleTemplateDto> dang_ky_mau_lich_async(int ma_nguoi_dung, CreateScheduleTemplateRequest yeu_cau);
    Task<IReadOnlyList<ScheduleTemplateDto>> lay_cua_bac_si_async(int ma_nguoi_dung);
    Task<IReadOnlyList<ScheduleTemplateDto>> lay_tat_ca_async(bool? chi_cho_duyet = null);
    Task<(ScheduleTemplateDto MauLich, IReadOnlyList<ScheduleDto> CaMoi)> duyet_va_sinh_ca_async(
        int ma_mau_lich,
        ApproveScheduleTemplateRequest yeu_cau);
    Task<(ScheduleTemplateDto MauLich, IReadOnlyList<ScheduleDto> CaMoi)> tao_va_sinh_ca_truc_tiep_async(
        AdminCreateScheduleTemplateRequest yeu_cau);
}