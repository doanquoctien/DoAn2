using ClinicBooking.Api.Data;
using ClinicBooking.Api.Models.Entities;
using ClinicBooking.Api.Models.Enums;
using ClinicBooking.Api.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace ClinicBooking.Api.Repositories;

public class ScheduleRepository : IScheduleRepository
{
    private readonly ClinicDbContext _ngu_canh;

    public ScheduleRepository(ClinicDbContext ngu_canh)
    {
        _ngu_canh = ngu_canh;
    }

    public async Task<IReadOnlyList<Schedule>> lay_theo_bac_si_va_ngay_async(int ma_bac_si, DateOnly? ngay_lam)
    {
        var truy_van = _ngu_canh.Schedules
            .AsNoTracking()
            .Where(s => s.DoctorId == ma_bac_si);

        if (ngay_lam.HasValue)
        {
            truy_van = truy_van.Where(s => s.WorkDate == ngay_lam.Value);
        }

        return await truy_van
            .OrderBy(s => s.WorkDate)
            .ThenBy(s => s.StartTime)
            .ToListAsync();
    }

    public async Task<Schedule?> lay_theo_id_async(int ma_khung_gio)
    {
        return await _ngu_canh.Schedules
            .Include(s => s.Doctor)
                .ThenInclude(d => d.User)
            .Include(s => s.Doctor)
                .ThenInclude(d => d.Specialty)
            .FirstOrDefaultAsync(s => s.ScheduleId == ma_khung_gio);
    }

    public async Task<bool> kiem_tra_trung_gio_async(
        int ma_bac_si,
        DateOnly ngay_lam,
        TimeOnly gio_bat_dau,
        TimeOnly gio_ket_thuc,
        int? bo_qua_id = null)
    {
        return await _ngu_canh.Schedules.AnyAsync(s =>
            s.DoctorId == ma_bac_si &&
            s.WorkDate == ngay_lam &&
            (!bo_qua_id.HasValue || s.ScheduleId != bo_qua_id.Value) &&
            s.StartTime < gio_ket_thuc &&
            s.EndTime > gio_bat_dau);
    }

    public async Task<bool> kiem_tra_co_lich_hen_hoat_dong_async(int ma_khung_gio)
    {
        return await _ngu_canh.Appointments.AnyAsync(a =>
            a.ScheduleId == ma_khung_gio &&
            a.Status != AppointmentStatus.Cancelled);
    }

    public async Task them_async(Schedule khung_gio)
    {
        await _ngu_canh.Schedules.AddAsync(khung_gio);
    }

    public async Task them_nhieu_async(IEnumerable<Schedule> danh_sach_khung_gio)
    {
        await _ngu_canh.Schedules.AddRangeAsync(danh_sach_khung_gio);
    }

    public Task xoa_async(Schedule khung_gio)
    {
        _ngu_canh.Schedules.Remove(khung_gio);
        return Task.CompletedTask;
    }

    public async Task luu_thay_doi_async()
    {
        await _ngu_canh.SaveChangesAsync();
    }
}
