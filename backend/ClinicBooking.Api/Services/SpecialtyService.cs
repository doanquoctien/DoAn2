using ClinicBooking.Api.Helpers;
using ClinicBooking.Api.Models.Dtos;
using ClinicBooking.Api.Models.Entities;
using ClinicBooking.Api.Repositories.Interfaces;
using ClinicBooking.Api.Services.Interfaces;

namespace ClinicBooking.Api.Services;

public class SpecialtyService : ISpecialtyService
{
    private readonly ISpecialtyRepository _kho_chuyen_khoa;

    public SpecialtyService(ISpecialtyRepository kho_chuyen_khoa)
    {
        _kho_chuyen_khoa = kho_chuyen_khoa;
    }

    public async Task<IReadOnlyList<SpecialtyDto>> lay_danh_sach_async(bool chi_dang_hoat_dong = true)
    {
        var danh_sach = await _kho_chuyen_khoa.lay_tat_ca_async(chi_dang_hoat_dong);
        return danh_sach.Select(chuyen_sang_dto).ToList();
    }

    public async Task<SpecialtyDto> lay_chi_tiet_async(int ma_chuyen_khoa)
    {
        var chuyen_khoa = await _kho_chuyen_khoa.lay_theo_id_async(ma_chuyen_khoa)
            ?? throw new KhongTimThayException("Không tìm thấy chuyên khoa.");

        return chuyen_sang_dto(chuyen_khoa);
    }

    public async Task<SpecialtyDto> tao_moi_async(SpecialtyRequest yeu_cau)
    {
        string ten_sach = yeu_cau.SpecialtyName.Trim();
        bool ten_ton_tai = await _kho_chuyen_khoa.kiem_tra_ten_ton_tai_async(ten_sach);
        if (ten_ton_tai)
        {
            throw new NghiepVuException("Tên chuyên khoa đã tồn tại.", StatusCodes.Status409Conflict);
        }

        var chuyen_khoa = new Specialty
        {
            SpecialtyName = ten_sach,
            Description = yeu_cau.Description?.Trim(),
            IsActive = yeu_cau.IsActive,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        await _kho_chuyen_khoa.them_async(chuyen_khoa);
        await _kho_chuyen_khoa.luu_thay_doi_async();
        return chuyen_sang_dto(chuyen_khoa);
    }

    public async Task<SpecialtyDto> cap_nhat_async(int ma_chuyen_khoa, SpecialtyRequest yeu_cau)
    {
        var chuyen_khoa = await _kho_chuyen_khoa.lay_theo_id_async(ma_chuyen_khoa)
            ?? throw new KhongTimThayException("Không tìm thấy chuyên khoa.");

        string ten_sach = yeu_cau.SpecialtyName.Trim();
        bool ten_ton_tai = await _kho_chuyen_khoa.kiem_tra_ten_ton_tai_async(ten_sach, ma_chuyen_khoa);
        if (ten_ton_tai)
        {
            throw new NghiepVuException("Tên chuyên khoa đã tồn tại.", StatusCodes.Status409Conflict);
        }

        chuyen_khoa.SpecialtyName = ten_sach;
        chuyen_khoa.Description = yeu_cau.Description?.Trim();
        chuyen_khoa.IsActive = yeu_cau.IsActive;
        chuyen_khoa.UpdatedAt = DateTime.UtcNow;

        await _kho_chuyen_khoa.luu_thay_doi_async();
        return chuyen_sang_dto(chuyen_khoa);
    }

    public async Task xoa_async(int ma_chuyen_khoa)
    {
        var chuyen_khoa = await _kho_chuyen_khoa.lay_theo_id_async(ma_chuyen_khoa)
            ?? throw new KhongTimThayException("Không tìm thấy chuyên khoa.");

        bool co_bac_si = await _kho_chuyen_khoa.kiem_tra_co_bac_si_async(ma_chuyen_khoa);
        if (co_bac_si)
        {
            chuyen_khoa.IsActive = false;
            chuyen_khoa.UpdatedAt = DateTime.UtcNow;
        }
        else
        {
            await _kho_chuyen_khoa.xoa_async(chuyen_khoa);
        }

        await _kho_chuyen_khoa.luu_thay_doi_async();
    }

    private static SpecialtyDto chuyen_sang_dto(Specialty chuyen_khoa)
    {
        return new SpecialtyDto
        {
            SpecialtyId = chuyen_khoa.SpecialtyId,
            SpecialtyName = chuyen_khoa.SpecialtyName,
            Description = chuyen_khoa.Description,
            IsActive = chuyen_khoa.IsActive,
            DoctorCount = chuyen_khoa.Doctors.Count(d => d.IsActive)
        };
    }
}
