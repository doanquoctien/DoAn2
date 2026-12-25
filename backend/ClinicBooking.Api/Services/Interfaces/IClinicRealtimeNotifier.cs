namespace ClinicBooking.Api.Services.Interfaces;

public interface IClinicRealtimeNotifier
{
    Task thong_bao_khung_gio_thay_doi_async(int ma_bac_si, DateOnly ngay_lam, string ly_do);

    Task thong_bao_lich_hen_moi_async(
        int ma_bac_si,
        int ma_nguoi_dung_bac_si,
        int ma_benh_nhan,
        string ma_so_lich_hen,
        string ten_benh_nhan,
        DateOnly ngay_kham,
        TimeOnly gio_bat_dau);

    Task thong_bao_lich_hen_cap_nhat_async(
        int ma_bac_si,
        int ma_nguoi_dung_bac_si,
        int ma_benh_nhan,
        string ma_so_lich_hen,
        string trang_thai,
        string thong_diep,
        int? so_thu_tu = null);
}
