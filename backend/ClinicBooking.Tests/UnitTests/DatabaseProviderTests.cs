using ClinicBooking.Api.Data;
using ClinicBooking.Api.Helpers;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Npgsql;

namespace ClinicBooking.Tests.UnitTests;

public class DatabaseProviderTests
{
    [Fact]
    public void chuan_hoa_uri_neon_postgres_dung_host_port_db_va_ssl()
    {
        var cau_hinh = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["DATABASE_URL"] = "postgresql://neondb_owner:p%40ss%3A123@ep-demo.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require"
            })
            .Build();

        var (chuoi_ket_noi, la_postgres) = DatabaseConnectionHelper.lay_thong_tin_ket_noi(cau_hinh);

        Assert.True(la_postgres);
        Assert.NotNull(chuoi_ket_noi);

        var bo_tach = new NpgsqlConnectionStringBuilder(chuoi_ket_noi);
        Assert.Equal("ep-demo.ap-southeast-1.aws.neon.tech", bo_tach.Host);
        Assert.Equal(5432, bo_tach.Port);
        Assert.Equal("neondb", bo_tach.Database);
        Assert.Equal("neondb_owner", bo_tach.Username);
        Assert.Equal("p@ss:123", bo_tach.Password);
        Assert.Equal(SslMode.Require, bo_tach.SslMode);
        Assert.Equal(ChannelBinding.Require, bo_tach.ChannelBinding);
    }

    [Fact]
    public void tu_nhan_dien_sql_server_local_khong_bi_nham_sang_postgres()
    {
        var cau_hinh = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["ConnectionStrings:DefaultConnection"] = "Server=localhost;Database=ClinicBookingDb;Trusted_Connection=True;TrustServerCertificate=True;"
            })
            .Build();

        var (chuoi_ket_noi, la_postgres) = DatabaseConnectionHelper.lay_thong_tin_ket_noi(cau_hinh);

        Assert.False(la_postgres);
        Assert.Contains("ClinicBookingDb", chuoi_ket_noi);
    }

    [Fact]
    public void tao_script_ddl_postgresql_khong_loi_va_quote_index_filter()
    {
        var tuy_chon = new DbContextOptionsBuilder<ClinicDbContext>()
            .UseNpgsql("Host=localhost;Database=clinic_test;Username=u;Password=p")
            .Options;

        using var ngu_canh = new ClinicDbContext(tuy_chon);
        string script_ddl = ngu_canh.Database.GenerateCreateScript();

        Assert.Contains("\"VaiTro\"", script_ddl);
        Assert.Contains("\"LichHen\"", script_ddl);
        Assert.Contains("\"HoaDon\"", script_ddl);
        Assert.Contains("\"SoDienThoai\" IS NOT NULL", script_ddl);
        Assert.Contains("\"TrangThai\" <> 'Cancelled'", script_ddl);
    }
}
