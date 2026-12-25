using ClinicBooking.Api.Helpers;
using ClinicBooking.Api.Models.Dtos;
using ClinicBooking.Api.Models.Entities;
using ClinicBooking.Api.Models.Enums;
using ClinicBooking.Api.Repositories.Interfaces;
using ClinicBooking.Api.Services.Interfaces;

namespace ClinicBooking.Api.Services;

public class DoctorService : IDoctorService
{
    private readonly IDoctorRepository _kho_bac_si;
    private readonly IUserRepository _kho_nguoi_dung;
    private readonly ISpecialtyRepository _kho_chuyen_khoa;

    public DoctorService(
        IDoctorRepository kho_bac_si,
        IUserRepository kho_nguoi_dung,
        ISpecialtyRepository kho_chuyen_khoa)
    {
        _kho_bac_si = kho_bac_si;
        _kho_nguoi_dung = kho_nguoi_dung;
        _kho_chuyen_khoa = kho_chuyen_khoa;
    }

    public async Task<PagedResult<DoctorDto>> tim_kiem_async(DoctorFilterQuery bo_loc)
    {
        var (danh_sach, tong_so) = await _kho_bac_si.tim_kiem_phan_trang_async(bo_loc);
        return new PagedResult<DoctorDto>
        {
            Items = danh_sach.Select(chuyen_sang_dto).ToList(),
            Page = bo_loc.Page < 1 ? 1 : bo_loc.Page,
            PageSize = bo_loc.PageSize is < 1 or > 100 ? 10 : bo_loc.PageSize,
            TotalItems = tong_so
        };
    }

    public async Task<DoctorDto> lay_chi_tiet_async(int ma_bac_si)
    {
        var bac_si = await _kho_bac_si.lay_theo_id_async(ma_bac_si)
            ?? throw new KhongTimThayException("Không tìm thấy bác sĩ.");

        return chuyen_sang_dto(bac_si);
    }

    public async Task<DoctorDto> tao_moi_async(CreateDoctorRequest yeu_cau)
    {
        string email_chuan = yeu_cau.Email.Trim().ToLowerInvariant();
        if (await _kho_nguoi_dung.kiem_tra_email_ton_tai_async(email_chuan))
        {
            throw new NghiepVuException("Email đã được sử dụng.", StatusCodes.Status409Conflict);
        }

        string? sdt_sach = string.IsNullOrWhiteSpace(yeu_cau.PhoneNumber) ? null : yeu_cau.PhoneNumber.Trim();
        if (sdt_sach != null && await _kho_nguoi_dung.kiem_tra_so_dien_thoai_async(sdt_sach))
        {
            throw new NghiepVuException("Số điện thoại đã được sử dụng.", StatusCodes.Status409Conflict);
        }

        var chuyen_khoa = await _kho_chuyen_khoa.lay_theo_id_async(yeu_cau.SpecialtyId)
            ?? throw new KhongTimThayException("Không tìm thấy chuyên khoa.");

        var vai_tro = await _kho_nguoi_dung.lay_vai_tro_theo_ten_async(UserRole.Doctor.ToString())
            ?? throw new InvalidOperationException("Chưa khởi tạo vai trò Doctor trong hệ thống.");

        DateTime luc_tao = DateTime.UtcNow;
        var nguoi_dung = new User
        {
            RoleId = vai_tro.RoleId,
            Role = vai_tro,
            FullName = yeu_cau.FullName.Trim(),
            Email = email_chuan,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(yeu_cau.Password),
            PhoneNumber = sdt_sach,
            IsActive = true,
            CreatedAt = luc_tao,
            UpdatedAt = luc_tao,
            Staff = new Staff
            {
                EmployeeCode = $"NV{DateTime.UtcNow:yyMMddHHmm}{Random.Shared.Next(10, 99)}",
                HireDate = ThoiGianHelper.lay_ngay_viet_nam_hien_tai(),
                CreatedAt = luc_tao,
                UpdatedAt = luc_tao
            }
        };

        await _kho_nguoi_dung.them_async(nguoi_dung);
        await _kho_nguoi_dung.luu_thay_doi_async();

        var bac_si = new Doctor
        {
            UserId = nguoi_dung.UserId,
            User = nguoi_dung,
            SpecialtyId = chuyen_khoa.SpecialtyId,
            Specialty = chuyen_khoa,
            Title = yeu_cau.Title?.Trim(),
            ClinicRoom = yeu_cau.ClinicRoom?.Trim(),
            ConsultationFee = yeu_cau.ConsultationFee,
            ExperienceYears = yeu_cau.ExperienceYears,
            Bio = yeu_cau.Bio?.Trim(),
            AvatarUrl = yeu_cau.AvatarUrl?.Trim(),
            IsActive = true,
            CreatedAt = luc_tao,
            UpdatedAt = luc_tao
        };

        await _kho_bac_si.them_async(bac_si);
        await _kho_bac_si.luu_thay_doi_async();

        return chuyen_sang_dto(bac_si);
    }

    public async Task<DoctorDto> cap_nhat_async(int ma_bac_si, UpdateDoctorRequest yeu_cau)
    {
        var bac_si = await _kho_bac_si.lay_theo_id_async(ma_bac_si)
            ?? throw new KhongTimThayException("Không tìm thấy bác sĩ.");

        var chuyen_khoa = await _kho_chuyen_khoa.lay_theo_id_async(yeu_cau.SpecialtyId)
            ?? throw new KhongTimThayException("Không tìm thấy chuyên khoa.");

        string? sdt_sach = string.IsNullOrWhiteSpace(yeu_cau.PhoneNumber) ? null : yeu_cau.PhoneNumber.Trim();
        if (sdt_sach != null && sdt_sach != bac_si.User.PhoneNumber
            && await _kho_nguoi_dung.kiem_tra_so_dien_thoai_async(sdt_sach))
        {
            throw new NghiepVuException("Số điện thoại đã được sử dụng.", StatusCodes.Status409Conflict);
        }

        bac_si.User.FullName = yeu_cau.FullName.Trim();
        bac_si.User.PhoneNumber = sdt_sach;
        bac_si.User.IsActive = yeu_cau.IsActive;
        bac_si.User.UpdatedAt = DateTime.UtcNow;

        bac_si.SpecialtyId = chuyen_khoa.SpecialtyId;
        bac_si.Specialty = chuyen_khoa;
        bac_si.Title = yeu_cau.Title?.Trim();
        bac_si.ClinicRoom = yeu_cau.ClinicRoom?.Trim();
        bac_si.ConsultationFee = yeu_cau.ConsultationFee;
        bac_si.ExperienceYears = yeu_cau.ExperienceYears;
        bac_si.Bio = yeu_cau.Bio?.Trim();
        bac_si.AvatarUrl = yeu_cau.AvatarUrl?.Trim();
        bac_si.IsActive = yeu_cau.IsActive;
        bac_si.UpdatedAt = DateTime.UtcNow;

        await _kho_bac_si.luu_thay_doi_async();
        return chuyen_sang_dto(bac_si);
    }

    public async Task<bool> xoa_async(int ma_bac_si)
    {
        var bac_si = await _kho_bac_si.lay_theo_id_async(ma_bac_si)
            ?? throw new KhongTimThayException("Không tìm thấy bác sĩ.");

        bool co_lich_hen = await _kho_bac_si.kiem_tra_co_lich_hen_async(ma_bac_si, bac_si.UserId);
        if (co_lich_hen)
        {
            bac_si.IsActive = false;
            bac_si.UpdatedAt = DateTime.UtcNow;
            bac_si.User.IsActive = false;
            bac_si.User.UpdatedAt = DateTime.UtcNow;
            await _kho_bac_si.luu_thay_doi_async();
            return false;
        }

        await _kho_bac_si.xoa_async(bac_si);
        await _kho_bac_si.luu_thay_doi_async();
        return true;
    }

    private static DoctorDto chuyen_sang_dto(Doctor bac_si)
    {
        return new DoctorDto
        {
            DoctorId = bac_si.DoctorId,
            UserId = bac_si.UserId,
            FullName = bac_si.User.FullName,
            Email = bac_si.User.Email,
            PhoneNumber = bac_si.User.PhoneNumber,
            SpecialtyId = bac_si.SpecialtyId,
            SpecialtyName = bac_si.Specialty.SpecialtyName,
            Title = bac_si.Title,
            ClinicRoom = bac_si.ClinicRoom,
            ConsultationFee = bac_si.ConsultationFee,
            ExperienceYears = bac_si.ExperienceYears,
            Bio = bac_si.Bio,
            AvatarUrl = bac_si.AvatarUrl,
            IsActive = bac_si.IsActive && bac_si.User.IsActive,
            ReviewCount = bac_si.Reviews?.Count ?? 0,
            AverageRating = bac_si.Reviews != null && bac_si.Reviews.Count > 0
                ? Math.Round(bac_si.Reviews.Average(r => r.Rating), 1)
                : (double)bac_si.AverageRating
        };
    }
}