using ClinicBooking.Api.Data;
using ClinicBooking.Api.Models.Entities;
using ClinicBooking.Api.Models.Enums;
using ClinicBooking.Api.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;

namespace ClinicBooking.Api.Repositories;

public class AppointmentRepository : IAppointmentRepository
{
    private readonly ClinicDbContext _ngu_canh;

    public AppointmentRepository(ClinicDbContext ngu_canh)
    {
        _ngu_canh = ngu_canh;
    }

    public async Task<IDbContextTransaction> bat_dau_giao_dich_async()
    {
        return await _ngu_canh.Database.BeginTransactionAsync();
    }

    public async Task<Appointment?> lay_theo_id_async(int ma_lich_hen)
    {
        return await _ngu_canh.Appointments
            .Include(a => a.Patient).ThenInclude(p => p.User)
            .Include(a => a.FamilyMember)
            .Include(a => a.Schedule)
            .Include(a => a.Doctor).ThenInclude(d => d.User)
            .Include(a => a.Doctor).ThenInclude(d => d.Specialty)
            .Include(a => a.MedicalRecord)
            .Include(a => a.Review)
            .Include(a => a.Invoice).ThenInclude(i => i!.Payments)
            .Include(a => a.AuditLogs)
            .FirstOrDefaultAsync(a => a.AppointmentId == ma_lich_hen);
    }

    public async Task<Appointment?> lay_theo_ma_qr_hoac_ma_hen_async(string ma_tra_cuu)
    {
        string ma_sach = ma_tra_cuu.Trim();
        return await _ngu_canh.Appointments
            .Include(a => a.Patient).ThenInclude(p => p.User)
            .Include(a => a.FamilyMember)
            .Include(a => a.Schedule)
            .Include(a => a.Doctor).ThenInclude(d => d.User)
            .Include(a => a.Doctor).ThenInclude(d => d.Specialty)
            .Include(a => a.MedicalRecord)
            .Include(a => a.Review)
            .Include(a => a.Invoice).ThenInclude(i => i!.Payments)
            .Include(a => a.AuditLogs)
            .FirstOrDefaultAsync(a => a.QRCode == ma_sach || a.AppointmentCode == ma_sach);
    }

    public async Task<IReadOnlyList<Appointment>> lay_theo_benh_nhan_async(int ma_benh_nhan)
    {
        return await _ngu_canh.Appointments
            .AsNoTracking()
            .Include(a => a.Patient).ThenInclude(p => p.User)
            .Include(a => a.FamilyMember)
            .Include(a => a.Schedule)
            .Include(a => a.Doctor).ThenInclude(d => d.User)
            .Include(a => a.Doctor).ThenInclude(d => d.Specialty)
            .Include(a => a.MedicalRecord)
            .Include(a => a.Review)
            .Include(a => a.Invoice).ThenInclude(i => i!.Payments)
            .Include(a => a.AuditLogs)
            .Where(a => a.PatientId == ma_benh_nhan)
            .OrderByDescending(a => a.Schedule.WorkDate)
            .ThenByDescending(a => a.Schedule.StartTime)
            .ToListAsync();
    }

    public async Task<IReadOnlyList<Appointment>> lay_theo_bac_si_async(int ma_bac_si, DateOnly? ngay_kham)
    {
        var truy_van = _ngu_canh.Appointments
            .AsNoTracking()
            .Include(a => a.Patient).ThenInclude(p => p.User)
            .Include(a => a.FamilyMember)
            .Include(a => a.Schedule)
            .Include(a => a.Doctor).ThenInclude(d => d.User)
            .Include(a => a.Doctor).ThenInclude(d => d.Specialty)
            .Include(a => a.MedicalRecord)
            .Include(a => a.Review)
            .Include(a => a.Invoice).ThenInclude(i => i!.Payments)
            .Include(a => a.AuditLogs)
            .Where(a => a.DoctorId == ma_bac_si);

        if (ngay_kham.HasValue)
        {
            truy_van = truy_van.Where(a => a.Schedule.WorkDate == ngay_kham.Value);
        }

        return await truy_van
            .OrderBy(a => a.Schedule.WorkDate)
            .ThenBy(a => a.Schedule.StartTime)
            .ToListAsync();
    }

    public async Task<IReadOnlyList<Appointment>> lay_tat_ca_async(DateOnly? ngay_kham, string? trang_thai)
    {
        var truy_van = _ngu_canh.Appointments
            .AsNoTracking()
            .Include(a => a.Patient).ThenInclude(p => p.User)
            .Include(a => a.FamilyMember)
            .Include(a => a.Schedule)
            .Include(a => a.Doctor).ThenInclude(d => d.User)
            .Include(a => a.Doctor).ThenInclude(d => d.Specialty)
            .Include(a => a.MedicalRecord)
            .Include(a => a.Review)
            .Include(a => a.Invoice).ThenInclude(i => i!.Payments)
            .Include(a => a.AuditLogs)
            .AsQueryable();

        if (ngay_kham.HasValue)
        {
            truy_van = truy_van.Where(a => a.Schedule.WorkDate == ngay_kham.Value);
        }

        if (!string.IsNullOrWhiteSpace(trang_thai) && Enum.TryParse<AppointmentStatus>(trang_thai, true, out var trang_thai_enum))
        {
            truy_van = truy_van.Where(a => a.Status == trang_thai_enum);
        }

        return await truy_van
            .OrderByDescending(a => a.Schedule.WorkDate)
            .ThenByDescending(a => a.CreatedAt)
            .ToListAsync();
    }

    public async Task<int> dem_so_lich_hen_trong_ngay_async(DateOnly ngay_kham)
    {
        return await _ngu_canh.Appointments
            .Include(a => a.Schedule)
            .CountAsync(a => a.Schedule.WorkDate == ngay_kham);
    }

    public async Task<int> lay_so_thu_tu_tiep_theo_async(int ma_bac_si, DateOnly ngay_kham)
    {
        int? lon_nhat = await _ngu_canh.Appointments
            .Include(a => a.Schedule)
            .Where(a => a.DoctorId == ma_bac_si && a.Schedule.WorkDate == ngay_kham && a.QueueNumber != null)
            .MaxAsync(a => (int?)a.QueueNumber);

        return (lon_nhat ?? 0) + 1;
    }

    public async Task<bool> kiem_tra_trung_khung_gio_async(
        int ma_benh_nhan,
        int? ma_nguoi_than,
        DateOnly ngay_lam,
        TimeOnly gio_bat_dau,
        TimeOnly gio_ket_thuc,
        int? ma_lich_bo_qua = null)
    {
        return await _ngu_canh.Appointments
            .Include(a => a.Schedule)
            .AnyAsync(a =>
                a.PatientId == ma_benh_nhan &&
                a.FamilyMemberId == ma_nguoi_than &&
                (!ma_lich_bo_qua.HasValue || a.AppointmentId != ma_lich_bo_qua.Value) &&
                a.Status != AppointmentStatus.Cancelled &&
                a.Status != AppointmentStatus.NoShow &&
                a.Status != AppointmentStatus.Expired &&
                a.Schedule.WorkDate == ngay_lam &&
                a.Schedule.StartTime < gio_ket_thuc &&
                a.Schedule.EndTime > gio_bat_dau);
    }

    public async Task<FamilyMember?> lay_nguoi_than_cua_benh_nhan_async(int ma_nguoi_than, int ma_benh_nhan)
    {
        return await _ngu_canh.FamilyMembers
            .AsNoTracking()
            .FirstOrDefaultAsync(f => f.FamilyMemberId == ma_nguoi_than && f.PatientId == ma_benh_nhan && f.IsActive);
    }

    public async Task them_nhat_ky_async(AppointmentAuditLog nhat_ky)
    {
        await _ngu_canh.AppointmentAuditLogs.AddAsync(nhat_ky);
    }

    public async Task<IReadOnlyList<AppointmentAuditLog>> lay_nhat_ky_lich_hen_async(int ma_lich_hen)
    {
        return await _ngu_canh.AppointmentAuditLogs
            .AsNoTracking()
            .Where(l => l.AppointmentId == ma_lich_hen)
            .OrderBy(l => l.CreatedAt)
            .ToListAsync();
    }

    public async Task<IReadOnlyList<Appointment>> lay_hang_doi_bac_si_async(int ma_bac_si, DateOnly ngay_kham)
    {
        return await _ngu_canh.Appointments
            .AsNoTracking()
            .Include(a => a.Patient).ThenInclude(p => p.User)
            .Include(a => a.FamilyMember)
            .Include(a => a.Schedule)
            .Where(a => a.DoctorId == ma_bac_si
                && a.Schedule.WorkDate == ngay_kham
                && (a.Status == AppointmentStatus.CheckedIn || a.Status == AppointmentStatus.Completed))
            .OrderBy(a => a.QueueNumber ?? int.MaxValue)
            .ThenBy(a => a.CheckedInAt ?? a.CreatedAt)
            .ToListAsync();
    }

    public async Task<IReadOnlyList<MedicalRecord>> lay_lich_tai_kham_sap_toi_async(int ma_benh_nhan, DateOnly tu_ngay, DateOnly den_ngay)
    {
        return await _ngu_canh.MedicalRecords
            .AsNoTracking()
            .Include(m => m.Appointment).ThenInclude(a => a.Doctor).ThenInclude(d => d.User)
            .Include(m => m.Appointment).ThenInclude(a => a.Doctor).ThenInclude(d => d.Specialty)
            .Where(m => m.Appointment.PatientId == ma_benh_nhan
                && m.FollowUpDate != null
                && m.FollowUpDate >= tu_ngay
                && m.FollowUpDate <= den_ngay)
            .OrderBy(m => m.FollowUpDate)
            .ToListAsync();
    }

    public async Task them_async(Appointment lich_hen)
    {
        await _ngu_canh.Appointments.AddAsync(lich_hen);
    }

    public async Task luu_thay_doi_async()
    {
        await _ngu_canh.SaveChangesAsync();
    }
}