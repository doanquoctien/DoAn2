using ClinicBooking.Api.Models.Entities;
using ClinicBooking.Api.Models.Enums;
using Microsoft.EntityFrameworkCore;

namespace ClinicBooking.Api.Data;

/// <summary>
/// DbContext chinh cua he thong ClinicBookingDb (18 bang vat ly theo Class Diagram moi).
/// </summary>
public class ClinicDbContext : DbContext
{
    public ClinicDbContext(DbContextOptions<ClinicDbContext> tuy_chon) : base(tuy_chon)
    {
    }

    public DbSet<Role> Roles => Set<Role>();
    public DbSet<User> Users => Set<User>();
    public DbSet<Patient> Patients => Set<Patient>();
    public DbSet<Staff> Staffs => Set<Staff>();
    public DbSet<Receptionist> Receptionists => Set<Receptionist>();
    public DbSet<Admin> Admins => Set<Admin>();
    public DbSet<Specialty> Specialties => Set<Specialty>();
    public DbSet<Doctor> Doctors => Set<Doctor>();
    public DbSet<SystemConfig> SystemConfigs => Set<SystemConfig>();
    public DbSet<ScheduleTemplate> ScheduleTemplates => Set<ScheduleTemplate>();
    public DbSet<Schedule> Schedules => Set<Schedule>();
    public DbSet<Appointment> Appointments => Set<Appointment>();
    public DbSet<MedicalRecord> MedicalRecords => Set<MedicalRecord>();
    public DbSet<FamilyMember> FamilyMembers => Set<FamilyMember>();
    public DbSet<DoctorReview> DoctorReviews => Set<DoctorReview>();
    public DbSet<AppointmentAuditLog> AppointmentAuditLogs => Set<AppointmentAuditLog>();
    public DbSet<Invoice> Invoices => Set<Invoice>();
    public DbSet<Payment> Payments => Set<Payment>();

    protected override void OnModelCreating(ModelBuilder bo_tao_mo_hinh)
    {
        base.OnModelCreating(bo_tao_mo_hinh);

        bool la_postgres = string.Equals(
            Database.ProviderName,
            "Npgsql.EntityFrameworkCore.PostgreSQL",
            StringComparison.OrdinalIgnoreCase);

        bo_tao_mo_hinh.Entity<Role>(thuc_the =>
        {
            thuc_the.ToTable("VaiTro");
            thuc_the.Property(r => r.RoleId).HasColumnName("MaVaiTro");
            thuc_the.Property(r => r.RoleName).HasColumnName("TenVaiTro");
            thuc_the.Property(r => r.Description).HasColumnName("MoTa");
            thuc_the.HasIndex(r => r.RoleName).IsUnique().HasDatabaseName("UX_VaiTro_TenVaiTro");
        });

        bo_tao_mo_hinh.Entity<User>(thuc_the =>
        {
            thuc_the.ToTable("NguoiDung");
            thuc_the.Property(u => u.UserId).HasColumnName("MaNguoiDung");
            thuc_the.Property(u => u.RoleId).HasColumnName("MaVaiTro");
            thuc_the.Property(u => u.FullName).HasColumnName("HoTen");
            thuc_the.Property(u => u.Email).HasColumnName("Email");
            thuc_the.Property(u => u.PasswordHash).HasColumnName("MatKhauMaHoa");
            thuc_the.Property(u => u.PhoneNumber).HasColumnName("SoDienThoai");
            thuc_the.Property(u => u.IsActive).HasColumnName("DangHoatDong");
            thuc_the.Property(u => u.CreatedAt).HasColumnName("NgayTao");
            thuc_the.Property(u => u.UpdatedAt).HasColumnName("NgayCapNhat");

            thuc_the.HasIndex(u => u.Email).IsUnique().HasDatabaseName("UX_NguoiDung_Email");
            thuc_the.HasIndex(u => u.PhoneNumber)
                .IsUnique()
                .HasFilter(la_postgres ? "\"SoDienThoai\" IS NOT NULL" : "SoDienThoai IS NOT NULL")
                .HasDatabaseName("UX_NguoiDung_SoDienThoai");

            thuc_the.HasOne(u => u.Role)
                .WithMany(r => r.Users)
                .HasForeignKey(u => u.RoleId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        bo_tao_mo_hinh.Entity<Patient>(thuc_the =>
        {
            thuc_the.ToTable("BenhNhan");
            thuc_the.HasKey(p => p.PatientId);
            thuc_the.Property(p => p.PatientId).HasColumnName("MaBenhNhan").ValueGeneratedNever();
            thuc_the.Property(p => p.Gender).HasColumnName("GioiTinh");
            thuc_the.Property(p => p.DateOfBirth).HasColumnName("NgaySinh");
            thuc_the.Property(p => p.Address).HasColumnName("DiaChi");
            thuc_the.Property(p => p.MedicalHistory).HasColumnName("TienSuBenh");
            thuc_the.Property(p => p.CreatedAt).HasColumnName("NgayTao");
            thuc_the.Property(p => p.UpdatedAt).HasColumnName("NgayCapNhat");

            thuc_the.HasOne(p => p.User)
                .WithOne(u => u.Patient)
                .HasForeignKey<Patient>(p => p.PatientId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        bo_tao_mo_hinh.Entity<Staff>(thuc_the =>
        {
            thuc_the.ToTable("NhanVien");
            thuc_the.HasKey(s => s.StaffId);
            thuc_the.Property(s => s.StaffId).HasColumnName("MaNguoiDung").ValueGeneratedNever();
            thuc_the.Property(s => s.EmployeeCode).HasColumnName("MaNhanVien");
            thuc_the.Property(s => s.HireDate).HasColumnName("NgayVaoLam");
            thuc_the.Property(s => s.CreatedAt).HasColumnName("NgayTao");
            thuc_the.Property(s => s.UpdatedAt).HasColumnName("NgayCapNhat");

            thuc_the.HasIndex(s => s.EmployeeCode).IsUnique().HasDatabaseName("UX_NhanVien_MaNhanVien");
            thuc_the.HasOne(s => s.User)
                .WithOne(u => u.Staff)
                .HasForeignKey<Staff>(s => s.StaffId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        bo_tao_mo_hinh.Entity<Receptionist>(thuc_the =>
        {
            thuc_the.ToTable("LeTan");
            thuc_the.HasKey(r => r.ReceptionistId);
            thuc_the.Property(r => r.ReceptionistId).HasColumnName("MaLeTan").ValueGeneratedNever();
            thuc_the.Property(r => r.ReceptionDesk).HasColumnName("QuayTiepDon");
            thuc_the.Property(r => r.CreatedAt).HasColumnName("NgayTao");
            thuc_the.Property(r => r.UpdatedAt).HasColumnName("NgayCapNhat");

            thuc_the.HasOne(r => r.Staff)
                .WithOne(s => s.Receptionist)
                .HasForeignKey<Receptionist>(r => r.ReceptionistId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        bo_tao_mo_hinh.Entity<Admin>(thuc_the =>
        {
            thuc_the.ToTable("QuanTriVien");
            thuc_the.HasKey(a => a.AdminId);
            thuc_the.Property(a => a.AdminId).HasColumnName("MaQuanTriVien").ValueGeneratedNever();
            thuc_the.Property(a => a.PermissionLevel).HasColumnName("CapQuyen");
            thuc_the.Property(a => a.ManagementScope).HasColumnName("PhamViQuanTri");
            thuc_the.Property(a => a.AppointedDate).HasColumnName("NgayBoNhiem");
            thuc_the.Property(a => a.CreatedAt).HasColumnName("NgayTao");
            thuc_the.Property(a => a.UpdatedAt).HasColumnName("NgayCapNhat");

            thuc_the.HasOne(a => a.Staff)
                .WithOne(s => s.Admin)
                .HasForeignKey<Admin>(a => a.AdminId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        bo_tao_mo_hinh.Entity<Specialty>(thuc_the =>
        {
            thuc_the.ToTable("ChuyenKhoa");
            thuc_the.Property(s => s.SpecialtyId).HasColumnName("MaChuyenKhoa");
            thuc_the.Property(s => s.SpecialtyName).HasColumnName("TenChuyenKhoa");
            thuc_the.Property(s => s.Description).HasColumnName("MoTa");
            thuc_the.Property(s => s.IsActive).HasColumnName("DangHoatDong");
            thuc_the.Property(s => s.CreatedAt).HasColumnName("NgayTao");
            thuc_the.Property(s => s.UpdatedAt).HasColumnName("NgayCapNhat");

            thuc_the.HasIndex(s => s.SpecialtyName).IsUnique().HasDatabaseName("UX_ChuyenKhoa_TenChuyenKhoa");
        });

        bo_tao_mo_hinh.Entity<Doctor>(thuc_the =>
        {
            thuc_the.ToTable("BacSi");
            thuc_the.Property(d => d.DoctorId).HasColumnName("MaBacSi");
            thuc_the.Property(d => d.UserId).HasColumnName("MaNguoiDung");
            thuc_the.Property(d => d.SpecialtyId).HasColumnName("MaChuyenKhoa");
            thuc_the.Property(d => d.Title).HasColumnName("HocViChucDanh");
            thuc_the.Property(d => d.ClinicRoom).HasColumnName("PhongKham");
            thuc_the.Property(d => d.ConsultationFee).HasColumnName("PhiKham").HasPrecision(18, 2);
            thuc_the.Property(d => d.ExperienceYears).HasColumnName("SoNamKinhNghiem");
            thuc_the.Property(d => d.AverageRating).HasColumnName("DiemDanhGiaTB").HasPrecision(3, 2);
            thuc_the.Property(d => d.Bio).HasColumnName("GioiThieu");
            thuc_the.Property(d => d.AvatarUrl).HasColumnName("DuongDanAnh");
            thuc_the.Property(d => d.IsActive).HasColumnName("DangHoatDong");
            thuc_the.Property(d => d.CreatedAt).HasColumnName("NgayTao");
            thuc_the.Property(d => d.UpdatedAt).HasColumnName("NgayCapNhat");

            thuc_the.HasIndex(d => d.UserId).IsUnique().HasDatabaseName("UX_BacSi_MaNguoiDung");
            thuc_the.HasOne(d => d.User)
                .WithOne(u => u.Doctor)
                .HasForeignKey<Doctor>(d => d.UserId)
                .OnDelete(DeleteBehavior.Restrict);
            thuc_the.HasOne(d => d.Specialty)
                .WithMany(s => s.Doctors)
                .HasForeignKey(d => d.SpecialtyId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        bo_tao_mo_hinh.Entity<SystemConfig>(thuc_the =>
        {
            thuc_the.ToTable("CauHinhHeThong");
            thuc_the.HasKey(c => c.ConfigKey);
            thuc_the.Property(c => c.ConfigKey).HasColumnName("MaThamSo");
            thuc_the.Property(c => c.ConfigValue).HasColumnName("GiaTri");
            thuc_the.Property(c => c.Description).HasColumnName("MoTa");
            thuc_the.Property(c => c.UpdatedAt).HasColumnName("NgayCapNhat");
        });

        bo_tao_mo_hinh.Entity<ScheduleTemplate>(thuc_the =>
        {
            thuc_the.ToTable("MauLichDinhKy");
            thuc_the.Property(m => m.TemplateId).HasColumnName("MaMauLich");
            thuc_the.Property(m => m.DoctorId).HasColumnName("MaBacSi");
            thuc_the.Property(m => m.RequestType).HasColumnName("LoaiDangKy");
            thuc_the.Property(m => m.DayOfWeekNumber).HasColumnName("ThuTrongTuan");
            thuc_the.Property(m => m.StartTime).HasColumnName("GioBatDau");
            thuc_the.Property(m => m.EndTime).HasColumnName("GioKetThuc");
            thuc_the.Property(m => m.SlotDurationMinutes).HasColumnName("ThoiLuongPhut");
            thuc_the.Property(m => m.IsActive).HasColumnName("DangApDung");
            thuc_the.Property(m => m.Notes).HasColumnName("GhiChu");
            thuc_the.Property(m => m.CreatedAt).HasColumnName("NgayTao");
            thuc_the.Property(m => m.UpdatedAt).HasColumnName("NgayCapNhat");

            thuc_the.HasOne(m => m.Doctor)
                .WithMany(d => d.ScheduleTemplates)
                .HasForeignKey(m => m.DoctorId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        bo_tao_mo_hinh.Entity<Schedule>(thuc_the =>
        {
            thuc_the.ToTable("CaLamViec");
            thuc_the.Property(s => s.ScheduleId).HasColumnName("MaCaLamViec");
            thuc_the.Property(s => s.DoctorId).HasColumnName("MaBacSi");
            thuc_the.Property(s => s.TemplateId).HasColumnName("MaMauLich");
            thuc_the.Property(s => s.WorkDate).HasColumnName("NgayLamViec");
            thuc_the.Property(s => s.StartTime).HasColumnName("GioBatDau");
            thuc_the.Property(s => s.EndTime).HasColumnName("GioKetThuc");
            thuc_the.Property(s => s.DurationMinutes).HasColumnName("ThoiLuongPhut");
            thuc_the.Property(s => s.StartDateTime).HasColumnName("ThoiDiemBatDau");
            thuc_the.Property(s => s.EndDateTime).HasColumnName("ThoiDiemKetThuc");
            thuc_the.Property(s => s.IsAvailable).HasColumnName("ConTrong");
            thuc_the.Property(s => s.CreatedAt).HasColumnName("NgayTao");
            thuc_the.Property(s => s.UpdatedAt).HasColumnName("NgayCapNhat");

            thuc_the.HasIndex(s => new { s.DoctorId, s.WorkDate, s.StartTime })
                .IsUnique()
                .HasDatabaseName("UX_CaLamViec_BacSi_Ngay_GioBatDau");
            thuc_the.HasOne(s => s.Doctor)
                .WithMany(d => d.Schedules)
                .HasForeignKey(s => s.DoctorId)
                .OnDelete(DeleteBehavior.Restrict);
            thuc_the.HasOne(s => s.Template)
                .WithMany(t => t.Schedules)
                .HasForeignKey(s => s.TemplateId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        bo_tao_mo_hinh.Entity<Appointment>(thuc_the =>
        {
            thuc_the.ToTable("LichHen");
            thuc_the.Property(a => a.AppointmentId).HasColumnName("MaLichHen");
            thuc_the.Property(a => a.AppointmentCode).HasColumnName("MaSoLichHen");
            thuc_the.Property(a => a.PatientId).HasColumnName("MaBenhNhan");
            thuc_the.Property(a => a.ScheduleId).HasColumnName("MaCaLamViec");
            thuc_the.Property(a => a.DoctorId).HasColumnName("MaBacSi");
            thuc_the.Property(a => a.OriginalAppointmentId).HasColumnName("MaLichHenGoc");
            thuc_the.Property(a => a.Fee).HasColumnName("PhiKham").HasPrecision(18, 2);
            thuc_the.Property(a => a.Status)
                .HasColumnName("TrangThai")
                .HasConversion(
                    trang_thai => trang_thai.ToString(),
                    chuoi => Enum.Parse<AppointmentStatus>(chuoi))
                .HasMaxLength(30);
            thuc_the.Property(a => a.QRCode).HasColumnName("MaQR");
            thuc_the.Property(a => a.Symptom).HasColumnName("TrieuChung");
            thuc_the.Property(a => a.CancelReason).HasColumnName("LyDoHuy");
            thuc_the.Property(a => a.CancelledAt).HasColumnName("ThoiGianHuy");
            thuc_the.Property(a => a.CheckedInAt).HasColumnName("ThoiGianDaKham");
            thuc_the.Property(a => a.QueueNumber).HasColumnName("SoThuTuKham");
            thuc_the.Property(a => a.FamilyMemberId).HasColumnName("MaNguoiThan");
            thuc_the.Property(a => a.Reminded24h).HasColumnName("DaNhac24Gio");
            thuc_the.Property(a => a.Reminded2h).HasColumnName("DaNhac2Gio");
            thuc_the.Property(a => a.CreatedAt).HasColumnName("NgayTao");
            thuc_the.Property(a => a.UpdatedAt).HasColumnName("NgayCapNhat");

            thuc_the.HasIndex(a => a.AppointmentCode).IsUnique().HasDatabaseName("UX_LichHen_MaSoLichHen");
            thuc_the.HasIndex(a => a.QRCode).IsUnique().HasDatabaseName("UX_LichHen_MaQR");
            thuc_the.HasIndex(a => a.ScheduleId)
                .IsUnique()
                .HasFilter(la_postgres ? "\"TrangThai\" <> 'Cancelled'" : "TrangThai <> 'Cancelled'")
                .HasDatabaseName("UX_LichHen_MaCaLamViec_HoatDong");

            thuc_the.HasOne(a => a.Patient)
                .WithMany(p => p.Appointments)
                .HasForeignKey(a => a.PatientId)
                .OnDelete(DeleteBehavior.Restrict);
            thuc_the.HasOne(a => a.Schedule)
                .WithMany(s => s.Appointments)
                .HasForeignKey(a => a.ScheduleId)
                .OnDelete(DeleteBehavior.Restrict);
            thuc_the.HasOne(a => a.Doctor)
                .WithMany(d => d.Appointments)
                .HasForeignKey(a => a.DoctorId)
                .OnDelete(DeleteBehavior.Restrict);
            thuc_the.HasOne(a => a.FamilyMember)
                .WithMany(f => f.Appointments)
                .HasForeignKey(a => a.FamilyMemberId)
                .OnDelete(DeleteBehavior.Restrict);
            thuc_the.HasOne(a => a.OriginalAppointment)
                .WithMany(a => a.FollowUpAppointments)
                .HasForeignKey(a => a.OriginalAppointmentId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        bo_tao_mo_hinh.Entity<MedicalRecord>(thuc_the =>
        {
            thuc_the.ToTable("HoSoBenhAn");
            thuc_the.Property(m => m.MedicalRecordId).HasColumnName("MaHoSoBenhAn");
            thuc_the.Property(m => m.AppointmentId).HasColumnName("MaLichHen");
            thuc_the.Property(m => m.Diagnosis).HasColumnName("ChanDoan");
            thuc_the.Property(m => m.Prescription).HasColumnName("DonThuoc");
            thuc_the.Property(m => m.Notes).HasColumnName("LoiDanGhiChu");
            thuc_the.Property(m => m.FollowUpDate).HasColumnName("NgayTaiKham");
            thuc_the.Property(m => m.FollowUpReminded).HasColumnName("DaNhacTaiKham");
            thuc_the.Property(m => m.CreatedAt).HasColumnName("NgayTao");
            thuc_the.Property(m => m.UpdatedAt).HasColumnName("NgayCapNhat");

            thuc_the.HasIndex(m => m.AppointmentId).IsUnique().HasDatabaseName("UX_HoSoBenhAn_MaLichHen");
            thuc_the.HasOne(m => m.Appointment)
                .WithOne(a => a.MedicalRecord)
                .HasForeignKey<MedicalRecord>(m => m.AppointmentId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        bo_tao_mo_hinh.Entity<FamilyMember>(thuc_the =>
        {
            thuc_the.ToTable("HoSoNguoiThan");
            thuc_the.Property(f => f.FamilyMemberId).HasColumnName("MaNguoiThan");
            thuc_the.Property(f => f.PatientId).HasColumnName("MaBenhNhan");
            thuc_the.Property(f => f.FullName).HasColumnName("HoTen");
            thuc_the.Property(f => f.Relationship).HasColumnName("MoiQuanHe");
            thuc_the.Property(f => f.PhoneNumber).HasColumnName("SoDienThoai");
            thuc_the.Property(f => f.Gender).HasColumnName("GioiTinh");
            thuc_the.Property(f => f.DateOfBirth).HasColumnName("NgaySinh");
            thuc_the.Property(f => f.MedicalHistory).HasColumnName("TienSuBenh");
            thuc_the.Property(f => f.IsActive).HasColumnName("DangHoatDong");
            thuc_the.Property(f => f.CreatedAt).HasColumnName("NgayTao");
            thuc_the.Property(f => f.UpdatedAt).HasColumnName("NgayCapNhat");

            thuc_the.HasIndex(f => f.PatientId).HasDatabaseName("IX_HoSoNguoiThan_MaBenhNhan");
            thuc_the.HasOne(f => f.Patient)
                .WithMany(p => p.FamilyMembers)
                .HasForeignKey(f => f.PatientId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        bo_tao_mo_hinh.Entity<DoctorReview>(thuc_the =>
        {
            thuc_the.ToTable("DanhGiaBacSi");
            thuc_the.Property(r => r.ReviewId).HasColumnName("MaDanhGia");
            thuc_the.Property(r => r.AppointmentId).HasColumnName("MaLichHen");
            thuc_the.Property(r => r.DoctorId).HasColumnName("MaBacSi");
            thuc_the.Property(r => r.PatientId).HasColumnName("MaBenhNhan");
            thuc_the.Property(r => r.Rating).HasColumnName("SoSao");
            thuc_the.Property(r => r.Comment).HasColumnName("NhanXet");
            thuc_the.Property(r => r.CreatedAt).HasColumnName("NgayTao");

            thuc_the.HasIndex(r => r.AppointmentId).IsUnique().HasDatabaseName("UX_DanhGiaBacSi_MaLichHen");
            thuc_the.HasIndex(r => r.DoctorId).HasDatabaseName("IX_DanhGiaBacSi_MaBacSi");
            thuc_the.HasOne(r => r.Appointment)
                .WithOne(a => a.Review)
                .HasForeignKey<DoctorReview>(r => r.AppointmentId)
                .OnDelete(DeleteBehavior.Restrict);
            thuc_the.HasOne(r => r.Doctor)
                .WithMany(d => d.Reviews)
                .HasForeignKey(r => r.DoctorId)
                .OnDelete(DeleteBehavior.Restrict);
            thuc_the.HasOne(r => r.Patient)
                .WithMany(p => p.DoctorReviews)
                .HasForeignKey(r => r.PatientId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        bo_tao_mo_hinh.Entity<AppointmentAuditLog>(thuc_the =>
        {
            thuc_the.ToTable("LichSuLichHen");
            thuc_the.Property(l => l.AuditLogId).HasColumnName("MaNhatKy");
            thuc_the.Property(l => l.AppointmentId).HasColumnName("MaLichHen");
            thuc_the.Property(l => l.Action).HasColumnName("HanhDong");
            thuc_the.Property(l => l.OldStatus).HasColumnName("TrangThaiCu");
            thuc_the.Property(l => l.NewStatus).HasColumnName("TrangThaiMoi");
            thuc_the.Property(l => l.Description).HasColumnName("MoTa");
            thuc_the.Property(l => l.PerformedByUserId).HasColumnName("NguoiThucHienId");
            thuc_the.Property(l => l.PerformedByName).HasColumnName("TenNguoiThucHien");
            thuc_the.Property(l => l.CreatedAt).HasColumnName("ThoiGian");

            thuc_the.HasIndex(l => l.AppointmentId).HasDatabaseName("IX_LichSuLichHen_MaLichHen");
            thuc_the.HasOne(l => l.Appointment)
                .WithMany(a => a.AuditLogs)
                .HasForeignKey(l => l.AppointmentId)
                .OnDelete(DeleteBehavior.Restrict);
            thuc_the.HasOne(l => l.PerformedByUser)
                .WithMany()
                .HasForeignKey(l => l.PerformedByUserId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        bo_tao_mo_hinh.Entity<Invoice>(thuc_the =>
        {
            thuc_the.ToTable("HoaDon");
            thuc_the.Property(i => i.InvoiceId).HasColumnName("MaHoaDon");
            thuc_the.Property(i => i.AppointmentId).HasColumnName("MaLichHen");
            thuc_the.Property(i => i.TotalAmount).HasColumnName("TongTien").HasPrecision(18, 2);
            thuc_the.Property(i => i.Status)
                .HasColumnName("TrangThai")
                .HasConversion(
                    trang_thai => trang_thai.ToString(),
                    chuoi => Enum.Parse<InvoiceStatus>(chuoi))
                .HasMaxLength(30);
            thuc_the.Property(i => i.RequiresOnlinePayment).HasColumnName("YeuCauThanhToanOnline");
            thuc_the.Property(i => i.OnlinePaymentDeadline).HasColumnName("HanThanhToanOnline");
            thuc_the.Property(i => i.CreatedAt).HasColumnName("NgayTao");
            thuc_the.Property(i => i.UpdatedAt).HasColumnName("NgayCapNhat");

            thuc_the.HasIndex(i => i.AppointmentId).IsUnique().HasDatabaseName("UX_HoaDon_MaLichHen");
            thuc_the.HasOne(i => i.Appointment)
                .WithOne(a => a.Invoice)
                .HasForeignKey<Invoice>(i => i.AppointmentId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        bo_tao_mo_hinh.Entity<Payment>(thuc_the =>
        {
            thuc_the.ToTable("ThanhToan");
            thuc_the.Property(p => p.PaymentId).HasColumnName("MaThanhToan");
            thuc_the.Property(p => p.InvoiceId).HasColumnName("MaHoaDon");
            thuc_the.Property(p => p.Amount).HasColumnName("SoTien").HasPrecision(18, 2);
            thuc_the.Property(p => p.Method)
                .HasColumnName("PhuongThuc")
                .HasConversion(
                    phuong_thuc => phuong_thuc.ToString(),
                    chuoi => Enum.Parse<PaymentMethod>(chuoi))
                .HasMaxLength(30);
            thuc_the.Property(p => p.ExternalTransactionCode).HasColumnName("MaGiaoDichNgoai");
            thuc_the.Property(p => p.IsSuccess).HasColumnName("ThanhCong");
            thuc_the.Property(p => p.PaidAt).HasColumnName("ThoiGian");

            thuc_the.HasIndex(p => p.InvoiceId).HasDatabaseName("IX_ThanhToan_MaHoaDon");
            thuc_the.HasOne(p => p.Invoice)
                .WithMany(i => i.Payments)
                .HasForeignKey(p => p.InvoiceId)
                .OnDelete(DeleteBehavior.Restrict);
        });
    }
}