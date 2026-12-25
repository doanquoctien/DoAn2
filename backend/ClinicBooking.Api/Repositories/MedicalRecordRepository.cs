using ClinicBooking.Api.Data;
using ClinicBooking.Api.Models.Entities;
using ClinicBooking.Api.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace ClinicBooking.Api.Repositories;

public class MedicalRecordRepository : IMedicalRecordRepository
{
    private readonly ClinicDbContext _ngu_canh;

    public MedicalRecordRepository(ClinicDbContext ngu_canh)
    {
        _ngu_canh = ngu_canh;
    }

    public async Task<MedicalRecord?> lay_theo_lich_hen_async(int ma_lich_hen)
    {
        return await _ngu_canh.MedicalRecords
            .Include(m => m.Appointment).ThenInclude(a => a.Patient).ThenInclude(p => p.User)
            .Include(m => m.Appointment).ThenInclude(a => a.FamilyMember)
            .Include(m => m.Appointment).ThenInclude(a => a.Schedule)
            .Include(m => m.Appointment).ThenInclude(a => a.Doctor).ThenInclude(d => d.User)
            .Include(m => m.Appointment).ThenInclude(a => a.Doctor).ThenInclude(d => d.Specialty)
            .FirstOrDefaultAsync(m => m.AppointmentId == ma_lich_hen);
    }

    public async Task<IReadOnlyList<MedicalRecord>> lay_theo_benh_nhan_async(int ma_benh_nhan)
    {
        return await _ngu_canh.MedicalRecords
            .AsNoTracking()
            .Include(m => m.Appointment).ThenInclude(a => a.Patient).ThenInclude(p => p.User)
            .Include(m => m.Appointment).ThenInclude(a => a.FamilyMember)
            .Include(m => m.Appointment).ThenInclude(a => a.Schedule)
            .Include(m => m.Appointment).ThenInclude(a => a.Doctor).ThenInclude(d => d.User)
            .Include(m => m.Appointment).ThenInclude(a => a.Doctor).ThenInclude(d => d.Specialty)
            .Where(m => m.Appointment.PatientId == ma_benh_nhan)
            .OrderByDescending(m => m.Appointment.Schedule.WorkDate)
            .ThenByDescending(m => m.CreatedAt)
            .ToListAsync();
    }

    public async Task<IReadOnlyList<MedicalRecord>> lay_theo_bac_si_async(int ma_bac_si)
    {
        return await _ngu_canh.MedicalRecords
            .AsNoTracking()
            .Include(m => m.Appointment).ThenInclude(a => a.Patient).ThenInclude(p => p.User)
            .Include(m => m.Appointment).ThenInclude(a => a.FamilyMember)
            .Include(m => m.Appointment).ThenInclude(a => a.Schedule)
            .Include(m => m.Appointment).ThenInclude(a => a.Doctor).ThenInclude(d => d.User)
            .Include(m => m.Appointment).ThenInclude(a => a.Doctor).ThenInclude(d => d.Specialty)
            .Where(m => m.Appointment.DoctorId == ma_bac_si)
            .OrderByDescending(m => m.Appointment.Schedule.WorkDate)
            .ThenByDescending(m => m.CreatedAt)
            .ToListAsync();
    }

    public async Task them_async(MedicalRecord benh_an)
    {
        await _ngu_canh.MedicalRecords.AddAsync(benh_an);
    }

    public async Task luu_thay_doi_async()
    {
        await _ngu_canh.SaveChangesAsync();
    }
}
