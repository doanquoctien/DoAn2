using ClinicBooking.Api.Data;
using ClinicBooking.Api.Helpers;
using ClinicBooking.Api.Models.Dtos;
using ClinicBooking.Api.Models.Entities;
using ClinicBooking.Api.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace ClinicBooking.Api.Repositories;

public class DoctorRepository : IDoctorRepository
{
    private readonly ClinicDbContext _ngu_canh;

    public DoctorRepository(ClinicDbContext ngu_canh)
    {
        _ngu_canh = ngu_canh;
    }

    public async Task<(IReadOnlyList<Doctor> danh_sach, int tong_so)> tim_kiem_phan_trang_async(DoctorFilterQuery bo_loc)
    {
        var truy_van = _ngu_canh.Doctors
            .AsNoTracking()
            .Include(d => d.User)
            .Include(d => d.Specialty)
            .Include(d => d.Reviews)
            .AsQueryable();

        if (!bo_loc.IncludeInactive)
        {
            truy_van = truy_van.Where(d => d.IsActive && d.User.IsActive);
        }

        if (!string.IsNullOrWhiteSpace(bo_loc.Keyword))
        {
            string tu_khoa = bo_loc.Keyword.Trim();
            string tu_khoa_thuong = tu_khoa.ToLower();
            var cac_chuyen_khoa_theo_benh = ChuyenKhoaYTeHelper.tim_chuyen_khoa_theo_tu_khoa_benh(tu_khoa);

            truy_van = truy_van.Where(d =>
                d.User.FullName.ToLower().Contains(tu_khoa_thuong) ||
                d.Specialty.SpecialtyName.ToLower().Contains(tu_khoa_thuong) ||
                (d.Title != null && d.Title.ToLower().Contains(tu_khoa_thuong)) ||
                (d.Bio != null && d.Bio.ToLower().Contains(tu_khoa_thuong)) ||
                (d.Specialty.Description != null && d.Specialty.Description.ToLower().Contains(tu_khoa_thuong)) ||
                (cac_chuyen_khoa_theo_benh.Count > 0 && cac_chuyen_khoa_theo_benh.Contains(d.Specialty.SpecialtyName)));
        }

        if (bo_loc.SpecialtyId.HasValue)
        {
            truy_van = truy_van.Where(d => d.SpecialtyId == bo_loc.SpecialtyId.Value);
        }

        if (bo_loc.MinFee.HasValue)
        {
            truy_van = truy_van.Where(d => d.ConsultationFee >= bo_loc.MinFee.Value);
        }

        if (bo_loc.MaxFee.HasValue)
        {
            truy_van = truy_van.Where(d => d.ConsultationFee <= bo_loc.MaxFee.Value);
        }

        int trang = bo_loc.Page < 1 ? 1 : bo_loc.Page;
        int kich_thuoc = bo_loc.PageSize is < 1 or > 100 ? 10 : bo_loc.PageSize;
        string kieu_sap_xep = (bo_loc.SortBy ?? "name").Trim().ToLowerInvariant();

        if (kieu_sap_xep == "rating_desc")
        {
            var tat_ca = await truy_van.ToListAsync();
            int tong = tat_ca.Count;
            var ket_qua_sap_xep = tat_ca
                .OrderByDescending(d => d.Reviews.Count > 0 ? d.Reviews.Average(r => r.Rating) : 0)
                .ThenByDescending(d => d.Reviews.Count)
                .ThenBy(d => d.User.FullName)
                .Skip((trang - 1) * kich_thuoc)
                .Take(kich_thuoc)
                .ToList();
            return (ket_qua_sap_xep, tong);
        }

        int tong_so = await truy_van.CountAsync();
        IOrderedQueryable<Doctor> truy_van_sap_xep = kieu_sap_xep switch
        {
            "fee_asc" => truy_van.OrderBy(d => d.ConsultationFee).ThenBy(d => d.User.FullName),
            "fee_desc" => truy_van.OrderByDescending(d => d.ConsultationFee).ThenBy(d => d.User.FullName),
            "experience_desc" => truy_van.OrderByDescending(d => d.ExperienceYears).ThenBy(d => d.User.FullName),
            _ => truy_van.OrderBy(d => d.User.FullName)
        };

        var danh_sach = await truy_van_sap_xep
            .Skip((trang - 1) * kich_thuoc)
            .Take(kich_thuoc)
            .ToListAsync();

        return (danh_sach, tong_so);
    }

    public async Task<Doctor?> lay_theo_id_async(int ma_bac_si)
    {
        return await _ngu_canh.Doctors
            .Include(d => d.User)
            .Include(d => d.Specialty)
            .Include(d => d.Reviews)
            .FirstOrDefaultAsync(d => d.DoctorId == ma_bac_si);
    }

    public async Task<Doctor?> lay_theo_ma_nguoi_dung_async(int ma_nguoi_dung)
    {
        return await _ngu_canh.Doctors
            .Include(d => d.User)
            .Include(d => d.Specialty)
            .Include(d => d.Reviews)
            .FirstOrDefaultAsync(d => d.UserId == ma_nguoi_dung);
    }

    public async Task them_async(Doctor bac_si)
    {
        await _ngu_canh.Doctors.AddAsync(bac_si);
    }

    public async Task<bool> kiem_tra_co_lich_hen_async(int ma_bac_si, int ma_nguoi_dung)
    {
        return await _ngu_canh.Appointments.AnyAsync(a =>
            a.DoctorId == ma_bac_si || a.PatientId == ma_nguoi_dung);
    }

    public async Task xoa_async(Doctor bac_si)
    {
        var danh_sach_ca = await _ngu_canh.Schedules
            .Where(s => s.DoctorId == bac_si.DoctorId)
            .ToListAsync();
        if (danh_sach_ca.Count > 0)
        {
            _ngu_canh.Schedules.RemoveRange(danh_sach_ca);
        }

        var danh_sach_mau = await _ngu_canh.ScheduleTemplates
            .Where(m => m.DoctorId == bac_si.DoctorId)
            .ToListAsync();
        if (danh_sach_mau.Count > 0)
        {
            _ngu_canh.ScheduleTemplates.RemoveRange(danh_sach_mau);
        }

        _ngu_canh.Doctors.Remove(bac_si);

        var nhan_vien = await _ngu_canh.Staffs.FirstOrDefaultAsync(s => s.StaffId == bac_si.UserId);
        if (nhan_vien != null)
        {
            _ngu_canh.Staffs.Remove(nhan_vien);
        }

        _ngu_canh.Users.Remove(bac_si.User);
    }

    public async Task luu_thay_doi_async()
    {
        await _ngu_canh.SaveChangesAsync();
    }
}
