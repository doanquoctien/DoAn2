using ClinicBooking.Api.BackgroundJobs;
using ClinicBooking.Api.Helpers;
using ClinicBooking.Api.Models.Dtos;
using ClinicBooking.Api.Models.Entities;
using ClinicBooking.Api.Models.Enums;
using ClinicBooking.Api.Repositories.Interfaces;
using ClinicBooking.Api.Services.Interfaces;

namespace ClinicBooking.Api.Services;

public class AuthService : IAuthService
{
    private readonly IUserRepository _kho_nguoi_dung;
    private readonly JwtHelper _ho_tro_jwt;
    private readonly IEmailBackgroundQueue? _hang_doi_email;
    private readonly IDoctorRepository? _kho_bac_si;
    private readonly ISpecialtyRepository? _kho_chuyen_khoa;

    public AuthService(
        IUserRepository kho_nguoi_dung,
        JwtHelper ho_tro_jwt,
        IEmailBackgroundQueue? hang_doi_email = null,
        IDoctorRepository? kho_bac_si = null,
        ISpecialtyRepository? kho_chuyen_khoa = null)
    {
        _kho_nguoi_dung = kho_nguoi_dung;
        _ho_tro_jwt = ho_tro_jwt;
        _hang_doi_email = hang_doi_email;
        _kho_bac_si = kho_bac_si;
        _kho_chuyen_khoa = kho_chuyen_khoa;
    }

    public async Task<AuthResponse> dang_ky_async(RegisterRequest yeu_cau)
    {
        string so_dien_thoai_sach = yeu_cau.PhoneNumber.Trim();
        bool so_ton_tai = await _kho_nguoi_dung.kiem_tra_so_dien_thoai_async(so_dien_thoai_sach);
        if (so_ton_tai)
        {
            throw new NghiepVuException("Số điện thoại đã được sử dụng.", StatusCodes.Status409Conflict);
        }

        string? email_nhap = string.IsNullOrWhiteSpace(yeu_cau.Email)
            ? null
            : yeu_cau.Email.Trim().ToLowerInvariant();

        if (email_nhap != null)
        {
            bool email_ton_tai = await _kho_nguoi_dung.kiem_tra_email_ton_tai_async(email_nhap);
            if (email_ton_tai)
            {
                throw new NghiepVuException("Email đã được sử dụng.", StatusCodes.Status409Conflict);
            }
        }

        string email_chuan = email_nhap ?? $"{so_dien_thoai_sach}@phone.clinic.local";

        var vai_tro = await _kho_nguoi_dung.lay_vai_tro_theo_ten_async(UserRole.Patient.ToString())
            ?? throw new InvalidOperationException("Chưa khởi tạo vai trò Patient trong hệ thống.");

        DateTime luc_tao = DateTime.UtcNow;
        var nguoi_dung = new User
        {
            RoleId = vai_tro.RoleId,
            Role = vai_tro,
            FullName = yeu_cau.FullName.Trim(),
            Email = email_chuan,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(yeu_cau.Password),
            PhoneNumber = so_dien_thoai_sach,
            IsActive = true,
            CreatedAt = luc_tao,
            UpdatedAt = luc_tao,
            Patient = new Patient
            {
                Gender = yeu_cau.Gender?.Trim(),
                DateOfBirth = yeu_cau.DateOfBirth,
                Address = yeu_cau.Address?.Trim(),
                MedicalHistory = yeu_cau.MedicalHistory?.Trim(),
                CreatedAt = luc_tao,
                UpdatedAt = luc_tao
            }
        };

        await _kho_nguoi_dung.them_async(nguoi_dung);
        await _kho_nguoi_dung.luu_thay_doi_async();

        if (_hang_doi_email != null && !email_chuan.EndsWith("@phone.clinic.local"))
        {
            await _hang_doi_email.day_vao_hang_doi_async(new EmailThongBaoModel
            {
                LoaiEmail = "ChaoMung",
                EmailNguoiNhan = email_chuan,
                TenBenhNhan = nguoi_dung.FullName,
                MaLichHen = "WELCOME",
                TenBacSi = "Đội ngũ ClinicBooking",
                ChuyenKhoa = "Đa khoa",
                PhongKham = "Phòng khám Đa khoa ClinicBooking",
                NgayKham = ThoiGianHelper.lay_ngay_viet_nam_hien_tai(),
                GhiChuThem = "Tài khoản bệnh nhân của bạn đã được kích hoạt thành công. Chúc bạn nhiều sức khỏe!"
            });
        }

        var (token, het_han) = _ho_tro_jwt.tao_token_jwt(nguoi_dung);
        return new AuthResponse
        {
            AccessToken = token,
            ExpiresAt = het_han,
            User = chuyen_sang_dto(nguoi_dung)
        };
    }

    public async Task<AuthResponse> dang_nhap_async(LoginRequest yeu_cau)
    {
        string dinh_danh = yeu_cau.Email.Trim().ToLowerInvariant();
        var nguoi_dung = await _kho_nguoi_dung.lay_theo_dinh_danh_async(dinh_danh);

        if (nguoi_dung == null || !BCrypt.Net.BCrypt.Verify(yeu_cau.Password, nguoi_dung.PasswordHash))
        {
            throw new UnauthorizedAccessException("Email/Số điện thoại hoặc mật khẩu không đúng.");
        }

        if (!nguoi_dung.IsActive)
        {
            throw new KhongCoQuyenException("Tài khoản của bạn đã bị khóa.");
        }

        var (token, het_han) = _ho_tro_jwt.tao_token_jwt(nguoi_dung);
        return new AuthResponse
        {
            AccessToken = token,
            ExpiresAt = het_han,
            User = chuyen_sang_dto(nguoi_dung)
        };
    }

    public async Task<UserDto> lay_thong_tin_ca_nhan_async(int ma_nguoi_dung)
    {
        var nguoi_dung = await _kho_nguoi_dung.lay_theo_id_async(ma_nguoi_dung)
            ?? throw new KhongTimThayException("Không tìm thấy người dùng.");

        return chuyen_sang_dto(nguoi_dung);
    }

    public async Task<UserDto> cap_nhat_thong_tin_ca_nhan_async(int ma_nguoi_dung, UpdateProfileRequest yeu_cau)
    {
        var nguoi_dung = await _kho_nguoi_dung.lay_theo_id_async(ma_nguoi_dung)
            ?? throw new KhongTimThayException("Không tìm thấy người dùng.");

        if (!string.IsNullOrWhiteSpace(yeu_cau.Email))
        {
            string email_moi = yeu_cau.Email.Trim().ToLowerInvariant();
            if (email_moi != nguoi_dung.Email)
            {
                bool email_ton_tai = await _kho_nguoi_dung.kiem_tra_email_ton_tai_async(email_moi);
                if (email_ton_tai)
                {
                    throw new NghiepVuException("Email đã được sử dụng.", StatusCodes.Status409Conflict);
                }
                nguoi_dung.Email = email_moi;
            }
        }

        if (!string.IsNullOrWhiteSpace(yeu_cau.PhoneNumber))
        {
            string so_moi = yeu_cau.PhoneNumber.Trim();
            if (so_moi != nguoi_dung.PhoneNumber)
            {
                bool so_ton_tai = await _kho_nguoi_dung.kiem_tra_so_dien_thoai_async(so_moi);
                if (so_ton_tai)
                {
                    throw new NghiepVuException("Số điện thoại đã được sử dụng.", StatusCodes.Status409Conflict);
                }
                nguoi_dung.PhoneNumber = so_moi;
            }
        }

        nguoi_dung.FullName = yeu_cau.FullName.Trim();
        nguoi_dung.UpdatedAt = DateTime.UtcNow;

        if (nguoi_dung.Role.RoleName == UserRole.Patient.ToString())
        {
            nguoi_dung.Patient ??= new Patient
            {
                PatientId = nguoi_dung.UserId,
                CreatedAt = DateTime.UtcNow
            };
            nguoi_dung.Patient.Gender = yeu_cau.Gender?.Trim();
            nguoi_dung.Patient.DateOfBirth = yeu_cau.DateOfBirth;
            nguoi_dung.Patient.Address = yeu_cau.Address?.Trim();
            nguoi_dung.Patient.MedicalHistory = yeu_cau.MedicalHistory?.Trim();
            nguoi_dung.Patient.UpdatedAt = DateTime.UtcNow;
        }

        await _kho_nguoi_dung.luu_thay_doi_async();
        return chuyen_sang_dto(nguoi_dung);
    }

    public async Task<IReadOnlyList<UserDto>> lay_danh_sach_nguoi_dung_async(string? tu_khoa, string? vai_tro)
    {
        var danh_sach = await _kho_nguoi_dung.lay_tat_ca_async(tu_khoa, vai_tro);
        return danh_sach.Select(chuyen_sang_dto).ToList();
    }

    public async Task<UserDto> cap_nhat_trang_thai_nguoi_dung_async(int ma_nguoi_dung, bool dang_hoat_dong, int? ma_quan_tri_hien_tai = null)
    {
        if (ma_quan_tri_hien_tai.HasValue && ma_quan_tri_hien_tai.Value == ma_nguoi_dung && !dang_hoat_dong)
        {
            throw new NghiepVuException("Không thể tự khóa tài khoản Quản trị viên đang đăng nhập.");
        }

        var nguoi_dung = await _kho_nguoi_dung.lay_theo_id_async(ma_nguoi_dung)
            ?? throw new KhongTimThayException("Không tìm thấy người dùng.");

        nguoi_dung.IsActive = dang_hoat_dong;
        nguoi_dung.UpdatedAt = DateTime.UtcNow;
        await _kho_nguoi_dung.luu_thay_doi_async();

        return chuyen_sang_dto(nguoi_dung);
    }

    public async Task<UserDto> tao_nhan_vien_async(CreateStaffRequest yeu_cau)
    {
        if (!Enum.TryParse<UserRole>(yeu_cau.Role, true, out var vai_tro_enum)
            || vai_tro_enum == UserRole.Patient)
        {
            throw new NghiepVuException("Vai trò nhân viên không hợp lệ (chỉ hỗ trợ Receptionist, Doctor, Admin).");
        }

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

        var vai_tro = await _kho_nguoi_dung.lay_vai_tro_theo_ten_async(vai_tro_enum.ToString())
            ?? throw new InvalidOperationException($"Chưa khởi tạo vai trò {vai_tro_enum}.");

        DateTime luc_tao = DateTime.UtcNow;
        DateOnly hom_nay = ThoiGianHelper.lay_ngay_viet_nam_hien_tai();
        string ma_nv = $"NV{DateTime.UtcNow:yyMMddHHmm}{Random.Shared.Next(10, 99)}";

        var nhan_vien = new Staff
        {
            EmployeeCode = ma_nv,
            HireDate = hom_nay,
            CreatedAt = luc_tao,
            UpdatedAt = luc_tao
        };

        if (vai_tro_enum == UserRole.Admin)
        {
            nhan_vien.Admin = new Admin
            {
                PermissionLevel = "ToanQuyen",
                ManagementScope = "HeThong",
                AppointedDate = hom_nay,
                CreatedAt = luc_tao,
                UpdatedAt = luc_tao
            };
        }
        else if (vai_tro_enum == UserRole.Receptionist)
        {
            nhan_vien.Receptionist = new Receptionist
            {
                ReceptionDesk = string.IsNullOrWhiteSpace(yeu_cau.ReceptionDesk) ? "Quầy tiếp đón 01" : yeu_cau.ReceptionDesk.Trim(),
                CreatedAt = luc_tao,
                UpdatedAt = luc_tao
            };
        }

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
            Staff = nhan_vien
        };

        await _kho_nguoi_dung.them_async(nguoi_dung);
        await _kho_nguoi_dung.luu_thay_doi_async();

        if (vai_tro_enum == UserRole.Doctor && _kho_bac_si != null && _kho_chuyen_khoa != null)
        {
            int ma_ck = yeu_cau.SpecialtyId ?? (await _kho_chuyen_khoa.lay_tat_ca_async(true)).FirstOrDefault()?.SpecialtyId
                ?? throw new NghiepVuException("Chưa có chuyên khoa hoạt động để gán cho bác sĩ.");

            var bac_si = new Doctor
            {
                UserId = nguoi_dung.UserId,
                SpecialtyId = ma_ck,
                Title = yeu_cau.Title?.Trim() ?? "BS.",
                ClinicRoom = yeu_cau.ClinicRoom?.Trim() ?? "P.101",
                ConsultationFee = yeu_cau.ConsultationFee ?? 200000m,
                ExperienceYears = yeu_cau.ExperienceYears ?? 1,
                IsActive = true,
                CreatedAt = luc_tao,
                UpdatedAt = luc_tao
            };
            await _kho_bac_si.them_async(bac_si);
            await _kho_bac_si.luu_thay_doi_async();
            nguoi_dung.Doctor = bac_si;
        }

        return chuyen_sang_dto(nguoi_dung);
    }

    private static UserDto chuyen_sang_dto(User nguoi_dung)
    {
        string email_hien_thi = nguoi_dung.Email.EndsWith("@phone.clinic.local", StringComparison.OrdinalIgnoreCase)
            ? string.Empty
            : nguoi_dung.Email;

        return new UserDto
        {
            UserId = nguoi_dung.UserId,
            FullName = nguoi_dung.FullName,
            Email = email_hien_thi,
            PhoneNumber = nguoi_dung.PhoneNumber,
            Gender = nguoi_dung.Patient?.Gender,
            DateOfBirth = nguoi_dung.Patient?.DateOfBirth,
            Address = nguoi_dung.Patient?.Address,
            MedicalHistory = nguoi_dung.Patient?.MedicalHistory,
            Role = nguoi_dung.Role.RoleName,
            DoctorId = nguoi_dung.Doctor?.DoctorId,
            EmployeeCode = nguoi_dung.Staff?.EmployeeCode,
            ReceptionDesk = nguoi_dung.Staff?.Receptionist?.ReceptionDesk,
            IsActive = nguoi_dung.IsActive,
            CreatedAt = nguoi_dung.CreatedAt
        };
    }
}