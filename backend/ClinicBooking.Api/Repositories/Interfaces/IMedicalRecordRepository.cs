using ClinicBooking.Api.Models.Entities;

namespace ClinicBooking.Api.Repositories.Interfaces;

public interface IMedicalRecordRepository
{
    Task<MedicalRecord?> lay_theo_lich_hen_async(int ma_lich_hen);
    Task<IReadOnlyList<MedicalRecord>> lay_theo_benh_nhan_async(int ma_benh_nhan);
    Task<IReadOnlyList<MedicalRecord>> lay_theo_bac_si_async(int ma_bac_si);
    Task them_async(MedicalRecord benh_an);
    Task luu_thay_doi_async();
}
