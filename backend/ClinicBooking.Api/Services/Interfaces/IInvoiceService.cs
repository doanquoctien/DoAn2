using ClinicBooking.Api.Models.Dtos;

namespace ClinicBooking.Api.Services.Interfaces;

public interface IInvoiceService
{
    Task<IReadOnlyList<InvoiceDto>> lay_danh_sach_async(string? trang_thai, DateOnly? tu_ngay, DateOnly? den_ngay);
    Task<InvoiceDto> lay_theo_lich_hen_async(int ma_lich_hen, int ma_nguoi_dung, string vai_tro);
    Task<InvoiceDto> thu_phi_tai_quay_async(int ma_lich_hen, CollectPaymentRequest yeu_cau, int ma_le_tan);
    Task<InvoiceDto> thanh_toan_online_async(int ma_lich_hen, PayOnlineRequest yeu_cau, int ma_benh_nhan);
    Task<(byte[] NoiDung, string TenTep)> xuat_hoa_don_pdf_async(int ma_lich_hen, int ma_nguoi_dung, string vai_tro);
}