using ClinicBooking.Api.Data;
using ClinicBooking.Api.Models.Entities;
using ClinicBooking.Api.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace ClinicBooking.Api.Repositories;

public class UserRepository : IUserRepository
{
    private readonly ClinicDbContext _ngu_canh;

    public UserRepository(ClinicDbContext ngu_canh)
    {
        _ngu_canh = ngu_canh;
    }

    public async Task<User?> lay_theo_id_async(int ma_nguoi_dung)
    {
        return await _ngu_canh.Users
            .Include(u => u.Role)
            .Include(u => u.Patient)
            .Include(u => u.Doctor)
            .Include(u => u.Staff).ThenInclude(s => s!.Admin)
            .Include(u => u.Staff).ThenInclude(s => s!.Receptionist)
            .FirstOrDefaultAsync(u => u.UserId == ma_nguoi_dung);
    }

    public async Task<User?> lay_theo_email_async(string email)
    {
        string email_thuong = email.Trim().ToLower();
        return await _ngu_canh.Users
            .Include(u => u.Role)
            .Include(u => u.Patient)
            .Include(u => u.Doctor)
            .Include(u => u.Staff).ThenInclude(s => s!.Admin)
            .Include(u => u.Staff).ThenInclude(s => s!.Receptionist)
            .FirstOrDefaultAsync(u => u.Email.ToLower() == email_thuong);
    }

    public async Task<User?> lay_theo_dinh_danh_async(string dinh_danh)
    {
        string dinh_danh_sach = dinh_danh.Trim();
        string dinh_danh_thuong = dinh_danh_sach.ToLower();
        return await _ngu_canh.Users
            .Include(u => u.Role)
            .Include(u => u.Patient)
            .Include(u => u.Doctor)
            .Include(u => u.Staff).ThenInclude(s => s!.Admin)
            .Include(u => u.Staff).ThenInclude(s => s!.Receptionist)
            .FirstOrDefaultAsync(u => u.Email.ToLower() == dinh_danh_thuong || u.PhoneNumber == dinh_danh_sach);
    }

    public async Task<Role?> lay_vai_tro_theo_ten_async(string ten_vai_tro)
    {
        return await _ngu_canh.Roles
            .FirstOrDefaultAsync(r => r.RoleName == ten_vai_tro);
    }

    public async Task<IReadOnlyList<User>> lay_tat_ca_async(string? tu_khoa, string? vai_tro)
    {
        var truy_van = _ngu_canh.Users
            .AsNoTracking()
            .Include(u => u.Role)
            .Include(u => u.Patient)
            .Include(u => u.Doctor)
            .Include(u => u.Staff).ThenInclude(s => s!.Admin)
            .Include(u => u.Staff).ThenInclude(s => s!.Receptionist)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(tu_khoa))
        {
            string tu_khoa_thuong = tu_khoa.Trim().ToLower();
            truy_van = truy_van.Where(u =>
                u.FullName.ToLower().Contains(tu_khoa_thuong) ||
                u.Email.ToLower().Contains(tu_khoa_thuong) ||
                (u.PhoneNumber != null && u.PhoneNumber.ToLower().Contains(tu_khoa_thuong)));
        }

        if (!string.IsNullOrWhiteSpace(vai_tro))
        {
            truy_van = truy_van.Where(u => u.Role.RoleName == vai_tro);
        }

        return await truy_van
            .OrderByDescending(u => u.CreatedAt)
            .ToListAsync();
    }

    public async Task<bool> kiem_tra_email_ton_tai_async(string email)
    {
        string email_thuong = email.Trim().ToLower();
        return await _ngu_canh.Users.AnyAsync(u => u.Email.ToLower() == email_thuong);
    }

    public async Task<bool> kiem_tra_so_dien_thoai_async(string so_dien_thoai)
    {
        return await _ngu_canh.Users.AnyAsync(u => u.PhoneNumber == so_dien_thoai);
    }

    public async Task them_async(User nguoi_dung)
    {
        await _ngu_canh.Users.AddAsync(nguoi_dung);
    }

    public async Task luu_thay_doi_async()
    {
        await _ngu_canh.SaveChangesAsync();
    }
}