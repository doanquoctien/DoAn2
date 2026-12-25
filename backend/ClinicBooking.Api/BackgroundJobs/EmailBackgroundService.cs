using System.Net;
using ClinicBooking.Api.Helpers;
using MailKit.Net.Smtp;
using MailKit.Security;
using MimeKit;

namespace ClinicBooking.Api.BackgroundJobs;

/// <summary>
/// Dich vu nen gui email xac nhan, doi lich, nhac lich kham va nhac tai kham bang MailKit.
/// </summary>
public class EmailBackgroundService : BackgroundService
{
    private readonly IEmailBackgroundQueue _hang_doi_email;
    private readonly IConfiguration _cau_hinh;
    private readonly ILogger<EmailBackgroundService> _nhat_ky;

    public EmailBackgroundService(
        IEmailBackgroundQueue hang_doi_email,
        IConfiguration cau_hinh,
        ILogger<EmailBackgroundService> nhat_ky)
    {
        _hang_doi_email = hang_doi_email;
        _cau_hinh = cau_hinh;
        _nhat_ky = nhat_ky;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                var thong_tin = await _hang_doi_email.lay_tu_hang_doi_async(stoppingToken);
                await gui_email_thong_bao_async(thong_tin, stoppingToken);
            }
            catch (OperationCanceledException)
            {
                break;
            }
            catch (Exception ngoai_le)
            {
                _nhat_ky.LogError(ngoai_le, "Lỗi khi xử lý hàng đợi gửi email.");
            }
        }
    }

    private async Task gui_email_thong_bao_async(EmailThongBaoModel thong_tin, CancellationToken token_huy)
    {
        string? may_chu_smtp = _cau_hinh["Smtp:Host"];
        string? tai_khoan_smtp = _cau_hinh["Smtp:Username"];
        string? mat_khau_smtp = _cau_hinh["Smtp:Password"];

        if (string.IsNullOrWhiteSpace(may_chu_smtp)
            || string.IsNullOrWhiteSpace(tai_khoan_smtp)
            || string.IsNullOrWhiteSpace(mat_khau_smtp))
        {
            _nhat_ky.LogInformation(
                "SMTP chưa cấu hình. Bỏ qua gửi email ({LoaiEmail}) cho lịch hẹn {MaLichHen}.",
                thong_tin.LoaiEmail,
                thong_tin.MaLichHen);
            return;
        }

        int cong_smtp = int.TryParse(_cau_hinh["Smtp:Port"], out int cong) ? cong : 587;
        string email_gui = _cau_hinh["Smtp:FromEmail"] ?? tai_khoan_smtp;
        string ten_gui = _cau_hinh["Smtp:FromName"] ?? "Phòng khám Đa khoa ClinicBooking";

        var thu = new MimeMessage();
        thu.From.Add(new MailboxAddress(ten_gui, email_gui));
        thu.To.Add(new MailboxAddress(thong_tin.TenBenhNhan, thong_tin.EmailNguoiNhan));

        (string tieu_de, string tieu_de_html, string mo_ta_dau, bool dinh_kem_qr) = thong_tin.LoaiEmail switch
        {
            "DoiLich" => (
                $"Thông báo dời lịch khám #{thong_tin.MaLichHen}",
                "Thông báo cập nhật thời gian lịch khám",
                "Lịch hẹn khám bệnh của bạn vừa được cập nhật sang thời gian mới như sau:",
                true
            ),
            "NhacLich24h" => (
                $"Nhắc lịch khám ngày mai #{thong_tin.MaLichHen}",
                "Nhắc lịch khám sắp tới (còn khoảng 24 giờ)",
                "Phòng khám ClinicBooking nhắc bạn có lịch hẹn khám bệnh vào ngày mai:",
                true
            ),
            "NhacLich2h" => (
                $"Nhắc lịch khám sắp diễn ra #{thong_tin.MaLichHen}",
                "Lịch khám của bạn sắp diễn ra (còn khoảng 2 giờ)",
                "Vui lòng sắp xếp đến phòng khám trước giờ hẹn 10–15 phút để quét mã QR check-in:",
                true
            ),
            "NhacTaiKham" => (
                $"Nhắc lịch tái khám theo bệnh án #{thong_tin.MaLichHen}",
                "Nhắc hẹn tái khám định kỳ",
                "Theo hồ sơ bệnh án gần nhất, bạn sắp đến ngày tái khám dự kiến tại Phòng khám ClinicBooking:",
                false
            ),
            "HuyLich" => (
                $"Thông báo hủy lịch khám #{thong_tin.MaLichHen}",
                "Lịch hẹn khám bệnh đã được hủy",
                "Lịch hẹn khám bệnh của bạn đã được hủy trong hệ thống:",
                false
            ),
            "ChaoMung" => (
                "Chào mừng đến với ClinicBooking",
                "Đăng ký tài khoản bệnh nhân thành công",
                "Chúc mừng bạn đã tạo tài khoản thành công trên hệ thống ClinicBooking:",
                false
            ),
            "MoiXacNhanTaiKham" => (
                $"Mời xác nhận lịch tái khám #{thong_tin.MaLichHen}",
                "Bác sĩ đã hẹn lịch tái khám mới cho bạn",
                "Vui lòng đăng nhập vào ClinicBooking để xác nhận lịch tái khám dưới đây:",
                true
            ),
            "ThongBaoLichLamViec" => (
                $"Thông báo xếp lịch làm việc ({thong_tin.MaLichHen})",
                "Lịch làm việc đã được Quản trị viên duyệt",
                "Mẫu lịch làm việc của bạn đã được kích hoạt trong hệ thống:",
                false
            ),
            "TuDongHuyQuaHan" => (
                $"Tự động hủy lịch hẹn quá hạn #{thong_tin.MaLichHen}",
                "Lịch hẹn đã tự động hủy do quá hạn",
                "Hệ thống đã tự động hủy lịch hẹn quá hạn theo quy định phòng khám:",
                false
            ),
            "CanhBaoThieuBenhAn" => (
                $"[Cảnh báo] Ca khám chưa lập bệnh án #{thong_tin.MaLichHen}",
                "Cảnh báo ca khám quá hạn lập bệnh án (Expired)",
                "Hệ thống ghi nhận ca khám dưới đây đã hết ngày nhưng chưa có bệnh án:",
                false
            ),
            _ => (
                $"Xác nhận đặt lịch khám #{thong_tin.MaLichHen}",
                "Xác nhận đặt lịch khám thành công",
                "Lịch hẹn khám bệnh của bạn đã được ghi nhận với thông tin sau:",
                true
            )
        };

        thu.Subject = tieu_de;

        var bo_xay_dung = new BodyBuilder();
        string khoi_qr_html = string.Empty;
        if (dinh_kem_qr && !string.IsNullOrWhiteSpace(thong_tin.MaQr))
        {
            byte[] anh_qr = QrHelper.sinh_anh_qr_png(thong_tin.MaQr);
            var tep_qr = bo_xay_dung.LinkedResources.Add("qr_checkin.png", anh_qr);
            tep_qr.ContentId = "qr-checkin";
            khoi_qr_html = @"
                <p>Vui lòng mang mã QR dưới đây đến quầy tiếp đón hoặc phòng khám để check-in:</p>
                <img src='cid:qr-checkin' alt='Mã QR Check-in' style='width:180px;height:180px;' />";
        }

        string ghi_chu_html = !string.IsNullOrWhiteSpace(thong_tin.GhiChuThem)
            ? $"<p style='background:#f8fafc;border-left:3px solid #0284c7;padding:8px 12px;'>{WebUtility.HtmlEncode(thong_tin.GhiChuThem)}</p>"
            : string.Empty;

        string dong_gio_kham = thong_tin.LoaiEmail == "NhacTaiKham"
            ? string.Empty
            : $"<li><strong>Giờ khám:</strong> {thong_tin.GioBatDau:HH:mm} - {thong_tin.GioKetThuc:HH:mm}</li>";

        bo_xay_dung.HtmlBody = $@"
            <div style='font-family: Arial, sans-serif; line-height: 1.6; color: #1e293b;'>
                <h2 style='color: #0284c7;'>{tieu_de_html}</h2>
                <p>Xin chào <strong>{WebUtility.HtmlEncode(thong_tin.TenBenhNhan)}</strong>,</p>
                <p>{mo_ta_dau}</p>
                <ul>
                    <li><strong>Mã lịch hẹn:</strong> {WebUtility.HtmlEncode(thong_tin.MaLichHen)}</li>
                    <li><strong>Bác sĩ:</strong> {WebUtility.HtmlEncode(thong_tin.TenBacSi)} ({WebUtility.HtmlEncode(thong_tin.ChuyenKhoa)})</li>
                    <li><strong>Phòng khám:</strong> {WebUtility.HtmlEncode(thong_tin.PhongKham)}</li>
                    <li><strong>Ngày:</strong> {thong_tin.NgayKham:dd/MM/yyyy}</li>
                    {dong_gio_kham}
                </ul>
                {ghi_chu_html}
                {khoi_qr_html}
            </div>";

        thu.Body = bo_xay_dung.ToMessageBody();

        try
        {
            using var client_smtp = new SmtpClient();
            await client_smtp.ConnectAsync(may_chu_smtp, cong_smtp, SecureSocketOptions.StartTlsWhenAvailable, token_huy);
            await client_smtp.AuthenticateAsync(tai_khoan_smtp, mat_khau_smtp, token_huy);
            await client_smtp.SendAsync(thu, token_huy);
            await client_smtp.DisconnectAsync(true, token_huy);
            _nhat_ky.LogInformation("Đã gửi email ({LoaiEmail}) cho lịch hẹn {MaLichHen}.", thong_tin.LoaiEmail, thong_tin.MaLichHen);
        }
        catch (Exception ngoai_le)
        {
            _nhat_ky.LogWarning(ngoai_le, "Không thể gửi email ({LoaiEmail}) cho lịch hẹn {MaLichHen}.", thong_tin.LoaiEmail, thong_tin.MaLichHen);
        }
    }
}
