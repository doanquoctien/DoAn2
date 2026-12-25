param(
    [string]$ThuMucXuat = "E:\DoAn_2\publish\clinicbooking",
    [string]$ApiUrl = "/api",
    [switch]$KhongGopFrontend
)

$ErrorActionPreference = "Stop"

$thu_muc_goc = Split-Path -Parent $PSScriptRoot
$duong_dan_csproj = Join-Path $thu_muc_goc "backend\ClinicBooking.Api\ClinicBooking.Api.csproj"
$thu_muc_frontend = Join-Path $thu_muc_goc "frontend"
$thu_muc_dist = Join-Path $thu_muc_frontend "dist"

Write-Host "==> 1. Don thu muc xuat: $ThuMucXuat" -ForegroundColor Cyan
if (Test-Path $ThuMucXuat) {
    Remove-Item -Path $ThuMucXuat -Recurse -Force
}
New-Item -ItemType Directory -Path $ThuMucXuat -Force | Out-Null

Write-Host "==> 2. Publish Backend (.NET 9 Release)" -ForegroundColor Cyan
dotnet publish $duong_dan_csproj -c Release -o $ThuMucXuat --nologo
if ($LASTEXITCODE -ne 0) {
    throw "dotnet publish that bai (ma loi $LASTEXITCODE)."
}

$tep_dev_config = Join-Path $ThuMucXuat "appsettings.Development.json"
if (Test-Path $tep_dev_config) {
    Remove-Item -Path $tep_dev_config -Force
    Write-Host "    Da loai bo appsettings.Development.json khoi goi publish." -ForegroundColor Yellow
}

if (-not $KhongGopFrontend) {
    Write-Host "==> 3. Build Frontend (VITE_API_URL=$ApiUrl)" -ForegroundColor Cyan
    $co_env_cu = Test-Path Env:VITE_API_URL
    $gia_tri_env_cu = if ($co_env_cu) { $env:VITE_API_URL } else { $null }

    Push-Location $thu_muc_frontend
    try {
        $env:VITE_API_URL = $ApiUrl
        npm.cmd run build
        if ($LASTEXITCODE -ne 0) {
            throw "Build Frontend that bai (ma loi $LASTEXITCODE)."
        }
    }
    finally {
        Pop-Location
        if ($co_env_cu) {
            $env:VITE_API_URL = $gia_tri_env_cu
        }
        else {
            Remove-Item Env:VITE_API_URL -ErrorAction SilentlyContinue
        }
    }

    $thu_muc_wwwroot = Join-Path $ThuMucXuat "wwwroot"
    if (Test-Path $thu_muc_wwwroot) {
        Remove-Item -Path $thu_muc_wwwroot -Recurse -Force
    }
    New-Item -ItemType Directory -Path $thu_muc_wwwroot -Force | Out-Null
    Copy-Item -Path (Join-Path $thu_muc_dist "*") -Destination $thu_muc_wwwroot -Recurse -Force
    Write-Host "    Da gop Frontend vao: $thu_muc_wwwroot" -ForegroundColor Green
}

Write-Host ""
Write-Host "HOAN TAT DONG GOI TAI: $ThuMucXuat" -ForegroundColor Green
Write-Host "Nho cau hinh cac bien moi truong tren Cloud truoc khi chay:" -ForegroundColor Yellow
Write-Host "  - ConnectionStrings__DefaultConnection"
Write-Host "  - Jwt__Key (toi thieu 32 ky tu ngau nhien)"
Write-Host "  - Gemini__ApiKey (key moi sau khi rotate)"
Write-Host "  - Database__AutoCreateSchema=true, Database__AutoSeed=true"
Write-Host "  - (Tuy chon) Smtp__Host, Smtp__Port, Smtp__Username, Smtp__Password, Smtp__FromEmail"
Write-Host "  - (Neu tach Frontend rieng) Cors__AllowedOriginsCsv=https://ten-mien-frontend"
