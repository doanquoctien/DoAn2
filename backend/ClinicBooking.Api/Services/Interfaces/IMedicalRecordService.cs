using ClinicBooking.Api.Models.Dtos;

namespace ClinicBooking.Api.Services.Interfaces;

public interface IMedicalRecordService
{
    Task<MedicalRecordDto> tao_benh_an_async(int ma_nguoi_dung, CreateMedicalRecordRequest yeu_cau);
    Task<MedicalRecordDto> lay_theo_lich_hen_async(int ma_lich_hen, int ma_nguoi_dung, string vai_tro);
    Task<IReadOnlyList<MedicalRecordDto>> lay_cua_benh_nhan_async(int ma_benh_nhan);
    Task<IReadOnlyList<MedicalRecordDto>> lay_cua_bac_si_async(int ma_nguoi_dung);
    Task<(byte[] NoiDung, string TenTep)> xuat_benh_an_pdf_async(int ma_lich_hen, int ma_nguoi_dung, string vai_tro);
}