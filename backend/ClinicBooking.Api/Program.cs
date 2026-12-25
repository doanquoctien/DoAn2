using ClinicBooking.Api.Configurations;
using ClinicBooking.Api.Hubs;
using ClinicBooking.Api.Middlewares;
using Microsoft.Extensions.FileProviders;
using QuestPDF.Infrastructure;
using Scalar.AspNetCore;

AppContext.SetSwitch("Npgsql.EnableLegacyTimestampBehavior", true);

QuestPDF.Settings.License = LicenseType.Community;
QuestPDF.Settings.UseSystemFonts = true;
QuestPDF.Settings.ThrowOnMissingFontFamilies = false;
QuestPDF.Settings.ThrowOnMissingTextGlyphs = false;

var bo_xay_dung = WebApplication.CreateBuilder(args);

bo_xay_dung.Services.AddControllers();
bo_xay_dung.Services.AddSignalR();
bo_xay_dung.Services.AddOpenApi();
bo_xay_dung.Services.dang_ky_dich_vu_ung_dung(bo_xay_dung.Configuration, bo_xay_dung.Environment);

var ung_dung = bo_xay_dung.Build();

if (ung_dung.Configuration.GetValue("Database:AutoCreateSchema", true))
{
    await ClinicBooking.Api.Data.DatabaseSchemaUpdater.dam_bao_cau_truc_moi_async(ung_dung.Services);
}

if (ung_dung.Environment.IsDevelopment() || ung_dung.Configuration.GetValue("Database:AutoSeed", false))
{
    await ClinicBooking.Api.Data.DatabaseSeeder.khoi_tao_du_lieu_mau_async(ung_dung.Services);
}

ung_dung.UseForwardedHeaders();

if (ung_dung.Configuration.GetValue("Security:UseHttpsRedirection", false))
{
    ung_dung.UseHttpsRedirection();
}

if (ung_dung.Environment.IsDevelopment())
{
    ung_dung.MapOpenApi();
    ung_dung.MapScalarApiReference();
}

ung_dung.UseMiddleware<ExceptionHandlingMiddleware>();

string thu_muc_wwwroot = !string.IsNullOrWhiteSpace(ung_dung.Environment.WebRootPath)
    ? ung_dung.Environment.WebRootPath
    : Path.Combine(ung_dung.Environment.ContentRootPath, "wwwroot");
string tep_index_spa = Path.Combine(thu_muc_wwwroot, "index.html");
bool co_giao_dien_wwwroot = File.Exists(tep_index_spa);

if (co_giao_dien_wwwroot)
{
    var bo_doc_tep_tinh = new PhysicalFileProvider(thu_muc_wwwroot);
    ung_dung.UseDefaultFiles(new DefaultFilesOptions { FileProvider = bo_doc_tep_tinh });
    ung_dung.UseStaticFiles(new StaticFileOptions { FileProvider = bo_doc_tep_tinh });
}

ung_dung.UseCors("FrontendPolicy");
ung_dung.UseRateLimiter();
ung_dung.UseAuthentication();
ung_dung.UseAuthorization();

ung_dung.MapGet("/health", () => Results.Ok(new
{
    status = "ok",
    service = "ClinicBooking.Api",
    utcTime = DateTime.UtcNow
}));

ung_dung.MapControllers();
ung_dung.MapHub<ClinicHub>("/hubs/clinic");

if (co_giao_dien_wwwroot)
{
    ung_dung.MapFallback(async ngu_canh =>
    {
        PathString duong_dan = ngu_canh.Request.Path;
        if (duong_dan.StartsWithSegments("/api")
            || duong_dan.StartsWithSegments("/hubs")
            || duong_dan.StartsWithSegments("/health")
            || duong_dan.StartsWithSegments("/openapi")
            || duong_dan.StartsWithSegments("/scalar"))
        {
            ngu_canh.Response.StatusCode = StatusCodes.Status404NotFound;
            return;
        }

        ngu_canh.Response.ContentType = "text/html; charset=utf-8";
        await ngu_canh.Response.SendFileAsync(tep_index_spa);
    });
}

ung_dung.Run();

public partial class Program { }
