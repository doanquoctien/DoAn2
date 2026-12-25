using Npgsql;

namespace ClinicBooking.Api.Helpers;

/// <summary>
/// Tu dong nhan dien nha cung cap CSDL (SQL Server / PostgreSQL) va chuan hoa URI Neon.
/// </summary>
public static class DatabaseConnectionHelper
{
    public static (string? chuoi_ket_noi, bool la_postgres) lay_thong_tin_ket_noi(IConfiguration cau_hinh)
    {
        string? chuoi_goc = cau_hinh.GetConnectionString("DefaultConnection");
        if (string.IsNullOrWhiteSpace(chuoi_goc))
        {
            chuoi_goc = cau_hinh["DATABASE_URL"];
        }
        if (string.IsNullOrWhiteSpace(chuoi_goc))
        {
            chuoi_goc = Environment.GetEnvironmentVariable("DATABASE_URL");
        }
        if (string.IsNullOrWhiteSpace(chuoi_goc))
        {
            return (null, false);
        }

        string chuoi_sach = chuoi_goc.Trim();
        string nha_cung_cap = (cau_hinh["Database:Provider"] ?? "Auto").Trim();

        bool ep_postgres = nha_cung_cap.Equals("PostgreSql", StringComparison.OrdinalIgnoreCase)
            || nha_cung_cap.Equals("Postgres", StringComparison.OrdinalIgnoreCase)
            || nha_cung_cap.Equals("Npgsql", StringComparison.OrdinalIgnoreCase);

        bool la_uri_postgres = chuoi_sach.StartsWith("postgres://", StringComparison.OrdinalIgnoreCase)
            || chuoi_sach.StartsWith("postgresql://", StringComparison.OrdinalIgnoreCase);

        bool la_kv_postgres = chuoi_sach.Contains("Host=", StringComparison.OrdinalIgnoreCase)
            && (chuoi_sach.Contains("Username=", StringComparison.OrdinalIgnoreCase)
                || chuoi_sach.Contains("User ID=", StringComparison.OrdinalIgnoreCase));

        bool la_postgres = ep_postgres || la_uri_postgres || la_kv_postgres;
        if (la_postgres && la_uri_postgres)
        {
            return (chuan_hoa_uri_postgres(chuoi_sach), true);
        }

        return (chuoi_sach, la_postgres);
    }

    public static string chuan_hoa_uri_postgres(string uri_postgres)
    {
        var uri = new Uri(uri_postgres.Trim());
        var bo_xay_dung = new NpgsqlConnectionStringBuilder
        {
            Host = uri.Host,
            Port = uri.Port > 0 ? uri.Port : 5432,
            Database = Uri.UnescapeDataString(uri.AbsolutePath.TrimStart('/')),
            SslMode = SslMode.Require
        };

        if (!string.IsNullOrEmpty(uri.UserInfo))
        {
            int vi_tri_hai_cham = uri.UserInfo.IndexOf(':');
            if (vi_tri_hai_cham >= 0)
            {
                bo_xay_dung.Username = Uri.UnescapeDataString(uri.UserInfo[..vi_tri_hai_cham]);
                bo_xay_dung.Password = Uri.UnescapeDataString(uri.UserInfo[(vi_tri_hai_cham + 1)..]);
            }
            else
            {
                bo_xay_dung.Username = Uri.UnescapeDataString(uri.UserInfo);
            }
        }

        string truy_van = uri.Query.TrimStart('?');
        if (!string.IsNullOrEmpty(truy_van))
        {
            foreach (string cap in truy_van.Split('&', StringSplitOptions.RemoveEmptyEntries))
            {
                int vi_tri_bang = cap.IndexOf('=');
                if (vi_tri_bang <= 0)
                {
                    continue;
                }

                string khoa = Uri.UnescapeDataString(cap[..vi_tri_bang]).Trim().ToLowerInvariant();
                string gia_tri = Uri.UnescapeDataString(cap[(vi_tri_bang + 1)..]).Trim().ToLowerInvariant();

                if (khoa == "sslmode")
                {
                    bo_xay_dung.SslMode = gia_tri switch
                    {
                        "disable" => SslMode.Disable,
                        "allow" => SslMode.Allow,
                        "prefer" => SslMode.Prefer,
                        "require" => SslMode.Require,
                        "verify-ca" => SslMode.VerifyCA,
                        "verify-full" => SslMode.VerifyFull,
                        _ => SslMode.Require
                    };
                }
                else if (khoa == "channel_binding")
                {
                    bo_xay_dung.ChannelBinding = gia_tri switch
                    {
                        "disable" => ChannelBinding.Disable,
                        "prefer" => ChannelBinding.Prefer,
                        "require" => ChannelBinding.Require,
                        _ => bo_xay_dung.ChannelBinding
                    };
                }
            }
        }

        return bo_xay_dung.ConnectionString;
    }
}
