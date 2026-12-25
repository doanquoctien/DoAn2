using ClinicBooking.Api.Helpers;
using ClinicBooking.Api.Models.Entities;
using ClinicBooking.Api.Models.Enums;
using Microsoft.EntityFrameworkCore;

namespace ClinicBooking.Api.Data;

/// <summary>
/// Khoi tao du lieu mau ban dau cho moi truong phat trien khi CSDL con trong (18 bang).
/// </summary>
public static class DatabaseSeeder
{
    public static async Task khoi_tao_du_lieu_mau_async(IServiceProvider dich_vu)
    {
        using var pham_vi = dich_vu.CreateScope();
        var ngu_canh = pham_vi.ServiceProvider.GetRequiredService<ClinicDbContext>();

        if (!ngu_canh.Database.IsSqlServer() && !ngu_canh.Database.IsNpgsql())
        {
            return;
        }

        if (!await ngu_canh.SystemConfigs.AnyAsync())
        {
            ngu_canh.SystemConfigs.AddRange(
                new SystemConfig { ConfigKey = "BR01_THOI_LUONG_CA", ConfigValue = "30", Description = "Thời lượng mỗi ca khám (phút)" },
                new SystemConfig { ConfigKey = "BR02_HAN_HUY_LICH_BN", ConfigValue = "2", Description = "Số giờ tối thiểu trước giờ khám bệnh nhân được tự hủy" },
                new SystemConfig { ConfigKey = "BR03_HAN_DOI_LICH_BN", ConfigValue = "4", Description = "Số giờ tối thiểu trước giờ khám bệnh nhân được tự dời lịch" },
                new SystemConfig { ConfigKey = "BR04_HAN_DE_XUAT_BS", ConfigValue = "12", Description = "Số giờ tối thiểu trước giờ khám bác sĩ gửi đề xuất dời/hủy" },
                new SystemConfig { ConfigKey = "BR05_HAN_XAC_NHAN_TAI_KHAM", ConfigValue = "48", Description = "Thời hạn bệnh nhân xác nhận lịch tái khám Pending (giờ)" },
                new SystemConfig { ConfigKey = "BR06_HAN_THANH_TOAN_ONLINE", ConfigValue = "15", Description = "Thời hạn hoàn tất thanh toán online sau khi đặt lịch (phút)" },
                new SystemConfig { ConfigKey = "BR07_HAN_CHECKIN_NOSHOW", ConfigValue = "30", Description = "Số phút quá giờ bắt đầu ca chưa check-in thì đánh dấu NoShow" },
                new SystemConfig { ConfigKey = "BR08_HAN_HOAN_TAC_CHECKIN", ConfigValue = "5", Description = "Thời hạn Lễ tân được hoàn tác tiếp đón (phút)" },
                new SystemConfig { ConfigKey = "BR09_MOC_NHAC_LICH", ConfigValue = "24,2", Description = "Các mốc gửi email nhắc lịch trước giờ khám (giờ)" },
                new SystemConfig { ConfigKey = "BR10_CHU_KY", ConfigValue = "5", Description = "Chu kỳ chạy Bộ định thời Hệ thống UC-16 (phút)" }
            );
            await ngu_canh.SaveChangesAsync();
        }

        if (await ngu_canh.Roles.AnyAsync())
        {
            return;
        }

        var vai_tro_benh_nhan = new Role { RoleName = "Patient", Description = "Bệnh nhân đặt lịch khám" };
        var vai_tro_le_tan = new Role { RoleName = "Receptionist", Description = "Lễ tân tiếp đón và thu phí tại quầy" };
        var vai_tro_bac_si = new Role { RoleName = "Doctor", Description = "Bác sĩ khám bệnh" };
        var vai_tro_quan_tri = new Role { RoleName = "Admin", Description = "Quản trị viên hệ thống" };
        ngu_canh.Roles.AddRange(vai_tro_benh_nhan, vai_tro_le_tan, vai_tro_bac_si, vai_tro_quan_tri);
        await ngu_canh.SaveChangesAsync();

        string mat_khau_bam = BCrypt.Net.BCrypt.HashPassword("Password@123");
        DateOnly hom_nay = ThoiGianHelper.lay_ngay_viet_nam_hien_tai();

        var quan_tri = new User
        {
            RoleId = vai_tro_quan_tri.RoleId,
            FullName = "Quản trị viên Hệ thống",
            Email = "admin@clinic.local",
            PasswordHash = mat_khau_bam,
            PhoneNumber = "0900000001",
            IsActive = true,
            Staff = new Staff
            {
                EmployeeCode = "NV0001",
                HireDate = hom_nay.AddYears(-1),
                Admin = new Admin
                {
                    PermissionLevel = "ToanQuyen",
                    ManagementScope = "HeThong",
                    AppointedDate = hom_nay.AddYears(-1)
                }
            }
        };

        var le_tan = new User
        {
            RoleId = vai_tro_le_tan.RoleId,
            FullName = "Lê Thị Mai (Lễ tân)",
            Email = "letan1@clinic.local",
            PasswordHash = mat_khau_bam,
            PhoneNumber = "0908111222",
            IsActive = true,
            Staff = new Staff
            {
                EmployeeCode = "NV0002",
                HireDate = hom_nay.AddMonths(-6),
                Receptionist = new Receptionist
                {
                    ReceptionDesk = "Quầy tiếp đón 01"
                }
            }
        };

        var benh_nhan_1 = new User
        {
            RoleId = vai_tro_benh_nhan.RoleId,
            FullName = "Nguyễn Văn An",
            Email = "benhnhan1@example.com",
            PasswordHash = mat_khau_bam,
            PhoneNumber = "0901112223",
            IsActive = true,
            Patient = new Patient
            {
                Gender = "Nam",
                Address = "Ninh Kiều, Cần Thơ",
                MedicalHistory = "Viêm dạ dày nhẹ"
            }
        };

        var benh_nhan_2 = new User
        {
            RoleId = vai_tro_benh_nhan.RoleId,
            FullName = "Trần Thị Bình",
            Email = "benhnhan2@example.com",
            PasswordHash = mat_khau_bam,
            PhoneNumber = "0904445556",
            IsActive = true,
            Patient = new Patient
            {
                Gender = "Nữ",
                Address = "Cái Răng, Cần Thơ"
            }
        };

        ngu_canh.Users.AddRange(quan_tri, le_tan, benh_nhan_1, benh_nhan_2);
        await ngu_canh.SaveChangesAsync();

        var danh_sach_chuyen_khoa = new List<Specialty>
        {
            new() { SpecialtyName = "Nội tổng quát", Description = "Khám và điều trị các bệnh lý nội khoa tổng quát." },
            new() { SpecialtyName = "Tim mạch", Description = "Chẩn đoán và điều trị bệnh lý tim mạch, huyết áp." },
            new() { SpecialtyName = "Nhi khoa", Description = "Chăm sóc sức khỏe toàn diện cho trẻ em." },
            new() { SpecialtyName = "Da liễu", Description = "Điều trị các bệnh về da, tóc và móng." },
            new() { SpecialtyName = "Tai Mũi Họng", Description = "Khám nội soi và điều trị bệnh lý tai mũi họng." }
        };
        ngu_canh.Specialties.AddRange(danh_sach_chuyen_khoa);
        await ngu_canh.SaveChangesAsync();

        var du_lieu_bac_si = new[]
        {
            ("BS. Lê Minh Tâm", "bs.tam@clinic.local", "0909888701", "NV0003", 0, "ThS.BS", "P.101", 200000m, 10, "Chuyên gia Nội tổng quát với hơn 10 năm kinh nghiệm."),
            ("BS. Phạm Hoàng Nam", "bs.nam@clinic.local", "0909888702", "NV0004", 1, "TS.BS", "P.202", 300000m, 14, "Phó trưởng khoa Tim mạch, chuyên điều trị tăng huyết áp."),
            ("BS. Nguyễn Thu Hà", "bs.ha@clinic.local", "0909888703", "NV0005", 2, "BS.CKI", "P.105", 180000m, 8, "Tận tâm chăm sóc sức khỏe trẻ sơ sinh và nhi đồng."),
            ("BS. Võ Ngọc Lan", "bs.lan@clinic.local", "0909888704", "NV0006", 3, "ThS.BS", "P.301", 220000m, 7, "Điều trị chuyên sâu các bệnh lý da liễu và dị ứng."),
            ("BS. Đặng Quốc Huy", "bs.huy@clinic.local", "0909888705", "NV0007", 4, "BS.CKII", "P.204", 250000m, 12, "Chuyên khoa Tai Mũi Họng, nội soi chẩn đoán chính xác.")
        };

        var danh_sach_bac_si = new List<Doctor>();
        foreach (var (ho_ten, email, sdt, ma_nv, chi_so_ck, hoc_vi, phong, gia, kinh_nghiem, mo_ta) in du_lieu_bac_si)
        {
            var tai_khoan = new User
            {
                RoleId = vai_tro_bac_si.RoleId,
                FullName = ho_ten,
                Email = email,
                PasswordHash = mat_khau_bam,
                PhoneNumber = sdt,
                IsActive = true,
                Staff = new Staff
                {
                    EmployeeCode = ma_nv,
                    HireDate = hom_nay.AddYears(-1)
                }
            };
            ngu_canh.Users.Add(tai_khoan);
            await ngu_canh.SaveChangesAsync();

            var bac_si = new Doctor
            {
                UserId = tai_khoan.UserId,
                SpecialtyId = danh_sach_chuyen_khoa[chi_so_ck].SpecialtyId,
                Title = hoc_vi,
                ClinicRoom = phong,
                ConsultationFee = gia,
                ExperienceYears = kinh_nghiem,
                Bio = mo_ta,
                IsActive = true
            };
            danh_sach_bac_si.Add(bac_si);
        }
        ngu_canh.Doctors.AddRange(danh_sach_bac_si);
        await ngu_canh.SaveChangesAsync();

        var danh_sach_ca = new List<Schedule>();
        foreach (var bs in danh_sach_bac_si)
        {
            for (int ngay_cong = 0; ngay_cong <= 5; ngay_cong++)
            {
                DateOnly ngay_lam = hom_nay.AddDays(ngay_cong);
                var gio_bat_dau = new TimeOnly(8, 0);
                for (int ca = 0; ca < 6; ca++)
                {
                    var gio_ket_thuc = gio_bat_dau.AddMinutes(30);
                    danh_sach_ca.Add(new Schedule
                    {
                        DoctorId = bs.DoctorId,
                        WorkDate = ngay_lam,
                        StartTime = gio_bat_dau,
                        EndTime = gio_ket_thuc,
                        DurationMinutes = 30,
                        StartDateTime = ngay_lam.ToDateTime(gio_bat_dau),
                        EndDateTime = ngay_lam.ToDateTime(gio_ket_thuc),
                        IsAvailable = true
                    });
                    gio_bat_dau = gio_ket_thuc;
                }
            }
        }
        ngu_canh.Schedules.AddRange(danh_sach_ca);
        await ngu_canh.SaveChangesAsync();

        var ca_mau = danh_sach_ca.First(c => c.WorkDate == hom_nay.AddDays(1));
        ca_mau.IsAvailable = false;
        var lich_hen_mau = new Appointment
        {
            AppointmentCode = $"APT-{ca_mau.WorkDate:yyyyMMdd}-001",
            PatientId = benh_nhan_1.UserId,
            ScheduleId = ca_mau.ScheduleId,
            DoctorId = ca_mau.DoctorId,
            Fee = danh_sach_bac_si[0].ConsultationFee,
            Status = AppointmentStatus.Confirmed,
            QRCode = QrHelper.sinh_ma_qr_ngau_nhien(),
            Symptom = "Khám sức khỏe định kỳ",
            Invoice = new Invoice
            {
                TotalAmount = danh_sach_bac_si[0].ConsultationFee,
                Status = InvoiceStatus.Unpaid
            }
        };
        ngu_canh.Appointments.Add(lich_hen_mau);
        await ngu_canh.SaveChangesAsync();
    }
}