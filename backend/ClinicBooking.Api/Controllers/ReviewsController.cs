using ClinicBooking.Api.Data;
using ClinicBooking.Api.Helpers;
using ClinicBooking.Api.Models.Dtos;
using ClinicBooking.Api.Models.Entities;
using ClinicBooking.Api.Models.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ClinicBooking.Api.Controllers;

[ApiController]
[Route("api/reviews")]
public class ReviewsController : ControllerBase
{
    private readonly ClinicDbContext _ngu_canh;

    public ReviewsController(ClinicDbContext ngu_canh)
    {
        _ngu_canh = ngu_canh;
    }

    [HttpGet("doctor/{doctorId:int}")]
    [AllowAnonymous]
    public async Task<ActionResult<ApiResponse<DoctorReviewSummaryDto>>> lay_theo_bac_si_async(int doctorId)
    {
        var danh_sach = await _ngu_canh.DoctorReviews
            .AsNoTracking()
            .Include(r => r.Patient).ThenInclude(p => p.User)
            .Where(r => r.DoctorId == doctorId)
            .OrderByDescending(r => r.CreatedAt)
            .ToListAsync();

        var phan_bo = new Dictionary<int, int>
        {
            [5] = danh_sach.Count(r => r.Rating == 5),
            [4] = danh_sach.Count(r => r.Rating == 4),
            [3] = danh_sach.Count(r => r.Rating == 3),
            [2] = danh_sach.Count(r => r.Rating == 2),
            [1] = danh_sach.Count(r => r.Rating == 1)
        };

        var tom_tat = new DoctorReviewSummaryDto
        {
            DoctorId = doctorId,
            ReviewCount = danh_sach.Count,
            AverageRating = danh_sach.Count > 0 ? Math.Round(danh_sach.Average(r => r.Rating), 1) : 0,
            StarCounts = phan_bo,
            Reviews = danh_sach.Select(r => new DoctorReviewDto
            {
                ReviewId = r.ReviewId,
                AppointmentId = r.AppointmentId,
                DoctorId = r.DoctorId,
                PatientName = r.Patient.User.FullName,
                Rating = r.Rating,
                Comment = r.Comment,
                CreatedAt = DateTime.SpecifyKind(r.CreatedAt, DateTimeKind.Utc)
            }).ToList()
        };

        return Ok(ApiResponse<DoctorReviewSummaryDto>.thanh_cong(tom_tat));
    }

    [HttpPost]
    [Authorize(Roles = "Patient")]
    public async Task<ActionResult<ApiResponse<DoctorReviewDto>>> tao_danh_gia_async([FromBody] CreateReviewRequest yeu_cau)
    {
        int ma_benh_nhan = User.lay_ma_nguoi_dung();

        var lich_hen = await _ngu_canh.Appointments
            .Include(a => a.Patient).ThenInclude(p => p.User)
            .Include(a => a.Review)
            .FirstOrDefaultAsync(a => a.AppointmentId == yeu_cau.AppointmentId)
            ?? throw new KhongTimThayException("Không tìm thấy lịch hẹn.");

        if (lich_hen.PatientId != ma_benh_nhan)
        {
            throw new KhongCoQuyenException("Bạn chỉ có thể đánh giá lịch khám của chính mình.");
        }

        if (lich_hen.Status != AppointmentStatus.Completed)
        {
            throw new NghiepVuException("Chỉ được đánh giá bác sĩ sau khi đã hoàn tất buổi khám.");
        }

        if (lich_hen.Review != null)
        {
            throw new NghiepVuException("Lịch khám này đã được đánh giá trước đó.", StatusCodes.Status409Conflict);
        }

        var danh_gia = new DoctorReview
        {
            AppointmentId = lich_hen.AppointmentId,
            DoctorId = lich_hen.DoctorId,
            PatientId = ma_benh_nhan,
            Rating = yeu_cau.Rating,
            Comment = yeu_cau.Comment?.Trim(),
            CreatedAt = DateTime.UtcNow
        };

        await _ngu_canh.DoctorReviews.AddAsync(danh_gia);
        await _ngu_canh.SaveChangesAsync();

        // Dong bo DiemDanhGiaTB tren bang BacSi theo 02_ClassDiagram
        var bac_si_cap_nhat = await _ngu_canh.Doctors.FirstOrDefaultAsync(d => d.DoctorId == lich_hen.DoctorId);
        if (bac_si_cap_nhat != null)
        {
            double tb = await _ngu_canh.DoctorReviews
                .Where(r => r.DoctorId == lich_hen.DoctorId)
                .AverageAsync(r => (double)r.Rating);
            bac_si_cap_nhat.AverageRating = Math.Round((decimal)tb, 2);
            bac_si_cap_nhat.UpdatedAt = DateTime.UtcNow;
            await _ngu_canh.SaveChangesAsync();
        }

        var dto = new DoctorReviewDto
        {
            ReviewId = danh_gia.ReviewId,
            AppointmentId = danh_gia.AppointmentId,
            DoctorId = danh_gia.DoctorId,
            PatientName = lich_hen.Patient.User.FullName,
            Rating = danh_gia.Rating,
            Comment = danh_gia.Comment,
            CreatedAt = DateTime.SpecifyKind(danh_gia.CreatedAt, DateTimeKind.Utc)
        };

        return StatusCode(
            StatusCodes.Status201Created,
            ApiResponse<DoctorReviewDto>.thanh_cong(dto, "Cảm ơn bạn đã gửi đánh giá bác sĩ!"));
    }
}
