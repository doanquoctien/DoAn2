using ClinicBooking.Api.Data;
using ClinicBooking.Api.Helpers;
using ClinicBooking.Api.Models.Dtos;
using ClinicBooking.Api.Models.Entities;
using ClinicBooking.Api.Models.Enums;
using ClinicBooking.Api.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace ClinicBooking.Api.Services;

public class InvoiceService : IInvoiceService
{
    private readonly ClinicDbContext _ngu_canh;
    private readonly ICongThanhToanService _cong_thanh_toan;
    private readonly IPdfExportService _dich_vu_pdf;

    public InvoiceService(
        ClinicDbContext ngu_canh,
        ICongThanhToanService cong_thanh_toan,
        IPdfExportService dich_vu_pdf)
    {
        _ngu_canh = ngu_canh;
        _cong_thanh_toan = cong_thanh_toan;
        _dich_vu_pdf = dich_vu_pdf;
    }

    public async Task<IReadOnlyList<InvoiceDto>> lay_danh_sach_async(string? trang_thai, DateOnly? tu_ngay, DateOnly? den_ngay)
    {
        var truy_van = _ngu_canh.Invoices
            .AsNoTracking()
            .Include(i => i.Appointment).ThenInclude(a => a.Patient).ThenInclude(p => p.User)
            .Include(i => i.Appointment).ThenInclude(a => a.Doctor).ThenInclude(d => d.User)
            .Include(i => i.Appointment).ThenInclude(a => a.Doctor).ThenInclude(d => d.Specialty)
            .Include(i => i.Appointment).ThenInclude(a => a.Schedule)
            .Include(i => i.Payments)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(trang_thai) && Enum.TryParse<InvoiceStatus>(trang_thai, true, out var tt_enum))
        {
            truy_van = truy_van.Where(i => i.Status == tt_enum);
        }

        if (tu_ngay.HasValue)
        {
            truy_van = truy_van.Where(i => i.Appointment.Schedule.WorkDate >= tu_ngay.Value);
        }

        if (den_ngay.HasValue)
        {
            truy_van = truy_van.Where(i => i.Appointment.Schedule.WorkDate <= den_ngay.Value);
        }

        var danh_sach = await truy_van
            .OrderByDescending(i => i.CreatedAt)
            .ToListAsync();

        return danh_sach.Select(chuyen_sang_dto).ToList();
    }

    public async Task<InvoiceDto> lay_theo_lich_hen_async(int ma_lich_hen, int ma_nguoi_dung, string vai_tro)
    {
        var hoa_don = await tai_hoa_don_day_du_async(ma_lich_hen)
            ?? throw new KhongTimThayException("KHONG_TIM_THAY_HOA_DON");

        kiem_tra_quyen_hoa_don(hoa_don, ma_nguoi_dung, vai_tro);
        return chuyen_sang_dto(hoa_don);
    }

    public async Task<InvoiceDto> thu_phi_tai_quay_async(int ma_lich_hen, CollectPaymentRequest yeu_cau, int ma_le_tan)
    {
        var hoa_don = await tai_hoa_don_day_du_async(ma_lich_hen)
            ?? throw new KhongTimThayException("Không tìm thấy hóa đơn cho lịch hẹn này.");

        if (hoa_don.Status != InvoiceStatus.Unpaid)
        {
            throw new NghiepVuException("Hóa đơn đã được thanh toán hoặc đã hủy.", StatusCodes.Status409Conflict);
        }

        if (!Enum.TryParse<PaymentMethod>(yeu_cau.PaymentMethod, true, out var phuong_thuc))
        {
            throw new NghiepVuException("Phương thức thanh toán không hợp lệ (Cash, VNPay, VietQR).");
        }

        if (phuong_thuc == PaymentMethod.Cash)
        {
            var giao_dich = new Payment
            {
                InvoiceId = hoa_don.InvoiceId,
                Amount = hoa_don.TotalAmount,
                Method = PaymentMethod.Cash,
                ExternalTransactionCode = null,
                IsSuccess = true,
                PaidAt = DateTime.UtcNow
            };
            hoa_don.Status = InvoiceStatus.Paid;
            hoa_don.UpdatedAt = DateTime.UtcNow;
            await _ngu_canh.Payments.AddAsync(giao_dich);
            await _ngu_canh.SaveChangesAsync();
            hoa_don.Payments.Add(giao_dich);
            return chuyen_sang_dto(hoa_don);
        }

        var ket_qua_cong = await _cong_thanh_toan.khoi_tao_thanh_toan_async(
            hoa_don.InvoiceId,
            hoa_don.TotalAmount,
            phuong_thuc,
            yeu_cau.SimulateSuccess);

        var gd_online = new Payment
        {
            InvoiceId = hoa_don.InvoiceId,
            Amount = hoa_don.TotalAmount,
            Method = phuong_thuc,
            ExternalTransactionCode = ket_qua_cong.MaGiaoDich,
            IsSuccess = ket_qua_cong.ThanhCong,
            PaidAt = DateTime.UtcNow
        };
        await _ngu_canh.Payments.AddAsync(gd_online);

        if (!ket_qua_cong.ThanhCong)
        {
            await _ngu_canh.SaveChangesAsync();
            throw new NghiepVuException("Thanh toán qua cổng thất bại.");
        }

        hoa_don.Status = InvoiceStatus.Paid;
        hoa_don.UpdatedAt = DateTime.UtcNow;
        await _ngu_canh.SaveChangesAsync();
        hoa_don.Payments.Add(gd_online);
        return chuyen_sang_dto(hoa_don);
    }

    public async Task<InvoiceDto> thanh_toan_online_async(int ma_lich_hen, PayOnlineRequest yeu_cau, int ma_benh_nhan)
    {
        var hoa_don = await tai_hoa_don_day_du_async(ma_lich_hen)
            ?? throw new KhongTimThayException("Không tìm thấy hóa đơn.");

        if (hoa_don.Appointment.PatientId != ma_benh_nhan)
        {
            throw new KhongCoQuyenException("Bạn không có quyền thanh toán hóa đơn này.");
        }

        if (hoa_don.Status != InvoiceStatus.Unpaid)
        {
            throw new NghiepVuException("Hóa đơn không ở trạng thái chờ thanh toán.", StatusCodes.Status409Conflict);
        }

        if (!Enum.TryParse<PaymentMethod>(yeu_cau.PaymentMethod, true, out var phuong_thuc)
            || phuong_thuc == PaymentMethod.Cash)
        {
            throw new NghiepVuException("Thanh toán trực tuyến chỉ hỗ trợ VNPay hoặc VietQR.");
        }

        var ket_qua_cong = await _cong_thanh_toan.khoi_tao_thanh_toan_async(
            hoa_don.InvoiceId,
            hoa_don.TotalAmount,
            phuong_thuc,
            yeu_cau.SimulateSuccess);

        var giao_dich = new Payment
        {
            InvoiceId = hoa_don.InvoiceId,
            Amount = hoa_don.TotalAmount,
            Method = phuong_thuc,
            ExternalTransactionCode = ket_qua_cong.MaGiaoDich,
            IsSuccess = ket_qua_cong.ThanhCong,
            PaidAt = DateTime.UtcNow
        };
        await _ngu_canh.Payments.AddAsync(giao_dich);

        if (!ket_qua_cong.ThanhCong)
        {
            await _ngu_canh.SaveChangesAsync();
            throw new NghiepVuException("Giao dịch thanh toán trực tuyến thất bại.");
        }

        hoa_don.Status = InvoiceStatus.Paid;
        hoa_don.UpdatedAt = DateTime.UtcNow;
        await _ngu_canh.SaveChangesAsync();
        hoa_don.Payments.Add(giao_dich);
        return chuyen_sang_dto(hoa_don);
    }

    public async Task<(byte[] NoiDung, string TenTep)> xuat_hoa_don_pdf_async(int ma_lich_hen, int ma_nguoi_dung, string vai_tro)
    {
        var hoa_don = await tai_hoa_don_day_du_async(ma_lich_hen)
            ?? throw new KhongTimThayException("Không tìm thấy hóa đơn.");

        kiem_tra_quyen_hoa_don(hoa_don, ma_nguoi_dung, vai_tro);
        byte[] pdf = _dich_vu_pdf.sinh_pdf_hoa_don(hoa_don);
        return (pdf, $"HoaDon_{hoa_don.Appointment.AppointmentCode}.pdf");
    }

    private async Task<Invoice?> tai_hoa_don_day_du_async(int ma_lich_hen)
    {
        return await _ngu_canh.Invoices
            .Include(i => i.Appointment).ThenInclude(a => a.Patient).ThenInclude(p => p.User)
            .Include(i => i.Appointment).ThenInclude(a => a.Doctor).ThenInclude(d => d.User)
            .Include(i => i.Appointment).ThenInclude(a => a.Doctor).ThenInclude(d => d.Specialty)
            .Include(i => i.Appointment).ThenInclude(a => a.Schedule)
            .Include(i => i.Payments)
            .FirstOrDefaultAsync(i => i.AppointmentId == ma_lich_hen);
    }

    private static void kiem_tra_quyen_hoa_don(Invoice hoa_don, int ma_nguoi_dung, string vai_tro)
    {
        if (vai_tro == UserRole.Admin.ToString() || vai_tro == UserRole.Receptionist.ToString())
        {
            return;
        }
        if (vai_tro == UserRole.Patient.ToString() && hoa_don.Appointment.PatientId == ma_nguoi_dung)
        {
            return;
        }
        throw new KhongCoQuyenException("Bạn không có quyền truy cập hóa đơn này.");
    }

    private static InvoiceDto chuyen_sang_dto(Invoice i)
    {
        return new InvoiceDto
        {
            InvoiceId = i.InvoiceId,
            AppointmentId = i.AppointmentId,
            AppointmentCode = i.Appointment.AppointmentCode,
            AppointmentStatus = i.Appointment.Status.ToString(),
            PatientName = i.Appointment.Patient.User.FullName,
            PatientPhone = i.Appointment.Patient.User.PhoneNumber,
            DoctorName = i.Appointment.Doctor.User.FullName,
            SpecialtyName = i.Appointment.Doctor.Specialty.SpecialtyName,
            WorkDate = i.Appointment.Schedule.WorkDate,
            StartTime = i.Appointment.Schedule.StartTime,
            TotalAmount = i.TotalAmount,
            Status = i.Status.ToString(),
            RequiresOnlinePayment = i.RequiresOnlinePayment,
            OnlinePaymentDeadline = i.OnlinePaymentDeadline.HasValue
                ? DateTime.SpecifyKind(i.OnlinePaymentDeadline.Value, DateTimeKind.Utc)
                : null,
            CreatedAt = DateTime.SpecifyKind(i.CreatedAt, DateTimeKind.Utc),
            Payments = i.Payments
                .OrderByDescending(p => p.PaidAt)
                .Select(p => new PaymentDto
                {
                    PaymentId = p.PaymentId,
                    InvoiceId = p.InvoiceId,
                    Amount = p.Amount,
                    Method = p.Method.ToString(),
                    ExternalTransactionCode = p.ExternalTransactionCode,
                    IsSuccess = p.IsSuccess,
                    PaidAt = DateTime.SpecifyKind(p.PaidAt, DateTimeKind.Utc)
                }).ToList()
        };
    }
}