using ClinicBooking.Api.Helpers;
using ClinicBooking.Api.Models.Entities;
using ClinicBooking.Api.Services.Interfaces;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace ClinicBooking.Api.Services;

public class QuestPdfExportService : IPdfExportService
{
    static QuestPdfExportService()
    {
        QuestPDF.Settings.License = LicenseType.Community;
        QuestPDF.Settings.UseSystemFonts = true;
        QuestPDF.Settings.ThrowOnMissingFontFamilies = false;
        QuestPDF.Settings.ThrowOnMissingTextGlyphs = false;
    }

    public byte[] sinh_pdf_benh_an(MedicalRecord benh_an)
    {
        var lich_hen = benh_an.Appointment;
        string ten_benh_nhan = lich_hen.FamilyMember != null
            ? $"{lich_hen.FamilyMember.FullName} ({lich_hen.FamilyMember.Relationship} — đặt bởi {lich_hen.Patient.User.FullName})"
            : lich_hen.Patient.User.FullName;

        return Document.Create(container =>
        {
            container.Page(page =>
            {
                page.Size(PageSizes.A4);
                page.Margin(36);
                page.DefaultTextStyle(x => x.FontFamily("Arial").FontSize(11).FontColor(Colors.Grey.Darken4));

                page.Header().BorderBottom(1).BorderColor(Colors.Blue.Darken2).PaddingBottom(8).Row(row =>
                {
                    row.RelativeItem().Column(col =>
                    {
                        col.Item().Text("PHÒNG KHÁM ĐA KHOA CLINICBOOKING").Bold().FontSize(14).FontColor(Colors.Blue.Darken2);
                        col.Item().Text("PHIẾU KẾT QUẢ KHÁM BỆNH & ĐƠN THUỐC").Bold().FontSize(11);
                    });
                    row.ConstantItem(150).AlignRight().Column(col =>
                    {
                        col.Item().Text($"Mã BA: BA-{benh_an.MedicalRecordId:D5}").SemiBold();
                        col.Item().Text($"Mã LH: {lich_hen.AppointmentCode}");
                    });
                });

                page.Content().PaddingVertical(14).Column(col =>
                {
                    col.Spacing(10);

                    col.Item().Background(Colors.Grey.Lighten4).Padding(10).Column(info =>
                    {
                        info.Spacing(4);
                        info.Item().Text($"Bệnh nhân: {ten_benh_nhan}").SemiBold();
                        info.Item().Text($"Số điện thoại: {lich_hen.Patient.User.PhoneNumber ?? "Chưa cập nhật"}");
                        info.Item().Text($"Bác sĩ khám: {lich_hen.Doctor.User.FullName} ({lich_hen.Doctor.Specialty.SpecialtyName} - {lich_hen.Doctor.ClinicRoom ?? "Phòng khám"})");
                        info.Item().Text($"Ngày khám: {lich_hen.Schedule.WorkDate:dd/MM/yyyy} ({lich_hen.Schedule.StartTime:HH:mm} - {lich_hen.Schedule.EndTime:HH:mm})");
                    });

                    col.Item().Text("1. Chẩn đoán lâm sàng:").Bold().FontColor(Colors.Blue.Darken2);
                    col.Item().Border(1).BorderColor(Colors.Grey.Lighten2).Padding(8).Text(benh_an.Diagnosis);

                    col.Item().Text("2. Đơn thuốc chỉ định:").Bold().FontColor(Colors.Blue.Darken2);
                    col.Item().Border(1).BorderColor(Colors.Grey.Lighten2).Padding(8)
                        .Text(string.IsNullOrWhiteSpace(benh_an.Prescription) ? "Không kê đơn thuốc." : benh_an.Prescription);

                    col.Item().Text("3. Lời dặn của bác sĩ:").Bold().FontColor(Colors.Blue.Darken2);
                    col.Item().Border(1).BorderColor(Colors.Grey.Lighten2).Padding(8)
                        .Text(string.IsNullOrWhiteSpace(benh_an.Notes) ? "Theo dõi sức khỏe định kỳ." : benh_an.Notes);

                    col.Item().Text(benh_an.FollowUpDate.HasValue
                        ? $"4. Ngày hẹn tái khám dự kiến: {benh_an.FollowUpDate.Value:dd/MM/yyyy}"
                        : "4. Tái khám: Khi có dấu hiệu bất thường.")
                        .SemiBold();
                });

                page.Footer().AlignRight().Text(txt =>
                {
                    txt.Span($"Ngày xuất phiếu: {ThoiGianHelper.lay_gio_viet_nam_hien_tai():dd/MM/yyyy HH:mm} — ");
                    txt.CurrentPageNumber();
                    txt.Span("/");
                    txt.TotalPages();
                });
            });
        }).GeneratePdf();
    }

    public byte[] sinh_pdf_hoa_don(Invoice hoa_don)
    {
        var lich_hen = hoa_don.Appointment;
        var gd_thanh_cong = hoa_don.Payments.LastOrDefault(p => p.IsSuccess);

        return Document.Create(container =>
        {
            container.Page(page =>
            {
                page.Size(PageSizes.A5);
                page.Margin(28);
                page.DefaultTextStyle(x => x.FontFamily("Arial").FontSize(10).FontColor(Colors.Grey.Darken4));

                page.Header().BorderBottom(1).BorderColor(Colors.Blue.Darken2).PaddingBottom(6).Column(col =>
                {
                    col.Item().Text("PHÒNG KHÁM ĐA KHOA CLINICBOOKING").Bold().FontSize(13).FontColor(Colors.Blue.Darken2);
                    col.Item().Text("BIÊN LAI THU PHÍ KHÁM CHỮA BỆNH").Bold().FontSize(11);
                });

                page.Content().PaddingVertical(12).Column(col =>
                {
                    col.Spacing(8);
                    col.Item().Text($"Số hóa đơn: HD-{hoa_don.InvoiceId:D5}   |   Trạng thái: {hoa_don.Status}").SemiBold();
                    col.Item().Text($"Mã lịch hẹn: {lich_hen.AppointmentCode}");
                    col.Item().Text($"Khách hàng / Bệnh nhân: {lich_hen.Patient.User.FullName}");
                    col.Item().Text($"Bác sĩ / Chuyên khoa: {lich_hen.Doctor.User.FullName} ({lich_hen.Doctor.Specialty.SpecialtyName})");
                    col.Item().Text($"Thời gian khám: {lich_hen.Schedule.WorkDate:dd/MM/yyyy} {lich_hen.Schedule.StartTime:HH:mm}-{lich_hen.Schedule.EndTime:HH:mm}");

                    col.Item().LineHorizontal(1).LineColor(Colors.Grey.Lighten2);

                    col.Item().Row(r =>
                    {
                        r.RelativeItem().Text("Tổng tiền phí khám:").Bold().FontSize(12);
                        r.ConstantItem(140).AlignRight().Text($"{hoa_don.TotalAmount:N0} VNĐ").Bold().FontSize(12).FontColor(Colors.Blue.Darken2);
                    });

                    col.Item().Text(gd_thanh_cong != null
                        ? $"Phương thức: {gd_thanh_cong.Method} | Mã giao dịch: {gd_thanh_cong.ExternalTransactionCode ?? "Thu tại quầy"}"
                        : "Chưa ghi nhận giao dịch thanh toán thành công.");
                });

                page.Footer().AlignCenter().Text($"Xuất lúc {ThoiGianHelper.lay_gio_viet_nam_hien_tai():dd/MM/yyyy HH:mm} — Cảm ơn quý khách!");
            });
        }).GeneratePdf();
    }
}