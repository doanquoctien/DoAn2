using System.Security.Claims;
using System.Text;
using System.Threading.RateLimiting;
using ClinicBooking.Api.BackgroundJobs;
using ClinicBooking.Api.Data;
using ClinicBooking.Api.Helpers;
using ClinicBooking.Api.Repositories;
using ClinicBooking.Api.Repositories.Interfaces;
using ClinicBooking.Api.Services;
using ClinicBooking.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

namespace ClinicBooking.Api.Configurations;

/// <summary>
/// Cau hinh DI, JWT, CORS, Rate Limiting va DbContext.
/// </summary>
public static class DependencyInjectionConfig
{
    public static IServiceCollection dang_ky_dich_vu_ung_dung(
        this IServiceCollection dich_vu,
        IConfiguration cau_hinh,
        IHostEnvironment moi_truong)
    {
        var (chuoi_ket_noi, la_postgres) = DatabaseConnectionHelper.lay_thong_tin_ket_noi(cau_hinh);
        if (!string.IsNullOrWhiteSpace(chuoi_ket_noi))
        {
            dich_vu.AddDbContext<ClinicDbContext>(tuy_chon =>
            {
                if (la_postgres)
                {
                    tuy_chon.UseNpgsql(chuoi_ket_noi);
                }
                else
                {
                    tuy_chon.UseSqlServer(chuoi_ket_noi);
                }
            });
        }

        dich_vu.Configure<ForwardedHeadersOptions>(tuy_chon =>
        {
            tuy_chon.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
            tuy_chon.KnownNetworks.Clear();
            tuy_chon.KnownProxies.Clear();
        });

        dich_vu.AddScoped<IUserRepository, UserRepository>();
        dich_vu.AddScoped<ISpecialtyRepository, SpecialtyRepository>();
        dich_vu.AddScoped<IDoctorRepository, DoctorRepository>();
        dich_vu.AddScoped<IScheduleRepository, ScheduleRepository>();
        dich_vu.AddScoped<IAppointmentRepository, AppointmentRepository>();
        dich_vu.AddScoped<IMedicalRecordRepository, MedicalRecordRepository>();

        dich_vu.AddScoped<IAuthService, AuthService>();
        dich_vu.AddScoped<ISpecialtyService, SpecialtyService>();
        dich_vu.AddScoped<IDoctorService, DoctorService>();
        dich_vu.AddScoped<IScheduleService, ScheduleService>();
        dich_vu.AddScoped<IScheduleTemplateService, ScheduleTemplateService>();
        dich_vu.AddScoped<IAppointmentService, AppointmentService>();
        dich_vu.AddScoped<IMedicalRecordService, MedicalRecordService>();
        dich_vu.AddScoped<IDashboardService, DashboardService>();
        dich_vu.AddScoped<ISystemConfigService, SystemConfigService>();
        dich_vu.AddScoped<ICongThanhToanService, MockPaymentGatewayService>();
        dich_vu.AddScoped<IPdfExportService, QuestPdfExportService>();
        dich_vu.AddScoped<IInvoiceService, InvoiceService>();

        dich_vu.AddSingleton<JwtHelper>();
        dich_vu.AddSingleton<IEmailBackgroundQueue, EmailBackgroundQueue>();
        dich_vu.AddSingleton<IClinicRealtimeNotifier, ClinicRealtimeNotifier>();
        dich_vu.AddHostedService<EmailBackgroundService>();
        dich_vu.AddSingleton<AppointmentReminderBackgroundService>();
        dich_vu.AddHostedService(sp => sp.GetRequiredService<AppointmentReminderBackgroundService>());

        dang_ky_xac_thuc_jwt(dich_vu, moi_truong);
        dang_ky_cors(dich_vu, cau_hinh);
        dang_ky_gioi_han_tan_suat(dich_vu);

        return dich_vu;
    }

    private static void dang_ky_xac_thuc_jwt(IServiceCollection dich_vu, IHostEnvironment moi_truong)
    {
        dich_vu.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer();

        dich_vu.AddOptions<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme)
            .Configure<IConfiguration>((tuy_chon, cau_hinh) =>
            {
                string? khoa_cau_hinh = cau_hinh["Jwt:Key"];
                string khoa_bi_mat;
                if (string.IsNullOrWhiteSpace(khoa_cau_hinh))
                {
                    if (!moi_truong.IsDevelopment())
                    {
                        throw new InvalidOperationException("Thiếu cấu hình biến môi trường Jwt__Key (tối thiểu 32 ký tự) cho môi trường Production.");
                    }
                    khoa_bi_mat = "KhoaBiMatMacDinhChoMoiTruongPhatTrienToiThieu32KyTu!";
                }
                else
                {
                    khoa_bi_mat = khoa_cau_hinh;
                }

                if (!moi_truong.IsDevelopment() && Encoding.UTF8.GetByteCount(khoa_bi_mat) < 32)
                {
                    throw new InvalidOperationException("Thiếu cấu hình biến môi trường Jwt__Key (tối thiểu 32 ký tự) cho môi trường Production.");
                }

                string nha_phat_hanh = cau_hinh["Jwt:Issuer"] ?? "ClinicBooking.Api";
                string doi_tuong = cau_hinh["Jwt:Audience"] ?? "ClinicBooking.Frontend";

                tuy_chon.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidateAudience = true,
                    ValidateLifetime = true,
                    ValidateIssuerSigningKey = true,
                    ValidIssuer = nha_phat_hanh,
                    ValidAudience = doi_tuong,
                    IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(khoa_bi_mat)),
                    ClockSkew = TimeSpan.Zero
                };

                tuy_chon.Events = new JwtBearerEvents
                {
                    OnMessageReceived = ngu_canh =>
                    {
                        var token_truy_van = ngu_canh.Request.Query["access_token"];
                        var duong_dan = ngu_canh.HttpContext.Request.Path;
                        if (!string.IsNullOrEmpty(token_truy_van) && duong_dan.StartsWithSegments("/hubs/clinic"))
                        {
                            ngu_canh.Token = token_truy_van;
                        }
                        return Task.CompletedTask;
                    },
                    OnTokenValidated = async ngu_canh =>
                    {
                        string? gia_tri_id = ngu_canh.Principal?.FindFirstValue("UserId")
                            ?? ngu_canh.Principal?.FindFirstValue(ClaimTypes.NameIdentifier);
                        if (!int.TryParse(gia_tri_id, out int ma_nguoi_dung))
                        {
                            ngu_canh.Fail("Token không hợp lệ.");
                            return;
                        }

                        var kho_nguoi_dung = ngu_canh.HttpContext.RequestServices.GetRequiredService<IUserRepository>();
                        var nguoi_dung = await kho_nguoi_dung.lay_theo_id_async(ma_nguoi_dung);
                        if (nguoi_dung == null || !nguoi_dung.IsActive)
                        {
                            ngu_canh.Fail("Tài khoản đã bị khóa hoặc không tồn tại.");
                        }
                    }
                };
            });
    }

    private static void dang_ky_cors(IServiceCollection dich_vu, IConfiguration cau_hinh)
    {
        var tap_origin = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        void them_origin(string? gia_tri)
        {
            if (string.IsNullOrWhiteSpace(gia_tri))
            {
                return;
            }
            string origin_sach = gia_tri.Trim().TrimEnd('/');
            if (!string.IsNullOrWhiteSpace(origin_sach))
            {
                tap_origin.Add(origin_sach);
            }
        }

        string[]? mang_origin = cau_hinh.GetSection("Cors:AllowedOrigins").Get<string[]>();
        if (mang_origin != null)
        {
            foreach (string muc in mang_origin)
            {
                them_origin(muc);
            }
        }

        string? origin_csv = cau_hinh["Cors:AllowedOriginsCsv"];
        if (!string.IsNullOrWhiteSpace(origin_csv))
        {
            foreach (string muc in origin_csv.Split(new[] { ',', ';' }, StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
            {
                them_origin(muc);
            }
        }

        string[] danh_sach_origin = tap_origin.Count > 0
            ? tap_origin.ToArray()
            : new[] { "http://localhost:5173" };

        dich_vu.AddCors(tuy_chon =>
        {
            tuy_chon.AddPolicy("FrontendPolicy", chinh_sach =>
            {
                chinh_sach.WithOrigins(danh_sach_origin)
                    .AllowAnyHeader()
                    .AllowAnyMethod()
                    .AllowCredentials();
            });
        });
    }

    private static void dang_ky_gioi_han_tan_suat(IServiceCollection dich_vu)
    {
        dich_vu.AddRateLimiter(tuy_chon =>
        {
            tuy_chon.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            tuy_chon.AddPolicy("auth", ngu_canh =>
                RateLimitPartition.GetFixedWindowLimiter(
                    partitionKey: ngu_canh.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                    factory: _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = 30,
                        Window = TimeSpan.FromMinutes(1),
                        QueueLimit = 0
                    }));
        });
    }
}
