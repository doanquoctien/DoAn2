using System.Text;
using ClinicBooking.Api.Data;
using ClinicBooking.Api.Helpers;
using ClinicBooking.Api.Models.Dtos;
using ClinicBooking.Api.Models.Entities;
using ClinicBooking.Api.Models.Enums;
using ClinicBooking.Api.Services.Interfaces;
using ClosedXML.Excel;
using Microsoft.EntityFrameworkCore;

namespace ClinicBooking.Api.Services;

public class DashboardService : IDashboardService
{
    private readonly ClinicDbContext _ngu_canh;

    public DashboardService(ClinicDbContext ngu_canh)
    {
        _ngu_canh = ngu_canh;
    }

    public async Task<DashboardStatsDto> lay_thong_ke_async(DateOnly? tu_ngay = null, DateOnly? den_ngay = null)
    {
        if (tu_ngay.HasValue && den_ngay.HasValue && tu_ngay.Value > den_ngay.Value)
        {
            throw new NghiepVuException("Khoảng thời gian thống kê không hợp lệ (từ ngày lớn hơn đến ngày).");
        }

        DateOnly hom_nay = ThoiGianHelper.lay_ngay_viet_nam_hien_tai();
        DateOnly dau_thang = new DateOnly(hom_nay.Year, hom_nay.Month, 1);

        int tong_benh_nhan = await _ngu_canh.Patients.CountAsync();
        int tong_bac_si = await _ngu_canh.Doctors.CountAsync(d => d.IsActive);
        int tong_chuyen_khoa = await _ngu_canh.Specialties.CountAsync(s => s.IsActive);

        var danh_sach_bac_si = await _ngu_canh.Doctors
            .AsNoTracking()
            .Include(d => d.User)
            .Include(d => d.Specialty)
            .Include(d => d.Reviews)
            .ToListAsync();

        var truy_van_lh = _ngu_canh.Appointments
            .AsNoTracking()
            .Include(a => a.Schedule)
            .Include(a => a.Doctor).ThenInclude(d => d.Specialty)
            .Include(a => a.Invoice)
            .AsQueryable();

        if (tu_ngay.HasValue)
        {
            truy_van_lh = truy_van_lh.Where(a => a.Schedule.WorkDate >= tu_ngay.Value);
        }
        if (den_ngay.HasValue)
        {
            truy_van_lh = truy_van_lh.Where(a => a.Schedule.WorkDate <= den_ngay.Value);
        }

        var danh_sach_lich_hen = await truy_van_lh.ToListAsync();

        var tat_ca_danh_gia = danh_sach_bac_si.SelectMany(d => d.Reviews).ToList();
        int tong_danh_gia = tat_ca_danh_gia.Count;
        double diem_tb_phong_kham = tong_danh_gia > 0
            ? Math.Round(tat_ca_danh_gia.Average(r => r.Rating), 1)
            : 0;

        int tong_lich_hen = danh_sach_lich_hen.Count;
        int lich_hen_hom_nay = danh_sach_lich_hen.Count(a => a.Schedule.WorkDate == hom_nay);
        int da_hoan_thanh = danh_sach_lich_hen.Count(a => a.Status == AppointmentStatus.Completed);
        int da_huy = danh_sach_lich_hen.Count(a => a.Status == AppointmentStatus.Cancelled);
        int vang_mat = danh_sach_lich_hen.Count(a => a.Status == AppointmentStatus.NoShow);
        int het_han = danh_sach_lich_hen.Count(a => a.Status == AppointmentStatus.Expired);

        decimal tong_doanh_thu = danh_sach_lich_hen.Sum(tinh_doanh_thu_lich_hen);
        decimal doanh_thu_thang = danh_sach_lich_hen
            .Where(a => a.Schedule.WorkDate >= dau_thang)
            .Sum(tinh_doanh_thu_lich_hen);
        decimal doanh_thu_hoan_tien = danh_sach_lich_hen
            .Where(a => a.Invoice?.Status == InvoiceStatus.Refunded)
            .Sum(a => a.Invoice!.TotalAmount);

        var doanh_thu_chuyen_khoa = danh_sach_lich_hen
            .Where(a => a.Status != AppointmentStatus.Cancelled)
            .GroupBy(a => a.Doctor.Specialty.SpecialtyName)
            .Select(nhom => new SpecialtyRevenueDto
            {
                SpecialtyName = nhom.Key,
                AppointmentCount = nhom.Count(),
                Revenue = nhom.Sum(tinh_doanh_thu_lich_hen)
            })
            .OrderByDescending(x => x.AppointmentCount)
            .ToList();

        var hieu_suat_bac_si = danh_sach_bac_si
            .Select(bs =>
            {
                var lh_bs = danh_sach_lich_hen.Where(a => a.DoctorId == bs.DoctorId).ToList();
                return new DoctorPerformanceDto
                {
                    DoctorId = bs.DoctorId,
                    DoctorName = bs.User.FullName,
                    SpecialtyName = bs.Specialty.SpecialtyName,
                    TotalAppointments = lh_bs.Count,
                    CompletedAppointments = lh_bs.Count(a => a.Status == AppointmentStatus.Completed),
                    CancelledAppointments = lh_bs.Count(a => a.Status == AppointmentStatus.Cancelled),
                    NoShowAppointments = lh_bs.Count(a => a.Status == AppointmentStatus.NoShow),
                    Revenue = lh_bs.Sum(tinh_doanh_thu_lich_hen),
                    ReviewCount = bs.Reviews.Count,
                    AverageRating = bs.Reviews.Count > 0 ? Math.Round(bs.Reviews.Average(r => r.Rating), 1) : 0
                };
            })
            .OrderByDescending(x => x.Revenue)
            .ThenByDescending(x => x.CompletedAppointments)
            .ToList();

        var bay_ngay_gan_nhat = Enumerable.Range(0, 7)
            .Select(i => hom_nay.AddDays(-6 + i))
            .Select(ngay => new DailyAppointmentCountDto
            {
                Date = ngay,
                Count = danh_sach_lich_hen.Count(a => a.Schedule.WorkDate == ngay && a.Status != AppointmentStatus.Cancelled)
            })
            .ToList();

        return new DashboardStatsDto
        {
            TotalPatients = tong_benh_nhan,
            TotalDoctors = tong_bac_si,
            TotalSpecialties = tong_chuyen_khoa,
            TotalAppointments = tong_lich_hen,
            TodayAppointments = lich_hen_hom_nay,
            CompletedAppointments = da_hoan_thanh,
            CancelledAppointments = da_huy,
            NoShowAppointments = vang_mat,
            ExpiredAppointments = het_han,
            TotalRevenue = tong_doanh_thu,
            MonthlyRevenue = doanh_thu_thang,
            RefundedRevenue = doanh_thu_hoan_tien,
            AverageClinicRating = diem_tb_phong_kham,
            TotalReviews = tong_danh_gia,
            RevenueBySpecialty = doanh_thu_chuyen_khoa,
            DoctorPerformance = hieu_suat_bac_si,
            RecentDailyCounts = bay_ngay_gan_nhat
        };
    }

    public async Task<AppointmentChartDto> lay_bieu_do_lich_hen_async(string? loai, int? thang, int? nam)
    {
        DateOnly hom_nay = ThoiGianHelper.lay_ngay_viet_nam_hien_tai();
        string che_do = (loai ?? "7days").Trim().ToLowerInvariant();
        int nam_chon = nam.HasValue && nam.Value >= 2000 && nam.Value <= 2100 ? nam.Value : hom_nay.Year;
        int thang_chon = thang.HasValue && thang.Value >= 1 && thang.Value <= 12 ? thang.Value : hom_nay.Month;

        var danh_sach_lich_hen = await _ngu_canh.Appointments
            .AsNoTracking()
            .Include(a => a.Schedule)
            .Where(a => a.Status != AppointmentStatus.Cancelled)
            .ToListAsync();

        var danh_sach_cot = new List<ChartItemDto>();

        if (che_do == "month")
        {
            int so_ngay_trong_thang = DateTime.DaysInMonth(nam_chon, thang_chon);
            for (int ngay = 1; ngay <= so_ngay_trong_thang; ngay++)
            {
                var moc_ngay = new DateOnly(nam_chon, thang_chon, ngay);
                int so_luong = danh_sach_lich_hen.Count(a => a.Schedule.WorkDate == moc_ngay);
                danh_sach_cot.Add(new ChartItemDto
                {
                    Label = $"{ngay:D2}",
                    FullDate = moc_ngay.ToString("yyyy-MM-dd"),
                    Count = so_luong
                });
            }
            return new AppointmentChartDto
            {
                PeriodType = "month",
                Month = thang_chon,
                Year = nam_chon,
                TotalInPeriod = danh_sach_cot.Sum(x => x.Count),
                Items = danh_sach_cot
            };
        }

        if (che_do == "year")
        {
            for (int th = 1; th <= 12; th++)
            {
                int so_luong = danh_sach_lich_hen.Count(a => a.Schedule.WorkDate.Year == nam_chon && a.Schedule.WorkDate.Month == th);
                danh_sach_cot.Add(new ChartItemDto
                {
                    Label = $"T{th:D2}",
                    FullDate = $"{nam_chon}-{th:D2}",
                    Count = so_luong
                });
            }
            return new AppointmentChartDto
            {
                PeriodType = "year",
                Month = null,
                Year = nam_chon,
                TotalInPeriod = danh_sach_cot.Sum(x => x.Count),
                Items = danh_sach_cot
            };
        }

        for (int i = 0; i < 7; i++)
        {
            DateOnly moc_ngay = hom_nay.AddDays(-6 + i);
            int so_luong = danh_sach_lich_hen.Count(a => a.Schedule.WorkDate == moc_ngay);
            danh_sach_cot.Add(new ChartItemDto
            {
                Label = $"{moc_ngay.Day:D2}/{moc_ngay.Month:D2}",
                FullDate = moc_ngay.ToString("yyyy-MM-dd"),
                Count = so_luong
            });
        }

        return new AppointmentChartDto
        {
            PeriodType = "7days",
            Month = hom_nay.Month,
            Year = hom_nay.Year,
            TotalInPeriod = danh_sach_cot.Sum(x => x.Count),
            Items = danh_sach_cot
        };
    }

    public async Task<(byte[] NoiDung, string TenTep, string ContentType)> xuat_bao_cao_async(
        DateOnly? tu_ngay,
        DateOnly? den_ngay,
        string? dinh_dang,
        string? loai = null,
        int? thang = null,
        int? nam = null)
    {
        if (tu_ngay.HasValue && den_ngay.HasValue && tu_ngay.Value > den_ngay.Value)
        {
            throw new NghiepVuException("Khoảng thời gian báo cáo không hợp lệ.");
        }

        DateOnly hom_nay = ThoiGianHelper.lay_ngay_viet_nam_hien_tai();
        DateOnly moc_tu;
        DateOnly moc_den;
        string nhan_ky;
        string hau_to_tep;

        if (tu_ngay.HasValue || den_ngay.HasValue)
        {
            moc_tu = tu_ngay ?? hom_nay.AddDays(-30);
            moc_den = den_ngay ?? hom_nay;
            nhan_ky = $"Từ {moc_tu:dd/MM/yyyy} đến {moc_den:dd/MM/yyyy}";
            hau_to_tep = $"{moc_tu:yyyyMMdd}_{moc_den:yyyyMMdd}";
        }
        else
        {
            string che_do = (loai ?? "month").Trim().ToLowerInvariant();
            int nam_chon = nam.HasValue && nam.Value >= 2000 && nam.Value <= 2100 ? nam.Value : hom_nay.Year;
            int thang_chon = thang.HasValue && thang.Value >= 1 && thang.Value <= 12 ? thang.Value : hom_nay.Month;

            if (che_do == "7days")
            {
                moc_tu = hom_nay.AddDays(-6);
                moc_den = hom_nay;
                nhan_ky = $"7 ngày gần nhất ({moc_tu:dd/MM/yyyy} - {moc_den:dd/MM/yyyy})";
                hau_to_tep = $"7ngay_{hom_nay:yyyyMMdd}";
            }
            else if (che_do == "year")
            {
                moc_tu = new DateOnly(nam_chon, 1, 1);
                moc_den = new DateOnly(nam_chon, 12, 31);
                nhan_ky = $"Năm {nam_chon}";
                hau_to_tep = $"nam_{nam_chon}";
            }
            else
            {
                moc_tu = new DateOnly(nam_chon, thang_chon, 1);
                moc_den = new DateOnly(nam_chon, thang_chon, DateTime.DaysInMonth(nam_chon, thang_chon));
                nhan_ky = $"Tháng {thang_chon:D2}/{nam_chon}";
                hau_to_tep = $"thang_{nam_chon}_{thang_chon:D2}";
            }
        }

        var lich_trong_ky = await _ngu_canh.Appointments
            .AsNoTracking()
            .Include(a => a.Patient).ThenInclude(p => p.User)
            .Include(a => a.FamilyMember)
            .Include(a => a.Schedule)
            .Include(a => a.Doctor).ThenInclude(d => d.User)
            .Include(a => a.Doctor).ThenInclude(d => d.Specialty)
            .Include(a => a.Invoice)
            .Where(a => a.Schedule.WorkDate >= moc_tu && a.Schedule.WorkDate <= moc_den)
            .OrderBy(a => a.Schedule.WorkDate)
            .ThenBy(a => a.Schedule.StartTime)
            .ToListAsync();

        string kieu_tep = (dinh_dang ?? "csv").Trim().ToLowerInvariant();
        if (kieu_tep == "xlsx" || kieu_tep == "excel")
        {
            byte[] noi_dung_xlsx = tao_file_excel(nhan_ky, lich_trong_ky);
            return (
                noi_dung_xlsx,
                $"BaoCao_ClinicBooking_{hau_to_tep}.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            );
        }

        byte[] noi_dung_csv = tao_file_csv(nhan_ky, lich_trong_ky);
        return (noi_dung_csv, $"BaoCao_ClinicBooking_{hau_to_tep}.csv", "text/csv; charset=utf-8");
    }

    private static decimal tinh_doanh_thu_lich_hen(Appointment a)
    {
        if (a.Invoice != null)
        {
            return a.Invoice.Status == InvoiceStatus.Paid ? a.Invoice.TotalAmount : 0m;
        }
        return a.Status == AppointmentStatus.Completed ? a.Fee : 0m;
    }

    private static byte[] tao_file_excel(string nhan_ky, List<Appointment> lich_trong_ky)
    {
        using var wb = new XLWorkbook();

        int tong = lich_trong_ky.Count;
        int hoan_thanh = lich_trong_ky.Count(a => a.Status == AppointmentStatus.Completed);
        int huy = lich_trong_ky.Count(a => a.Status == AppointmentStatus.Cancelled);
        int vang_mat = lich_trong_ky.Count(a => a.Status == AppointmentStatus.NoShow);
        int het_han = lich_trong_ky.Count(a => a.Status == AppointmentStatus.Expired);
        decimal doanh_thu = lich_trong_ky.Sum(tinh_doanh_thu_lich_hen);

        var ws1 = wb.Worksheets.Add("TongQuan");
        ws1.Cell(1, 1).Value = "BÁO CÁO THỐNG KÊ PHÒNG KHÁM CLINICBOOKING";
        ws1.Cell(1, 1).Style.Font.Bold = true;
        ws1.Cell(1, 1).Style.Font.FontSize = 14;
        ws1.Cell(2, 1).Value = "Kỳ báo cáo";
        ws1.Cell(2, 2).Value = nhan_ky;
        ws1.Cell(3, 1).Value = "Ngày xuất";
        ws1.Cell(3, 2).Value = ThoiGianHelper.lay_gio_viet_nam_hien_tai().ToString("dd/MM/yyyy HH:mm");

        ws1.Cell(5, 1).Value = "Chỉ tiêu";
        ws1.Cell(5, 2).Value = "Giá trị";
        ws1.Range(5, 1, 5, 2).Style.Font.Bold = true;
        ws1.Cell(6, 1).Value = "Tổng số lịch hẹn"; ws1.Cell(6, 2).Value = tong;
        ws1.Cell(7, 1).Value = "Hoàn tất khám (Completed)"; ws1.Cell(7, 2).Value = hoan_thanh;
        ws1.Cell(8, 1).Value = "Đã hủy (Cancelled)"; ws1.Cell(8, 2).Value = huy;
        ws1.Cell(9, 1).Value = "Vắng mặt (NoShow)"; ws1.Cell(9, 2).Value = vang_mat;
        ws1.Cell(10, 1).Value = "Hết hạn cuối ngày (Expired)"; ws1.Cell(10, 2).Value = het_han;
        ws1.Cell(11, 1).Value = "Doanh thu thực thu (VNĐ)"; ws1.Cell(11, 2).Value = doanh_thu;
        ws1.Columns().AdjustToContents();

        var ws2 = wb.Worksheets.Add("ChuyenKhoa_BacSi");
        ws2.Cell(1, 1).Value = "Bác sĩ";
        ws2.Cell(1, 2).Value = "Chuyên khoa";
        ws2.Cell(1, 3).Value = "Tổng lịch";
        ws2.Cell(1, 4).Value = "Hoàn tất";
        ws2.Cell(1, 5).Value = "Đã hủy";
        ws2.Cell(1, 6).Value = "Vắng mặt";
        ws2.Cell(1, 7).Value = "Doanh thu (VNĐ)";
        ws2.Range(1, 1, 1, 7).Style.Font.Bold = true;

        int dong = 2;
        foreach (var nhom in lich_trong_ky.GroupBy(a => new { a.DoctorId, Ten = a.Doctor.User.FullName, Khoa = a.Doctor.Specialty.SpecialtyName }))
        {
            ws2.Cell(dong, 1).Value = nhom.Key.Ten;
            ws2.Cell(dong, 2).Value = nhom.Key.Khoa;
            ws2.Cell(dong, 3).Value = nhom.Count();
            ws2.Cell(dong, 4).Value = nhom.Count(a => a.Status == AppointmentStatus.Completed);
            ws2.Cell(dong, 5).Value = nhom.Count(a => a.Status == AppointmentStatus.Cancelled);
            ws2.Cell(dong, 6).Value = nhom.Count(a => a.Status == AppointmentStatus.NoShow);
            ws2.Cell(dong, 7).Value = nhom.Sum(tinh_doanh_thu_lich_hen);
            dong++;
        }
        ws2.Columns().AdjustToContents();

        var ws3 = wb.Worksheets.Add("ChiTietLichHen");
        string[] tieu_de_3 = ["Mã lịch hẹn", "Ngày khám", "Giờ khám", "Bệnh nhân", "Người khám", "Bác sĩ", "Chuyên khoa", "Trạng thái", "Hóa đơn", "Phí khám (VNĐ)"];
        for (int c = 0; c < tieu_de_3.Length; c++)
        {
            ws3.Cell(1, c + 1).Value = tieu_de_3[c];
            ws3.Cell(1, c + 1).Style.Font.Bold = true;
        }
        dong = 2;
        foreach (var lh in lich_trong_ky)
        {
            ws3.Cell(dong, 1).Value = lh.AppointmentCode;
            ws3.Cell(dong, 2).Value = lh.Schedule.WorkDate.ToString("dd/MM/yyyy");
            ws3.Cell(dong, 3).Value = $"{lh.Schedule.StartTime:HH:mm}-{lh.Schedule.EndTime:HH:mm}";
            ws3.Cell(dong, 4).Value = lh.Patient.User.FullName;
            ws3.Cell(dong, 5).Value = lh.FamilyMember != null ? $"{lh.FamilyMember.FullName} ({lh.FamilyMember.Relationship})" : "Bản thân";
            ws3.Cell(dong, 6).Value = lh.Doctor.User.FullName;
            ws3.Cell(dong, 7).Value = lh.Doctor.Specialty.SpecialtyName;
            ws3.Cell(dong, 8).Value = lh.Status.ToString();
            ws3.Cell(dong, 9).Value = lh.Invoice?.Status.ToString() ?? "Unpaid";
            ws3.Cell(dong, 10).Value = lh.Fee;
            dong++;
        }
        ws3.Columns().AdjustToContents();

        using var ms = new MemoryStream();
        wb.SaveAs(ms);
        return ms.ToArray();
    }

    private static byte[] tao_file_csv(string nhan_ky, List<Appointment> lich_trong_ky)
    {
        var sb = new StringBuilder();
        sb.AppendLine(dong_csv("BÁO CÁO QUẢN TRỊ PHÒNG KHÁM CLINICBOOKING"));
        sb.AppendLine(dong_csv("Kỳ báo cáo", nhan_ky));
        sb.AppendLine(dong_csv("Ngày xuất", ThoiGianHelper.lay_gio_viet_nam_hien_tai().ToString("dd/MM/yyyy HH:mm")));
        sb.AppendLine();

        int tong = lich_trong_ky.Count;
        int hoan_thanh = lich_trong_ky.Count(a => a.Status == AppointmentStatus.Completed);
        int huy = lich_trong_ky.Count(a => a.Status == AppointmentStatus.Cancelled);
        int vang_mat = lich_trong_ky.Count(a => a.Status == AppointmentStatus.NoShow);
        int het_han = lich_trong_ky.Count(a => a.Status == AppointmentStatus.Expired);
        decimal doanh_thu = lich_trong_ky.Sum(tinh_doanh_thu_lich_hen);

        sb.AppendLine(dong_csv("1. TỔNG QUAN KỲ BÁO CÁO"));
        sb.AppendLine(dong_csv("Chỉ tiêu", "Giá trị"));
        sb.AppendLine(dong_csv("Tổng số lịch hẹn", tong.ToString()));
        sb.AppendLine(dong_csv("Lịch đã hoàn tất khám", hoan_thanh.ToString()));
        sb.AppendLine(dong_csv("Lịch đã hủy", huy.ToString()));
        sb.AppendLine(dong_csv("Lịch vắng mặt (NoShow)", vang_mat.ToString()));
        sb.AppendLine(dong_csv("Lịch hết hạn cuối ngày (Expired)", het_han.ToString()));
        sb.AppendLine(dong_csv("Doanh thu thực thu (VNĐ)", doanh_thu.ToString("0")));
        sb.AppendLine();

        sb.AppendLine(dong_csv("2. DOANH THU THEO CHUYÊN KHOA"));
        sb.AppendLine(dong_csv("Chuyên khoa", "Số lịch hẹn", "Hoàn tất", "Doanh thu (VNĐ)"));
        foreach (var nhom in lich_trong_ky.GroupBy(a => a.Doctor.Specialty.SpecialtyName).OrderByDescending(g => g.Count()))
        {
            sb.AppendLine(dong_csv(
                nhom.Key,
                nhom.Count().ToString(),
                nhom.Count(a => a.Status == AppointmentStatus.Completed).ToString(),
                nhom.Sum(tinh_doanh_thu_lich_hen).ToString("0")));
        }
        sb.AppendLine();

        sb.AppendLine(dong_csv("3. HIỆU SUẤT THEO BÁC SĨ"));
        sb.AppendLine(dong_csv("Bác sĩ", "Chuyên khoa", "Tổng lịch", "Hoàn tất", "Đã hủy", "Vắng mặt", "Doanh thu (VNĐ)"));
        foreach (var nhom in lich_trong_ky.GroupBy(a => new { a.DoctorId, Ten = a.Doctor.User.FullName, Khoa = a.Doctor.Specialty.SpecialtyName }))
        {
            sb.AppendLine(dong_csv(
                nhom.Key.Ten,
                nhom.Key.Khoa,
                nhom.Count().ToString(),
                nhom.Count(a => a.Status == AppointmentStatus.Completed).ToString(),
                nhom.Count(a => a.Status == AppointmentStatus.Cancelled).ToString(),
                nhom.Count(a => a.Status == AppointmentStatus.NoShow).ToString(),
                nhom.Sum(tinh_doanh_thu_lich_hen).ToString("0")));
        }
        sb.AppendLine();

        sb.AppendLine(dong_csv("4. CHI TIẾT LỊCH HẸN TRONG KỲ"));
        sb.AppendLine(dong_csv("Mã lịch hẹn", "Ngày khám", "Giờ khám", "Bệnh nhân", "Người khám (nếu đặt hộ)", "Bác sĩ", "Chuyên khoa", "Trạng thái", "Hóa đơn", "Phí khám (VNĐ)"));
        foreach (var lh in lich_trong_ky)
        {
            sb.AppendLine(dong_csv(
                lh.AppointmentCode,
                lh.Schedule.WorkDate.ToString("dd/MM/yyyy"),
                $"{lh.Schedule.StartTime:HH:mm}-{lh.Schedule.EndTime:HH:mm}",
                lh.Patient.User.FullName,
                lh.FamilyMember != null ? $"{lh.FamilyMember.FullName} ({lh.FamilyMember.Relationship})" : "Bản thân",
                lh.Doctor.User.FullName,
                lh.Doctor.Specialty.SpecialtyName,
                lh.Status.ToString(),
                lh.Invoice?.Status.ToString() ?? "Unpaid",
                lh.Fee.ToString("0")));
        }

        var bom = Encoding.UTF8.GetPreamble();
        var body = Encoding.UTF8.GetBytes(sb.ToString());
        var ket_qua = new byte[bom.Length + body.Length];
        Buffer.BlockCopy(bom, 0, ket_qua, 0, bom.Length);
        Buffer.BlockCopy(body, 0, ket_qua, bom.Length, body.Length);
        return ket_qua;
    }

    private static string dong_csv(params string[] cac_cot)
    {
        return string.Join(",", cac_cot.Select(c =>
        {
            string gia_tri = c ?? string.Empty;
            if (gia_tri.Contains(',') || gia_tri.Contains('"') || gia_tri.Contains('\n') || gia_tri.Contains('\r'))
            {
                return $"\"{gia_tri.Replace("\"", "\"\"")}\"";
            }
            return gia_tri;
        }));
    }
}