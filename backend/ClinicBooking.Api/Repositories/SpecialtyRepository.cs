using ClinicBooking.Api.Data;
using ClinicBooking.Api.Models.Entities;
using ClinicBooking.Api.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace ClinicBooking.Api.Repositories;

public class SpecialtyRepository : ISpecialtyRepository
{
    private readonly ClinicDbContext _ngu_canh;

    public SpecialtyRepository(ClinicDbContext ngu_canh)
    {
        _ngu_canh = ngu_canh;
    }

    public async Task<IReadOnlyList<Specialty>> lay_tat_ca_async(bool chi_dang_hoat_dong = true)
    {
        var truy_van = _ngu_canh.Specialties
            .AsNoTracking()
            .Include(s => s.Doctors)
            .AsQueryable();

        if (chi_dang_hoat_dong)
        {
            truy_van = truy_van.Where(s => s.IsActive);
        }

        return await truy_van
            .OrderBy(s => s.SpecialtyName)
            .ToListAsync();
    }

    public async Task<Specialty?> lay_theo_id_async(int ma_chuyen_khoa)
    {
        return await _ngu_canh.Specialties
            .Include(s => s.Doctors)
            .FirstOrDefaultAsync(s => s.SpecialtyId == ma_chuyen_khoa);
    }

    public async Task<bool> kiem_tra_ten_ton_tai_async(string ten_chuyen_khoa, int? bo_qua_id = null)
    {
        return await _ngu_canh.Specialties.AnyAsync(s =>
            s.SpecialtyName == ten_chuyen_khoa &&
            (!bo_qua_id.HasValue || s.SpecialtyId != bo_qua_id.Value));
    }

    public async Task<bool> kiem_tra_co_bac_si_async(int ma_chuyen_khoa)
    {
        return await _ngu_canh.Doctors.AnyAsync(d => d.SpecialtyId == ma_chuyen_khoa);
    }

    public async Task them_async(Specialty chuyen_khoa)
    {
        await _ngu_canh.Specialties.AddAsync(chuyen_khoa);
    }

    public Task xoa_async(Specialty chuyen_khoa)
    {
        _ngu_canh.Specialties.Remove(chuyen_khoa);
        return Task.CompletedTask;
    }

    public async Task luu_thay_doi_async()
    {
        await _ngu_canh.SaveChangesAsync();
    }
}
