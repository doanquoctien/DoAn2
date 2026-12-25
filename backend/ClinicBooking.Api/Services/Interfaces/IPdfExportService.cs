using ClinicBooking.Api.Models.Entities;

namespace ClinicBooking.Api.Services.Interfaces;

public interface IPdfExportService
{
    byte[] sinh_pdf_benh_an(MedicalRecord benh_an);
    byte[] sinh_pdf_hoa_don(Invoice hoa_don);
}