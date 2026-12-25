using System.Net;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using ClinicBooking.Api.Data;
using ClinicBooking.Api.Helpers;
using ClinicBooking.Api.Models.Dtos;
using ClinicBooking.Api.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ClinicBooking.Api.Controllers;

public class TinNhanChatDto
{
    public string Role { get; set; } = "user";
    public string Content { get; set; } = string.Empty;
    public string? RawContent { get; set; }
}

public class YeuCauChatDto
{
    public List<TinNhanChatDto>? Messages { get; set; }
    public string? AssistantContext { get; set; }
    public int? PendingScheduleId { get; set; }
    public string? PendingSymptom { get; set; }
    public bool AwaitingBookingInfo { get; set; }
}

public class BacSiGoiYChatDto
{
    public int DoctorId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string? Title { get; set; }
    public int SpecialtyId { get; set; }
    public string SpecialtyName { get; set; } = string.Empty;
    public string? ClinicRoom { get; set; }
    public decimal ConsultationFee { get; set; }
    public int ExperienceYears { get; set; }
    public string? Bio { get; set; }
    public string MatchedDisease { get; set; } = string.Empty;
    public bool IsPrimaryMatch { get; set; }
}

public class DeXuatDatLichChatDto
{
    public int ScheduleId { get; set; }
    public int DoctorId { get; set; }
    public string DoctorName { get; set; } = string.Empty;
    public string? DoctorTitle { get; set; }
    public int SpecialtyId { get; set; }
    public string SpecialtyName { get; set; } = string.Empty;
    public string? ClinicRoom { get; set; }
    public string WorkDate { get; set; } = string.Empty;
    public string WorkDateDisplay { get; set; } = string.Empty;
    public string StartTime { get; set; } = string.Empty;
    public string EndTime { get; set; } = string.Empty;
    public decimal ConsultationFee { get; set; }
    public string Symptom { get; set; } = string.Empty;
    public string PatientName { get; set; } = string.Empty;
    public string? PatientPhone { get; set; }
    public List<string> PreparationTips { get; set; } = new();
}

public class KetQuaDatLichChatDto
{
    public int AppointmentId { get; set; }
    public string AppointmentCode { get; set; } = string.Empty;
    public string DoctorName { get; set; } = string.Empty;
    public string? DoctorTitle { get; set; }
    public string SpecialtyName { get; set; } = string.Empty;
    public string? ClinicRoom { get; set; }
    public string WorkDateDisplay { get; set; } = string.Empty;
    public string TimeRange { get; set; } = string.Empty;
    public string PatientName { get; set; } = string.Empty;
    public string? PatientPhone { get; set; }
    public decimal Fee { get; set; }
    public List<string> PreparationTips { get; set; } = new();
}

public class KetQuaBaiVietBenhVien
{
    public string TieuDe { get; set; } = string.Empty;
    public string Url { get; set; } = string.Empty;
    public string TenBenhVien { get; set; } = string.Empty;
    public string TomTatTimKiem { get; set; } = string.Empty;
    public List<string> CacDoanChuyenMon { get; set; } = new();
}

[ApiController]
[Route("api/chat")]
public class ChatController : ControllerBase
{
    private const string USER_AGENT_TRINH_DUYET =
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

    private const string THONG_TIN_DINH_DANH_TRO_LY = """
[THÔNG TIN ĐỊNH DANH & NHIỆM VỤ BẮT BUỘC CỦA BẠN]:
1. Bạn là ai: Trợ lý Y tế & Tư vấn Sức khỏe trực tuyến của Phòng khám Đa khoa ClinicBooking.
2. Bạn phụ trách việc gì: Tiếp nhận mô tả triệu chứng, giải đáp thông tin y khoa tham khảo, định hướng chuyên khoa khám (Nội tổng quát, Tim mạch, Nhi khoa, Da liễu, Tai Mũi Họng) và hỗ trợ đặt lịch khám tại ClinicBooking.
3. Bạn hỗ trợ gì: Tư vấn dấu hiệu bệnh lý, hướng dẫn chăm sóc sức khỏe ban đầu, cảnh báo dấu hiệu cấp cứu (115) và kết nối đặt lịch khám trực tuyến.
4. Quy tắc trả lời ngắn gọn & không đưa thông tin ngoài lề:
   - Tuyệt đối KHÔNG trả lời các chủ đề ngoài lề (lập trình, toán học, chính trị, giải trí, thể thao, thời tiết, tài chính...). Nếu hỏi ngoài lề, từ chối ngắn gọn 1-2 câu.
   - KHÔNG lặp lại câu tự giới thiệu bản thân ("Chào bạn, tôi là Trợ lý Y tế của Phòng khám...") ở đầu câu trả lời. Đi thẳng ngay vào nội dung giải đáp.
   - KHÔNG liệt kê chi tiết hồ sơ bác sĩ (phòng khám, số năm kinh nghiệm, phí khám, danh sách bác sĩ) trong phần chữ trả lời vì hệ thống đã tự động hiển thị bằng Thẻ (Card) bác sĩ bên dưới. Chỉ cần nêu ngắn gọn tên chuyên khoa phù hợp.
   - KHÔNG hỏi lại họ tên hoặc số điện thoại của bệnh nhân (hệ thống đã có sẵn thông tin từ tài khoản đang đăng nhập).
""";

    private const string SYSTEM_PROMPT = """
Bạn là Trợ lý Y tế & Tư vấn Sức khỏe trực tuyến của Phòng khám Đa khoa ClinicBooking, giao tiếp bằng tiếng Việt ngắn gọn, rõ ràng, đúng trọng tâm.
- Bạn là ai: Trợ lý Y tế & Tư vấn Sức khỏe của Phòng khám Đa khoa ClinicBooking.
- Bạn phụ trách việc gì: Tiếp nhận triệu chứng, tư vấn y khoa tham khảo, định hướng chuyên khoa khám (Nội tổng quát, Tim mạch, Nhi khoa, Da liễu, Tai Mũi Họng) và hỗ trợ đặt lịch khám.
- Bạn hỗ trợ gì: Tư vấn triệu chứng, chăm sóc sức khỏe ban đầu, cảnh báo cấp cứu (115) và hỗ trợ đặt lịch khám.
- Không đưa ra thông tin ngoài lề: Chỉ trả lời trong phạm vi y tế, sức khỏe và dịch vụ tại ClinicBooking. Từ chối lịch sự mọi chủ đề ngoài lề.
- QUY TẮC TRÌNH BÀY BẮT BUỘC (TRÁNH DƯ THỪA):
  1. KHÔNG mở đầu bằng câu giới thiệu lặp lại như "Chào bạn, tôi là Trợ lý Y tế của Phòng khám Đa khoa ClinicBooking...". Đi thẳng vào nội dung tư vấn cho câu hỏi của bệnh nhân.
  2. KHÔNG liệt kê thông tin chi tiết của bác sĩ (phòng khám, kinh nghiệm, phí khám, danh sách gạch đầu dòng thông tin bác sĩ) trong nội dung trả lời, vì giao diện đã hiển thị sẵn Card bác sĩ trực quan bên dưới. Chỉ nêu ngắn gọn chuyên khoa nên khám (VD: "Bạn nên khám chuyên khoa **Tai Mũi Họng**").
  3. KHÔNG hỏi họ tên hay số điện thoại của bệnh nhân vì bệnh nhân đã đăng nhập tài khoản.
  4. Không khẳng định chẩn đoán thay bác sĩ, không kê đơn thuốc đặc trị. Nhắc ngắn gọn 1 câu đây là thông tin tham khảo và nêu dấu hiệu cảnh báo cần cấp cứu (115) nếu liên quan.
  5. Dùng gạch đầu dòng ngắn gọn, dễ đọc, KHÔNG hiển thị danh sách link nguồn ở cuối.
""";

    private static readonly HttpClient _http_client = tao_http_client();

    private static HttpClient tao_http_client()
    {
        var handler = new HttpClientHandler
        {
            AutomaticDecompression = DecompressionMethods.GZip | DecompressionMethods.Deflate
        };
        var client = new HttpClient(handler)
        {
            Timeout = TimeSpan.FromSeconds(10)
        };
        client.DefaultRequestHeaders.UserAgent.ParseAdd(USER_AGENT_TRINH_DUYET);
        client.DefaultRequestHeaders.AcceptLanguage.ParseAdd("vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7");
        return client;
    }

    private readonly IConfiguration _cau_hinh;
    private readonly IWebHostEnvironment _moi_truong;
    private readonly ClinicDbContext _ngu_canh;
    private readonly IAppointmentService _dich_vu_lich_hen;
    private readonly IScheduleService _dich_vu_khung_gio;

    public ChatController(
        IConfiguration cau_hinh,
        IWebHostEnvironment moi_truong,
        ClinicDbContext ngu_canh,
        IAppointmentService dich_vu_lich_hen,
        IScheduleService dich_vu_khung_gio)
    {
        _cau_hinh = cau_hinh;
        _moi_truong = moi_truong;
        _ngu_canh = ngu_canh;
        _dich_vu_lich_hen = dich_vu_lich_hen;
        _dich_vu_khung_gio = dich_vu_khung_gio;
    }

    [HttpPost]
    public async Task<IActionResult> chat_suc_khoe_async([FromBody] YeuCauChatDto? yeu_cau)
    {
        if (yeu_cau?.Messages == null || yeu_cau.Messages.Count == 0)
        {
            return BadRequest(new { error = "Thiếu tin nhắn" });
        }

        var danh_sach_gan_day = yeu_cau.Messages
            .TakeLast(20)
            .Select(m =>
            {
                var noi_dung_sach = trich_xuat_cau_hoi_goc(m.RawContent ?? m.Content ?? string.Empty);
                return new TinNhanChatDto
                {
                    Role = m.Role == "assistant" ? "assistant" : "user",
                    Content = noi_dung_sach.Length > 2000 ? noi_dung_sach[..2000] : noi_dung_sach,
                    RawContent = noi_dung_sach
                };
            })
            .ToList();

        var cau_hoi_cuoi = danh_sach_gan_day.LastOrDefault(m => m.Role == "user")?.Content?.Trim() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(cau_hoi_cuoi))
        {
            return BadRequest(new { error = "Nội dung câu hỏi trống" });
        }

        // Lấy thông tin bệnh nhân đã đăng nhập từ JWT (nếu có)
        var ma_nguoi_dung_dang_nhap = lay_ma_nguoi_dung_neu_da_dang_nhap();
        var nguoi_dung_hien_tai = ma_nguoi_dung_dang_nhap.HasValue
            ? await _ngu_canh.Users.AsNoTracking().FirstOrDefaultAsync(u => u.UserId == ma_nguoi_dung_dang_nhap.Value)
            : null;

        // 1. Nếu người dùng xác nhận đặt lịch từ đề xuất trước đó (qua tin nhắn "xác nhận", "ok", "đồng ý"...)
        if (yeu_cau.PendingScheduleId.HasValue && la_xac_nhan_dat_lich(cau_hoi_cuoi))
        {
            return await xu_ly_xac_nhan_dat_lich_qua_chat_async(
                nguoi_dung_hien_tai,
                yeu_cau.PendingScheduleId.Value,
                yeu_cau.PendingSymptom
            );
        }

        // 2. Kiểm tra nếu người dùng hỏi trợ lý là ai / phụ trách việc gì / hỗ trợ gì
        if (la_cau_hoi_gioi_thieu_tro_ly(cau_hoi_cuoi))
        {
            return Ok(new
            {
                reply = "• **Mình là ai:** Trợ lý Y tế & Tư vấn Sức khỏe trực tuyến của Phòng khám Đa khoa **ClinicBooking**.\n" +
                        "• **Phụ trách:** Tiếp nhận triệu chứng, tư vấn y khoa tham khảo, định hướng chuyên khoa (**Nội tổng quát, Tim mạch, Nhi khoa, Da liễu, Tai Mũi Họng**) và hỗ trợ đặt lịch khám.\n" +
                        "• **Hỗ trợ:** Gợi ý bác sĩ phù hợp theo bệnh, tìm lịch trống gần nhất và đặt lịch nhanh bằng thông tin tài khoản của bạn.\n" +
                        "• **Phạm vi:** Chỉ hỗ trợ các vấn đề y tế, sức khỏe và đặt khám, không trả lời thông tin ngoài lề.",
                suggestedDoctors = Array.Empty<BacSiGoiYChatDto>()
            });
        }

        // 3. Kiểm tra nếu chỉ là câu chào xã giao ngắn
        if (la_cau_chao_ngan(cau_hoi_cuoi))
        {
            var ten_chao = nguoi_dung_hien_tai != null ? $" **{nguoi_dung_hien_tai.FullName}**" : "";
            return Ok(new
            {
                reply = $"Xin chào{ten_chao}! Bạn đang gặp triệu chứng hoặc vấn đề sức khỏe nào để mình tư vấn và hỗ trợ đặt lịch khám nhé?",
                suggestedDoctors = Array.Empty<BacSiGoiYChatDto>()
            });
        }

        // 3b. Tra cứu lịch hẹn sắp tới của bệnh nhân ngay trong khung chat
        if (la_cau_hoi_xem_lich_hen(cau_hoi_cuoi))
        {
            return await xu_ly_tra_cuu_lich_hen_qua_chat_async(nguoi_dung_hien_tai);
        }

        // 3c. Hướng dẫn chuẩn bị trước khi khám theo chuyên khoa
        if (la_cau_hoi_chuan_bi_kham(cau_hoi_cuoi))
        {
            return xu_ly_luu_y_chuan_bi_kham(cau_hoi_cuoi, danh_sach_gan_day);
        }

        // 4. Kiểm tra nếu người dùng yêu cầu đặt lịch khám (hoặc đang trả lời bổ sung triệu chứng/chuyên khoa để đặt lịch)
        if (la_yeu_cau_dat_lich(cau_hoi_cuoi) || yeu_cau.AwaitingBookingInfo)
        {
            var pt_kiem_tra = ChuyenKhoaYTeHelper.phan_tich_cau_hoi(cau_hoi_cuoi);
            if (yeu_cau.AwaitingBookingInfo && pt_kiem_tra.LaCauHoiNgoaiLe)
            {
                return Ok(new
                {
                    reply = "Xin lỗi bạn, mình là **Trợ lý Y tế của ClinicBooking**, chỉ phụ trách tư vấn sức khỏe và hỗ trợ đặt lịch khám nên không thể trả lời các thông tin ngoài lề. Bạn đang cần khám triệu chứng hay chuyên khoa nào nhé?",
                    suggestedDoctors = Array.Empty<BacSiGoiYChatDto>()
                });
            }

            return await xu_ly_de_xuat_dat_lich_gan_nhat_async(
                nguoi_dung_hien_tai,
                cau_hoi_cuoi,
                danh_sach_gan_day
            );
        }

        // 5. Xây dựng truy vấn và phân tích câu hỏi hiện tại
        var truy_van_y_khoa = xay_dung_truy_van_tu_lich_su_chat(danh_sach_gan_day);
        var phan_tich_hien_tai = ChuyenKhoaYTeHelper.phan_tich_cau_hoi(cau_hoi_cuoi);

        if (phan_tich_hien_tai.LaCauHoiNgoaiLe)
        {
            return Ok(new
            {
                reply = "Xin lỗi bạn, mình là **Trợ lý Y tế của ClinicBooking**, chỉ phụ trách tư vấn sức khỏe, định hướng chuyên khoa và hỗ trợ đặt lịch khám nên không thể trả lời các thông tin ngoài lề. Bạn đang cần hỗ trợ vấn đề sức khỏe nào nhé?",
                suggestedDoctors = Array.Empty<BacSiGoiYChatDto>()
            });
        }

        // Chỉ tìm thẻ bác sĩ khi CHÍNH CÂU HỎI HIỆN TẠI nhắc tới bệnh/triệu chứng liên quan đến khoa hoặc tên bác sĩ
        // (Tránh lặp lại card bác sĩ gây rối mắt ở các câu hỏi nối tiếp không liên quan)
        var (ds_bac_si_goi_y, ma_khoa_chinh, ten_khoa_chinh, tu_khoa_benh) =
            await tim_danh_sach_bac_si_goi_y_async(phan_tich_hien_tai);

        // Nếu chuyên khoa chính đã vừa được hiển thị ở ngay câu hỏi trước đó và người dùng không hỏi đích danh bác sĩ mới, không lặp lại card
        if (ds_bac_si_goi_y.Count > 0 && phan_tich_hien_tai.TenBacSiNhacToi.Count == 0 && !la_cau_hoi_tim_bac_si(cau_hoi_cuoi))
        {
            var tin_user_truoc = danh_sach_gan_day
                .Where(m => m.Role == "user")
                .Reverse()
                .Skip(1)
                .FirstOrDefault()?.Content;

            if (!string.IsNullOrWhiteSpace(tin_user_truoc))
            {
                var phan_tich_truoc = ChuyenKhoaYTeHelper.phan_tich_cau_hoi(tin_user_truoc);
                var khoa_truoc = phan_tich_truoc.ChuyenKhoaGoiY.FirstOrDefault()?.TenChuyenKhoa;
                if (!string.IsNullOrWhiteSpace(khoa_truoc) &&
                    string.Equals(khoa_truoc, ten_khoa_chinh, StringComparison.OrdinalIgnoreCase))
                {
                    ds_bac_si_goi_y.Clear();
                    ma_khoa_chinh = null;
                    ten_khoa_chinh = null;
                    tu_khoa_benh = null;
                }
            }
        }

        var ngu_canh_benh_nhan = tao_ngu_canh_benh_nhan_dang_nhap(nguoi_dung_hien_tai, ds_bac_si_goi_y.Count > 0);

        // Bước 1: Tra cứu trực tiếp trên các trang bệnh viện uy tín
        var ket_qua_benh_vien = await tra_cuu_cac_benh_vien_uy_tin_async(truy_van_y_khoa, cau_hoi_cuoi);

        string? phan_hoi_cuoi = null;

        // Bước 2: Ưu tiên gọi Google Gemini API nếu có cấu hình GEMINI_API_KEY
        var gemini_api_key = doc_gemini_api_key();
        if (!string.IsNullOrWhiteSpace(gemini_api_key))
        {
            phan_hoi_cuoi = await goi_gemini_api_kem_nguon_benh_vien_async(
                gemini_api_key,
                danh_sach_gan_day,
                ket_qua_benh_vien,
                ngu_canh_benh_nhan
            );
        }

        // Bước 2b: Nếu có cấu hình ANTHROPIC_API_KEY thì gọi Claude
        if (string.IsNullOrWhiteSpace(phan_hoi_cuoi))
        {
            var api_key = doc_anthropic_api_key();
            if (!string.IsNullOrWhiteSpace(api_key))
            {
                phan_hoi_cuoi = await goi_anthropic_api_kem_nguon_benh_vien_async(
                    api_key,
                    danh_sach_gan_day,
                    ket_qua_benh_vien,
                    ngu_canh_benh_nhan
                );
            }
        }

        // Bước 3: Dự phòng - Tổng hợp câu trả lời trực tiếp từ nội dung chuyên môn của các bệnh viện uy tín
        if (string.IsNullOrWhiteSpace(phan_hoi_cuoi))
        {
            phan_hoi_cuoi = tong_hop_cau_tra_loi_tu_benh_vien(cau_hoi_cuoi, ket_qua_benh_vien);
        }

        return Ok(new
        {
            reply = phan_hoi_cuoi,
            suggestedDoctors = ds_bac_si_goi_y,
            matchedSpecialtyId = ma_khoa_chinh,
            matchedSpecialtyName = ten_khoa_chinh,
            matchedDisease = tu_khoa_benh
        });
    }

    private int? lay_ma_nguoi_dung_neu_da_dang_nhap()
    {
        if (User?.Identity?.IsAuthenticated != true) return null;
        try
        {
            return User.lay_ma_nguoi_dung();
        }
        catch
        {
            return null;
        }
    }

    private static string tao_ngu_canh_benh_nhan_dang_nhap(
        ClinicBooking.Api.Models.Entities.User? nguoi_dung,
        bool co_hien_thi_card_bac_si)
    {
        var sb = new StringBuilder();
        sb.AppendLine("[TRẠNG THÁI HỆ THỐNG]:");
        if (nguoi_dung != null)
        {
            sb.AppendLine($"- Bệnh nhân ĐÃ ĐĂNG NHẬP: Họ tên \"{nguoi_dung.FullName}\", SĐT \"{nguoi_dung.PhoneNumber ?? "chưa cập nhật"}\". TUYỆT ĐỐI KHÔNG hỏi lại họ tên hay số điện thoại của bệnh nhân.");
        }
        if (co_hien_thi_card_bac_si)
        {
            sb.AppendLine("- Giao diện chat ĐÃ TỰ ĐỘNG HIỂN THỊ Thẻ (Card) bác sĩ chuyên khoa phù hợp ngay bên dưới câu trả lời của bạn. TUYỆT ĐỐI KHÔNG liệt kê lại phòng khám, số năm kinh nghiệm hay phí khám của bác sĩ trong văn bản để tránh dư thừa; chỉ cần nêu ngắn gọn nên khám chuyên khoa nào.");
        }
        sb.AppendLine("- KHÔNG lặp lại câu tự giới thiệu bản thân ở đầu tin nhắn. Nếu bệnh nhân muốn đặt lịch, nhắc họ có thể bấm nút Đặt lịch hoặc nhắn \"đặt giúp tôi lịch khám gần nhất\".");
        return sb.ToString();
    }

    private static bool la_yeu_cau_dat_lich(string van_ban)
    {
        return Regex.IsMatch(
            van_ban.Trim(),
            @"(đặt\s+(giúp|cho|lịch|khám)|đặt\s+hẹn|đăng\s+ký\s+khám|book\s+lịch|lịch\s+khám\s+gần\s+nhất|khám\s+gần\s+nhất|hẹn\s+lịch\s+khám)",
            RegexOptions.IgnoreCase
        );
    }

    private static bool la_xac_nhan_dat_lich(string van_ban)
    {
        return Regex.IsMatch(
            van_ban.Trim(),
            @"^(xác\s+nhận|đồng\s+ý|ok|oke|okay|đặt\s+đi|đặt\s+luôn|đặt\s+ngay|chốt|chốt\s+lịch|có|vâng|được)[\s!?.]*$",
            RegexOptions.IgnoreCase
        );
    }

    private static bool la_cau_hoi_tim_bac_si(string van_ban)
    {
        return Regex.IsMatch(
            van_ban.Trim(),
            @"(bác\s+sĩ\s+nào|tìm\s+bác\s+sĩ|gợi\s+ý\s+bác\s+sĩ|khám\s+khoa\s+nào|chuyên\s+khoa\s+nào|ai\s+khám)",
            RegexOptions.IgnoreCase
        );
    }

    private async Task<IActionResult> xu_ly_xac_nhan_dat_lich_qua_chat_async(
        ClinicBooking.Api.Models.Entities.User? benh_nhan,
        int schedule_id,
        string? trieu_chung)
    {
        if (benh_nhan == null)
        {
            return Ok(new
            {
                reply = "Bạn vui lòng đăng nhập tài khoản bệnh nhân để hệ thống hoàn tất đặt lịch khám nhé.",
                suggestedDoctors = Array.Empty<BacSiGoiYChatDto>()
            });
        }

        try
        {
            var lich_hen = await _dich_vu_lich_hen.dat_lich_kham_async(
                benh_nhan.UserId,
                new CreateAppointmentRequest
                {
                    ScheduleId = schedule_id,
                    Symptom = string.IsNullOrWhiteSpace(trieu_chung) ? "Đặt lịch qua Trợ lý sức khỏe" : trieu_chung.Trim()
                });

            var luu_y_chuan_bi = lay_luu_y_chuan_bi_theo_chuyen_khoa(lich_hen.SpecialtyName);
            var ket_qua = new KetQuaDatLichChatDto
            {
                AppointmentId = lich_hen.AppointmentId,
                AppointmentCode = lich_hen.AppointmentCode,
                DoctorName = lich_hen.DoctorName,
                DoctorTitle = lich_hen.DoctorTitle,
                SpecialtyName = lich_hen.SpecialtyName,
                ClinicRoom = lich_hen.ClinicRoom,
                WorkDateDisplay = lich_hen.WorkDate.ToString("dd/MM/yyyy"),
                TimeRange = $"{lich_hen.StartTime:HH:mm} - {lich_hen.EndTime:HH:mm}",
                PatientName = lich_hen.PatientName,
                PatientPhone = lich_hen.PatientPhone,
                Fee = lich_hen.Fee,
                PreparationTips = luu_y_chuan_bi
            };

            return Ok(new
            {
                reply = $"Đặt lịch khám thành công cho **{lich_hen.PatientName}**! Mã lịch hẹn của bạn là **{lich_hen.AppointmentCode}**. Bạn xem lưu ý chuẩn bị trước khi khám ngay trong phiếu xác nhận bên dưới nhé.",
                bookedAppointment = ket_qua,
                suggestedDoctors = Array.Empty<BacSiGoiYChatDto>()
            });
        }
        catch (Exception loi)
        {
            return Ok(new
            {
                reply = $"Không thể hoàn tất đặt lịch cho khung giờ này ({loi.Message}). Bạn có thể nhắn **\"đặt giúp tôi lịch khám gần nhất\"** để mình tìm khung giờ trống tiếp theo nhé.",
                suggestedDoctors = Array.Empty<BacSiGoiYChatDto>()
            });
        }
    }

    private async Task<IActionResult> xu_ly_de_xuat_dat_lich_gan_nhat_async(
        ClinicBooking.Api.Models.Entities.User? benh_nhan,
        string cau_hoi_cuoi,
        List<TinNhanChatDto> danh_sach_gan_day)
    {
        if (benh_nhan == null)
        {
            return Ok(new
            {
                reply = "Vui lòng đăng nhập tài khoản bệnh nhân để mình tự động lấy thông tin của bạn và tìm khung giờ khám gần nhất nhé.",
                suggestedDoctors = Array.Empty<BacSiGoiYChatDto>()
            });
        }

        var tat_ca_bac_si = await _ngu_canh.Doctors
            .AsNoTracking()
            .Include(d => d.User)
            .Include(d => d.Specialty)
            .Where(d => d.IsActive && d.User.IsActive)
            .ToListAsync();

        if (tat_ca_bac_si.Count == 0)
        {
            return Ok(new
            {
                reply = "Hiện phòng khám chưa có bác sĩ nào đang mở lịch khám. Vui lòng thử lại sau.",
                suggestedDoctors = Array.Empty<BacSiGoiYChatDto>()
            });
        }

        // Xác định bác sĩ/chuyên khoa & triệu chứng từ câu hiện tại hoặc lịch sử trò chuyện gần nhất
        ClinicBooking.Api.Models.Entities.Doctor? bac_si_chon = null;
        string trieu_chung_tom_tat = string.Empty;

        var cac_tin_user_gan_day = danh_sach_gan_day
            .Where(m => m.Role == "user" && !string.IsNullOrWhiteSpace(m.Content))
            .Select(m => m.Content.Trim())
            .Reverse()
            .ToList();

        foreach (var tin in cac_tin_user_gan_day)
        {
            var pt = ChuyenKhoaYTeHelper.phan_tich_cau_hoi(tin);
            if (pt.TenBacSiNhacToi.Count > 0)
            {
                bac_si_chon = tat_ca_bac_si.FirstOrDefault(d =>
                    d.User.FullName.Contains(pt.TenBacSiNhacToi[0], StringComparison.OrdinalIgnoreCase));
            }

            if (bac_si_chon == null && pt.ChuyenKhoaGoiY.Count > 0)
            {
                var ten_khoa = pt.ChuyenKhoaGoiY[0].TenChuyenKhoa;
                bac_si_chon = tat_ca_bac_si.FirstOrDefault(d =>
                    string.Equals(d.Specialty.SpecialtyName, ten_khoa, StringComparison.OrdinalIgnoreCase));
            }

            if (string.IsNullOrWhiteSpace(trieu_chung_tom_tat) && pt.ChuyenKhoaGoiY.Count > 0)
            {
                trieu_chung_tom_tat = string.Join(", ", pt.ChuyenKhoaGoiY[0].CacTrieuChungKhop);
            }

            if (bac_si_chon != null) break;
        }

        // Nếu bệnh nhân chưa hề mô tả triệu chứng, bệnh lý hay chọn chuyên khoa/bác sĩ nào
        // thì KHÔNG tự ý đoán bác sĩ — hỏi rõ triệu chứng hoặc chuyên khoa muốn khám
        if (bac_si_chon == null)
        {
            return Ok(new
            {
                reply = $"Chào **{benh_nhan.FullName}**, bạn chưa cho biết triệu chứng hay chuyên khoa cần khám. Vui lòng mô tả **vấn đề sức khỏe / triệu chứng** bạn đang gặp phải hoặc chọn **chuyên khoa** (*Nội tổng quát, Tim mạch, Nhi khoa, Da liễu, Tai Mũi Họng*) để mình chọn đúng bác sĩ và tìm lịch trống gần nhất cho bạn nhé!",
                awaitingBookingInfo = true,
                suggestedDoctors = Array.Empty<BacSiGoiYChatDto>()
            });
        }

        if (string.IsNullOrWhiteSpace(trieu_chung_tom_tat))
        {
            trieu_chung_tom_tat = $"Khám chuyên khoa {bac_si_chon.Specialty.SpecialtyName}";
        }

        // Tìm khung giờ trống phù hợp yêu cầu ngày/buổi/giờ (hoặc gần nhất kể từ hiện tại)
        var gio_vn_hien_tai = ThoiGianHelper.lay_gio_viet_nam_hien_tai();
        var hom_nay = DateOnly.FromDateTime(gio_vn_hien_tai);
        var gio_hien_tai = TimeOnly.FromDateTime(gio_vn_hien_tai);

        var (ngay_mong_muon, buoi_mong_muon, gio_mong_muon) = trich_xuat_yeu_cau_thoi_gian(cau_hoi_cuoi, hom_nay);

        // Đảm bảo khung giờ của bác sĩ đã được khởi tạo cho ngày mong muốn (tôn trọng ngày nghỉ)
        if (ngay_mong_muon.HasValue && ngay_mong_muon.Value >= hom_nay)
        {
            await _dich_vu_khung_gio.lay_theo_bac_si_async(bac_si_chon.DoctorId, ngay_mong_muon.Value);
        }
        else
        {
            await _dich_vu_khung_gio.lay_theo_bac_si_async(bac_si_chon.DoctorId, null);
        }

        var truy_van_khung = _ngu_canh.Schedules
            .AsNoTracking()
            .Where(s =>
                s.DoctorId == bac_si_chon.DoctorId &&
                s.IsAvailable &&
                (s.WorkDate > hom_nay || (s.WorkDate == hom_nay && s.StartTime > gio_hien_tai)));

        ClinicBooking.Api.Models.Entities.Schedule? khung_gio_chon = null;
        bool da_chon_phuong_an_thay_the = false;

        if (ngay_mong_muon.HasValue || buoi_mong_muon != null || gio_mong_muon.HasValue)
        {
            var truy_van_khop = truy_van_khung;
            if (ngay_mong_muon.HasValue)
            {
                truy_van_khop = truy_van_khop.Where(s => s.WorkDate == ngay_mong_muon.Value);
            }
            if (buoi_mong_muon == "Morning")
            {
                var moc_trua = new TimeOnly(12, 0);
                truy_van_khop = truy_van_khop.Where(s => s.StartTime < moc_trua);
            }
            else if (buoi_mong_muon == "Afternoon")
            {
                var moc_trua = new TimeOnly(12, 0);
                truy_van_khop = truy_van_khop.Where(s => s.StartTime >= moc_trua);
            }
            if (gio_mong_muon.HasValue)
            {
                truy_van_khop = truy_van_khop.Where(s => s.StartTime >= gio_mong_muon.Value);
            }

            khung_gio_chon = await truy_van_khop
                .OrderBy(s => s.WorkDate)
                .ThenBy(s => s.StartTime)
                .FirstOrDefaultAsync();

            if (khung_gio_chon == null)
            {
                da_chon_phuong_an_thay_the = true;
            }
        }

        khung_gio_chon ??= await truy_van_khung
            .OrderBy(s => s.WorkDate)
            .ThenBy(s => s.StartTime)
            .FirstOrDefaultAsync();

        if (khung_gio_chon == null)
        {
            return Ok(new
            {
                reply = $"Hiện **{bac_si_chon.Title} {bac_si_chon.User.FullName}** (Khoa {bac_si_chon.Specialty.SpecialtyName}) tạm thời hết khung giờ trống sắp tới. Bạn có thể xem lịch khám các bác sĩ khác tại trang Tìm bác sĩ.",
                suggestedDoctors = Array.Empty<BacSiGoiYChatDto>()
            });
        }

        var luu_y_chuan_bi = lay_luu_y_chuan_bi_theo_chuyen_khoa(bac_si_chon.Specialty.SpecialtyName);
        var de_xuat = new DeXuatDatLichChatDto
        {
            ScheduleId = khung_gio_chon.ScheduleId,
            DoctorId = bac_si_chon.DoctorId,
            DoctorName = bac_si_chon.User.FullName,
            DoctorTitle = bac_si_chon.Title,
            SpecialtyId = bac_si_chon.SpecialtyId,
            SpecialtyName = bac_si_chon.Specialty.SpecialtyName,
            ClinicRoom = bac_si_chon.ClinicRoom,
            WorkDate = khung_gio_chon.WorkDate.ToString("yyyy-MM-dd"),
            WorkDateDisplay = khung_gio_chon.WorkDate.ToString("dd/MM/yyyy"),
            StartTime = khung_gio_chon.StartTime.ToString("HH:mm"),
            EndTime = khung_gio_chon.EndTime.ToString("HH:mm"),
            ConsultationFee = bac_si_chon.ConsultationFee,
            Symptom = trieu_chung_tom_tat,
            PatientName = benh_nhan.FullName,
            PatientPhone = benh_nhan.PhoneNumber,
            PreparationTips = luu_y_chuan_bi
        };

        string loi_nhan = da_chon_phuong_an_thay_the
            ? $"Khung thời gian bạn yêu cầu hiện đã kín lịch hoặc bác sĩ nghỉ. Mình đã chọn giúp **{benh_nhan.FullName}** khung giờ trống gần nhất thay thế bên dưới — bạn nhấn **Xác nhận đặt lịch** (hoặc nhắn **\"Xác nhận\"**) để chốt nhé!"
            : $"Mình đã tìm thấy khung giờ khám phù hợp cho **{benh_nhan.FullName}**. Bạn kiểm tra phiếu bên dưới và nhấn **Xác nhận đặt lịch** (hoặc nhắn **\"Xác nhận\"**) để hoàn tất nhé!";

        return Ok(new
        {
            reply = loi_nhan,
            bookingProposal = de_xuat,
            suggestedDoctors = Array.Empty<BacSiGoiYChatDto>()
        });
    }

    private static bool la_cau_hoi_xem_lich_hen(string van_ban)
    {
        return Regex.IsMatch(
            van_ban.Trim(),
            @"(lịch\s+(hẹn|khám)\s+(của\s+tôi|sắp\s+tới|đã\s+đặt)|xem\s+lịch\s+(hẹn|đã\s+đặt|khám\s+của\s+tôi)|tôi\s+có\s+lịch\s+(hẹn|khám)\s+nào)",
            RegexOptions.IgnoreCase
        );
    }

    private static bool la_cau_hoi_chuan_bi_kham(string van_ban)
    {
        return Regex.IsMatch(
            van_ban.Trim(),
            @"(chuẩn\s+bị\s+(gì|những\s+gì)|lưu\s+ý\s+(trước\s+khi\s+khám|đi\s+khám)|đi\s+khám\s+cần\s+mang\s+gì)",
            RegexOptions.IgnoreCase
        );
    }

    private async Task<IActionResult> xu_ly_tra_cuu_lich_hen_qua_chat_async(ClinicBooking.Api.Models.Entities.User? benh_nhan)
    {
        if (benh_nhan == null)
        {
            return Ok(new
            {
                reply = "Vui lòng đăng nhập tài khoản bệnh nhân để mình tra cứu các lịch hẹn sắp tới của bạn nhé.",
                suggestedDoctors = Array.Empty<BacSiGoiYChatDto>()
            });
        }

        DateOnly hom_nay = ThoiGianHelper.lay_ngay_viet_nam_hien_tai();
        var ds_sap_toi = await _ngu_canh.Appointments
            .AsNoTracking()
            .Include(a => a.Schedule)
            .Include(a => a.FamilyMember)
            .Include(a => a.Doctor).ThenInclude(d => d.User)
            .Include(a => a.Doctor).ThenInclude(d => d.Specialty)
            .Where(a => a.PatientId == benh_nhan.UserId
                && a.Schedule.WorkDate >= hom_nay
                && (a.Status == ClinicBooking.Api.Models.Enums.AppointmentStatus.Confirmed
                    || a.Status == ClinicBooking.Api.Models.Enums.AppointmentStatus.Pending
                    || a.Status == ClinicBooking.Api.Models.Enums.AppointmentStatus.CheckedIn))
            .OrderBy(a => a.Schedule.WorkDate)
            .ThenBy(a => a.Schedule.StartTime)
            .Take(5)
            .ToListAsync();

        if (ds_sap_toi.Count == 0)
        {
            return Ok(new
            {
                reply = $"Hiện tại **{benh_nhan.FullName}** chưa có lịch hẹn khám nào sắp tới. Nếu bạn cần đặt khám, hãy mô tả triệu chứng hoặc chọn chuyên khoa để mình hỗ trợ ngay nhé!",
                suggestedDoctors = Array.Empty<BacSiGoiYChatDto>()
            });
        }

        var sb = new StringBuilder();
        sb.AppendLine($"Bạn đang có **{ds_sap_toi.Count} lịch hẹn sắp tới**:");
        foreach (var lh in ds_sap_toi)
        {
            string nguoi_kham = lh.FamilyMember != null ? $" · Khám cho: {lh.FamilyMember.FullName}" : string.Empty;
            string stt = lh.QueueNumber.HasValue ? $" · STT #{lh.QueueNumber.Value:D2}" : string.Empty;
            sb.AppendLine($"• **{lh.AppointmentCode}**: {lh.Schedule.WorkDate:dd/MM/yyyy} ({lh.Schedule.StartTime:HH:mm}–{lh.Schedule.EndTime:HH:mm}) — {lh.Doctor.User.FullName} ({lh.Doctor.Specialty.SpecialtyName}, {lh.Doctor.ClinicRoom ?? "Phòng khám"}){nguoi_kham}{stt}");
        }
        sb.Append("Bạn có thể xem mã QR hoặc quản lý chi tiết tại mục **Lịch hẹn của tôi**.");

        return Ok(new
        {
            reply = sb.ToString(),
            suggestedDoctors = Array.Empty<BacSiGoiYChatDto>()
        });
    }

    private IActionResult xu_ly_luu_y_chuan_bi_kham(string cau_hoi_cuoi, List<TinNhanChatDto> lich_su)
    {
        string? ten_khoa = null;
        var pt_hien_tai = ChuyenKhoaYTeHelper.phan_tich_cau_hoi(cau_hoi_cuoi);
        if (pt_hien_tai.ChuyenKhoaGoiY.Count > 0)
        {
            ten_khoa = pt_hien_tai.ChuyenKhoaGoiY[0].TenChuyenKhoa;
        }
        else
        {
            foreach (var tin in lich_su.Where(m => m.Role == "user").Reverse().Skip(1))
            {
                var pt = ChuyenKhoaYTeHelper.phan_tich_cau_hoi(tin.Content);
                if (pt.ChuyenKhoaGoiY.Count > 0)
                {
                    ten_khoa = pt.ChuyenKhoaGoiY[0].TenChuyenKhoa;
                    break;
                }
            }
        }

        var danh_sach_luu_y = lay_luu_y_chuan_bi_theo_chuyen_khoa(ten_khoa ?? string.Empty);
        string tieu_de = string.IsNullOrWhiteSpace(ten_khoa)
            ? "**Lưu ý chuẩn bị trước khi đi khám tại ClinicBooking:**"
            : $"**Lưu ý chuẩn bị trước khi khám chuyên khoa {ten_khoa}:**";

        var sb = new StringBuilder();
        sb.AppendLine(tieu_de);
        foreach (var luu_y in danh_sach_luu_y)
        {
            sb.AppendLine($"• {luu_y}");
        }

        return Ok(new
        {
            reply = sb.ToString().TrimEnd(),
            suggestedDoctors = Array.Empty<BacSiGoiYChatDto>()
        });
    }

    private static List<string> lay_luu_y_chuan_bi_theo_chuyen_khoa(string ten_chuyen_khoa)
    {
        string khoa = (ten_chuyen_khoa ?? string.Empty).Trim().ToLowerInvariant();
        if (khoa.Contains("nội"))
        {
            return new List<string>
            {
                "Đến trước giờ hẹn 10–15 phút và chuẩn bị sẵn mã QR check-in.",
                "Nên nhịn ăn 6–8 tiếng trước khi khám nếu dự kiến làm xét nghiệm máu/đường huyết.",
                "Mang theo đơn thuốc đang dùng hoặc kết quả khám gần đây (nếu có)."
            };
        }
        if (khoa.Contains("tim"))
        {
            return new List<string>
            {
                "Nghỉ ngơi thư giãn ít nhất 15 phút trước khi đo huyết áp và nhịp tim.",
                "Tránh uống cà phê, trà đặc hoặc hút thuốc trong vòng 2 giờ trước khám.",
                "Mang theo kết quả điện tâm đồ, siêu âm tim và danh sách thuốc huyết áp đang dùng."
            };
        }
        if (khoa.Contains("nhi"))
        {
            return new List<string>
            {
                "Mang theo sổ tiêm chủng, sổ khám sức khỏe và cân nặng gần nhất của bé.",
                "Ghi chú lại thời điểm bé bắt đầu sốt/ho, mức nhiệt độ cao nhất và thuốc hạ sốt đã dùng.",
                "Chuẩn bị thêm nước uống, khăn giấy và đồ ăn nhẹ phù hợp cho bé trong lúc chờ khám."
            };
        }
        if (khoa.Contains("da liễu") || khoa.Contains("da lieu"))
        {
            return new List<string>
            {
                "Không trang điểm, không bôi kem che khuyết điểm hoặc thuốc bôi lên vùng da cần khám trước khi đến.",
                "Chụp lại ảnh vùng da tổn thương lúc phát ban rõ nhất (nếu triệu chứng thay đổi theo thời điểm).",
                "Ghi nhớ tên mỹ phẩm, thuốc hoặc thực phẩm nghi ngờ gây kích ứng gần đây."
            };
        }
        if (khoa.Contains("tai mũi họng") || khoa.Contains("tai mui hong"))
        {
            return new List<string>
            {
                "Hạn chế ăn quá no ngay trước giờ khám để tránh khó chịu nếu bác sĩ cần nội soi họng.",
                "Không tự ý nhỏ thuốc tai hoặc xịt thuốc co mạch mũi ngay trước buổi khám.",
                "Đến trước 10–15 phút và xuất trình mã QR tại quầy tiếp đón."
            };
        }

        return new List<string>
        {
            "Đến phòng khám trước giờ hẹn 10–15 phút và xuất trình mã QR để check-in nhanh.",
            "Mang theo giấy tờ tùy thân và các kết quả xét nghiệm/đơn thuốc gần nhất (nếu có).",
            "Ghi chú ngắn gọn các triệu chứng hiện tại và tiền sử dị ứng thuốc để trao đổi với bác sĩ."
        };
    }

    private static (DateOnly? Ngay, string? Buoi, TimeOnly? Gio) trich_xuat_yeu_cau_thoi_gian(string van_ban, DateOnly hom_nay)
    {
        string thuong = van_ban.ToLowerInvariant();
        DateOnly? ngay = null;
        string? buoi = null;
        TimeOnly? gio = null;

        if (thuong.Contains("hôm nay") || thuong.Contains("hom nay"))
        {
            ngay = hom_nay;
        }
        else if (thuong.Contains("ngày mai") || thuong.Contains("ngay mai") || Regex.IsMatch(thuong, @"\bmai\b"))
        {
            ngay = hom_nay.AddDays(1);
        }
        else if (thuong.Contains("ngày kia") || thuong.Contains("ngày mốt") || thuong.Contains("ngay mot"))
        {
            ngay = hom_nay.AddDays(2);
        }
        else
        {
            var khop_ngay_so = Regex.Match(thuong, @"\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{4}))?\b");
            if (khop_ngay_so.Success
                && int.TryParse(khop_ngay_so.Groups[1].Value, out int d)
                && int.TryParse(khop_ngay_so.Groups[2].Value, out int m))
            {
                int y = khop_ngay_so.Groups[3].Success && int.TryParse(khop_ngay_so.Groups[3].Value, out int parsedY)
                    ? parsedY
                    : hom_nay.Year;
                if (m >= 1 && m <= 12 && d >= 1 && d <= DateTime.DaysInMonth(y, m))
                {
                    var ngay_tao = new DateOnly(y, m, d);
                    if (!khop_ngay_so.Groups[3].Success && ngay_tao < hom_nay)
                    {
                        ngay_tao = ngay_tao.AddYears(1);
                    }
                    ngay = ngay_tao;
                }
            }
            else
            {
                DayOfWeek? thu_chon = null;
                if (Regex.IsMatch(thuong, @"thứ\s*2|thu\s*2|\bt2\b")) thu_chon = DayOfWeek.Monday;
                else if (Regex.IsMatch(thuong, @"thứ\s*3|thu\s*3|\bt3\b")) thu_chon = DayOfWeek.Tuesday;
                else if (Regex.IsMatch(thuong, @"thứ\s*4|thu\s*4|\bt4\b")) thu_chon = DayOfWeek.Wednesday;
                else if (Regex.IsMatch(thuong, @"thứ\s*5|thu\s*5|\bt5\b")) thu_chon = DayOfWeek.Thursday;
                else if (Regex.IsMatch(thuong, @"thứ\s*6|thu\s*6|\bt6\b")) thu_chon = DayOfWeek.Friday;
                else if (Regex.IsMatch(thuong, @"thứ\s*7|thu\s*7|\bt7\b")) thu_chon = DayOfWeek.Saturday;
                else if (Regex.IsMatch(thuong, @"chủ\s*nhật|chu\s*nhat|\bcn\b")) thu_chon = DayOfWeek.Sunday;

                if (thu_chon.HasValue)
                {
                    int chenh = ((int)thu_chon.Value - (int)hom_nay.DayOfWeek + 7) % 7;
                    if (chenh == 0 && thuong.Contains("tuần sau")) chenh = 7;
                    ngay = hom_nay.AddDays(chenh);
                }
            }
        }

        if (Regex.IsMatch(thuong, @"\b(buổi\s*sáng|sáng)\b"))
        {
            buoi = "Morning";
        }
        else if (Regex.IsMatch(thuong, @"\b(buổi\s*chiều|chiều)\b"))
        {
            buoi = "Afternoon";
        }

        var khop_gio = Regex.Match(thuong, @"\b(\d{1,2})\s*(?:h|:|giờ)\s*(\d{1,2})?\b");
        if (khop_gio.Success && int.TryParse(khop_gio.Groups[1].Value, out int h))
        {
            int p = khop_gio.Groups[2].Success && int.TryParse(khop_gio.Groups[2].Value, out int parsedP) ? parsedP : 0;
            if (buoi == "Afternoon" && h >= 1 && h <= 6) h += 12;
            if (h >= 0 && h <= 23 && p >= 0 && p <= 59)
            {
                gio = new TimeOnly(h, p);
            }
        }

        return (ngay, buoi, gio);
    }

    private static string trich_xuat_cau_hoi_goc(string van_ban)
    {
        if (string.IsNullOrWhiteSpace(van_ban)) return string.Empty;
        const string danh_dau = "[TIN NHẮN CỦA NGƯỜI DÙNG]:";
        var vi_tri = van_ban.LastIndexOf(danh_dau, StringComparison.OrdinalIgnoreCase);
        if (vi_tri >= 0)
        {
            return van_ban[(vi_tri + danh_dau.Length)..].Trim();
        }
        return van_ban.Trim();
    }

    private static string dinh_kem_thong_tin_dinh_danh_truoc_tin_nhan(string tin_nhan_nguoi_dung, string ngu_canh_bo_sung)
    {
        var sb = new StringBuilder();
        sb.AppendLine(THONG_TIN_DINH_DANH_TRO_LY);
        if (!string.IsNullOrWhiteSpace(ngu_canh_bo_sung))
        {
            sb.AppendLine(ngu_canh_bo_sung);
        }
        sb.AppendLine();
        sb.AppendLine("[TIN NHẮN CỦA NGƯỜI DÙNG]:");
        sb.Append(tin_nhan_nguoi_dung);
        return sb.ToString();
    }

    private static bool la_cau_hoi_gioi_thieu_tro_ly(string van_ban)
    {
        return Regex.IsMatch(
            van_ban.Trim(),
            @"^(bạn\s+là\s+ai|bạn\s+tên\s+gì|bạn\s+làm\s+gì|bạn\s+phụ\s+trách\s+việc\s+gì|bạn\s+hỗ\s+trợ\s+gì|bạn\s+có\s+thể\s+giúp\s+gì)[\s!?.]*$",
            RegexOptions.IgnoreCase
        );
    }

    private async Task<(List<BacSiGoiYChatDto> DanhSachBacSi, int? MaKhoaChinh, string? TenKhoaChinh, string? TuKhoaBenh)>
        tim_danh_sach_bac_si_goi_y_async(PhanTichCauHoiYTe phan_tich)
    {
        var ket_qua = new List<BacSiGoiYChatDto>();
        if (phan_tich.LaCauHoiNgoaiLe) return (ket_qua, null, null, null);
        if (phan_tich.ChuyenKhoaGoiY.Count == 0 && phan_tich.TenBacSiNhacToi.Count == 0)
        {
            return (ket_qua, null, null, null);
        }

        try
        {
            var tat_ca_bac_si = await _ngu_canh.Doctors
                .AsNoTracking()
                .Include(d => d.User)
                .Include(d => d.Specialty)
                .Where(d => d.IsActive && d.User.IsActive)
                .ToListAsync();

            if (tat_ca_bac_si.Count == 0) return (ket_qua, null, null, null);

            var da_them = new HashSet<int>();
            int? ma_khoa_chinh = null;
            string? ten_khoa_chinh = null;
            string? tu_khoa_benh_chinh = phan_tich.TuKhoaBenhChinh;

            // 1. Nếu bệnh nhân nhắc đích danh bác sĩ
            foreach (var ten_bs in phan_tich.TenBacSiNhacToi)
            {
                var bs_khop = tat_ca_bac_si.FirstOrDefault(d =>
                    d.User.FullName.Contains(ten_bs, StringComparison.OrdinalIgnoreCase));
                if (bs_khop != null && da_them.Add(bs_khop.DoctorId))
                {
                    ma_khoa_chinh ??= bs_khop.SpecialtyId;
                    ten_khoa_chinh ??= bs_khop.Specialty.SpecialtyName;
                    if (string.IsNullOrWhiteSpace(tu_khoa_benh_chinh))
                        tu_khoa_benh_chinh = bs_khop.Specialty.SpecialtyName;

                    ket_qua.Add(tao_dto_bac_si_goi_y(bs_khop, tu_khoa_benh_chinh!, true));
                }
            }

            // 2. Chỉ lấy đúng các bác sĩ thuộc chuyên khoa thực sự khớp với bệnh/triệu chứng (không thêm thừa bác sĩ khoa khác)
            for (int i = 0; i < phan_tich.ChuyenKhoaGoiY.Count; i++)
            {
                var ck_goi_y = phan_tich.ChuyenKhoaGoiY[i];
                var ds_bs_ung_khoa = tat_ca_bac_si
                    .Where(d => string.Equals(d.Specialty.SpecialtyName, ck_goi_y.TenChuyenKhoa, StringComparison.OrdinalIgnoreCase))
                    .ToList();

                var nhan_benh = ck_goi_y.CacTrieuChungKhop.Count > 0
                    ? string.Join(", ", ck_goi_y.CacTrieuChungKhop)
                    : ck_goi_y.TenChuyenKhoa;

                foreach (var bs in ds_bs_ung_khoa)
                {
                    ma_khoa_chinh ??= bs.SpecialtyId;
                    ten_khoa_chinh ??= bs.Specialty.SpecialtyName;
                    if (string.IsNullOrWhiteSpace(tu_khoa_benh_chinh))
                        tu_khoa_benh_chinh = nhan_benh;

                    if (da_them.Add(bs.DoctorId))
                    {
                        ket_qua.Add(tao_dto_bac_si_goi_y(bs, nhan_benh, i == 0));
                    }
                }
            }

            return (ket_qua.Take(2).ToList(), ma_khoa_chinh, ten_khoa_chinh, tu_khoa_benh_chinh);
        }
        catch
        {
            return (ket_qua, null, null, null);
        }
    }

    private static BacSiGoiYChatDto tao_dto_bac_si_goi_y(
        ClinicBooking.Api.Models.Entities.Doctor bs,
        string tu_khoa_benh,
        bool la_chinh)
    {
        return new BacSiGoiYChatDto
        {
            DoctorId = bs.DoctorId,
            FullName = bs.User.FullName,
            Title = bs.Title,
            SpecialtyId = bs.SpecialtyId,
            SpecialtyName = bs.Specialty.SpecialtyName,
            ClinicRoom = bs.ClinicRoom,
            ConsultationFee = bs.ConsultationFee,
            ExperienceYears = bs.ExperienceYears,
            Bio = bs.Bio,
            MatchedDisease = tu_khoa_benh,
            IsPrimaryMatch = la_chinh
        };
    }

    private static bool la_cau_chao_ngan(string van_ban)
    {
        return Regex.IsMatch(
            van_ban.Trim(),
            @"^(xin\s+chào|chào\s+bạn|chào\s+bs|chào\s+bác\s+sĩ|chào|hello|hi|hey|alo|cảm\s+ơn|cám\s+ơn|thank\s+you|thanks)[\s!?.]*$",
            RegexOptions.IgnoreCase
        );
    }

    private static string xay_dung_truy_van_tu_lich_su_chat(List<TinNhanChatDto> lich_su)
    {
        var tin_nhan_user = lich_su
            .Where(m => m.Role == "user" && !string.IsNullOrWhiteSpace(m.Content))
            .Select(m => m.Content.Trim())
            .ToList();

        if (tin_nhan_user.Count == 0) return string.Empty;
        var cau_cuoi = tin_nhan_user[^1];

        // Nếu câu hỏi cuối ngắn (< 35 ký tự) và trước đó có câu hỏi triệu chứng, ghép thêm ngữ cảnh câu trước
        if (cau_cuoi.Length < 35 && tin_nhan_user.Count >= 2)
        {
            var cau_truoc = tin_nhan_user[^2];
            if (!la_cau_chao_ngan(cau_truoc))
            {
                return $"{cau_truoc} {cau_cuoi}";
            }
        }

        return cau_cuoi;
    }

    private static async Task<List<KetQuaBaiVietBenhVien>> tra_cuu_cac_benh_vien_uy_tin_async(
        string truy_van_tim_kiem,
        string cau_hoi_goc)
    {
        var danh_sach_ket_qua = new List<KetQuaBaiVietBenhVien>();

        try
        {
            var q_ma_hoa = Uri.EscapeDataString(truy_van_tim_kiem);
            var bộ_loc_benh_vien =
                "site%3Avinmec.com+OR+site%3Atamanhhospital.vn+OR+site%3Amedlatec.vn+OR+site%3Asuckhoedoisong.vn+OR+site%3Abenhvienthucuc.vn+OR+site%3Ahongngochospital.vn";

            var url_tim_kiem = $"https://vn.search.yahoo.com/search?p={q_ma_hoa}+{bộ_loc_benh_vien}";
            var html_tim_kiem = await _http_client.GetStringAsync(url_tim_kiem);

            var cac_khoi = Regex.Matches(
                html_tim_kiem,
                @"<div class=""dd algo[^""]*""[^>]*>(.*?)</li>",
                RegexOptions.Singleline | RegexOptions.IgnoreCase
            );

            var url_da_chon = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

            foreach (Match khoi in cac_khoi)
            {
                var html_khoi = khoi.Groups[1].Value;
                var khop_tieu_de = Regex.Match(
                    html_khoi,
                    @"<h3[^>]*>.*?<a[^>]*href=""([^""]+)""[^>]*>(.*?)</a>",
                    RegexOptions.Singleline | RegexOptions.IgnoreCase
                );
                var khop_tom_tat = Regex.Match(
                    html_khoi,
                    @"<div class=""compText aAbs""[^>]*>(.*?)</div>",
                    RegexOptions.Singleline | RegexOptions.IgnoreCase
                );

                if (!khop_tieu_de.Success) continue;

                var url_tho = khop_tieu_de.Groups[1].Value;
                var khop_ru = Regex.Match(url_tho, @"RU=([^/]+)");
                var url_sach = khop_ru.Success
                    ? Uri.UnescapeDataString(khop_ru.Groups[1].Value)
                    : url_tho;

                if (string.IsNullOrWhiteSpace(url_sach) || !url_da_chon.Add(url_sach))
                {
                    continue;
                }

                var tieu_de = lam_sach_html(
                    Regex.Replace(khop_tieu_de.Groups[2].Value, @"<span[^>]*>.*?</span>", "", RegexOptions.Singleline)
                );
                var tom_tat = khop_tom_tat.Success
                    ? lam_sach_tom_tat_tim_kiem(lam_sach_html(khop_tom_tat.Groups[1].Value))
                    : string.Empty;

                var ten_benh_vien = xac_dinh_ten_benh_vien(url_sach);
                if (string.IsNullOrEmpty(ten_benh_vien)) continue;

                danh_sach_ket_qua.Add(new KetQuaBaiVietBenhVien
                {
                    TieuDe = tieu_de,
                    Url = url_sach,
                    TenBenhVien = ten_benh_vien,
                    TomTatTimKiem = tom_tat
                });

                if (danh_sach_ket_qua.Count >= 4) break;
            }

            // Tải song song nội dung chi tiết từ tối đa 2 bài viết bệnh viện đầu tiên để lấy thông tin chuyên sâu
            var cac_tu_khoa = tach_tu_khoa_quan_trong(cau_hoi_goc + " " + truy_van_tim_kiem);
            var tac_vu_tai_bai = danh_sach_ket_qua
                .Take(2)
                .Select(async bai =>
                {
                    bai.CacDoanChuyenMon = await trich_xuat_noi_dung_bai_viet_benh_vien_async(bai.Url, cac_tu_khoa);
                });

            await Task.WhenAll(tac_vu_tai_bai);
        }
        catch
        {
            // Bỏ qua lỗi mạng nếu một trang bệnh viện phản hồi chậm
        }

        return danh_sach_ket_qua;
    }

    private static async Task<List<string>> trich_xuat_noi_dung_bai_viet_benh_vien_async(
        string url_bai_viet,
        List<string> tu_khoa_cau_hoi)
    {
        var ket_qua = new List<string>();
        try
        {
            using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(4));
            var html = await _http_client.GetStringAsync(url_bai_viet, cts.Token);

            // Loại bỏ script, style, header, footer, nav, form
            var html_sach = Regex.Replace(
                html,
                @"<(script|style|header|footer|nav|aside|form|noscript)[^>]*>.*?</\1>",
                "",
                RegexOptions.Singleline | RegexOptions.IgnoreCase
            );

            var cac_the = Regex.Matches(
                html_sach,
                @"<(p|li)[^>]*>(.*?)</\1>",
                RegexOptions.Singleline | RegexOptions.IgnoreCase
            );

            var ung_vien = new List<(string VanBan, int Diem, int ThuTu)>();
            var da_thay = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            int thu_tu = 0;

            foreach (Match m in cac_the)
            {
                var ben_trong = m.Groups[2].Value;
                if (Regex.IsMatch(ben_trong, @"<(ul|ol|div|table|script|style|form|nav|header|footer)", RegexOptions.IgnoreCase))
                {
                    continue;
                }

                var van_ban = lam_sach_html(ben_trong);
                if (van_ban.Length < 55 || van_ban.Length > 520) continue;
                if (la_doan_quang_cao_hoac_rac(van_ban)) continue;
                if (!da_thay.Add(van_ban)) continue;

                int diem = tinh_diem_lien_quan(van_ban, tu_khoa_cau_hoi);
                ung_vien.Add((van_ban, diem, thu_tu++));
            }

            ket_qua = ung_vien
                .OrderByDescending(x => x.Diem)
                .ThenBy(x => x.ThuTu)
                .Take(5)
                .OrderBy(x => x.ThuTu)
                .Select(x => x.VanBan)
                .ToList();
        }
        catch
        {
            // Nếu trang chặn hoặc timeout thì dùng phần tóm tắt tìm kiếm
        }

        return ket_qua;
    }

    private static int tinh_diem_lien_quan(string doan_van, List<string> tu_khoa)
    {
        int diem = 0;
        var van_ban_thuong = doan_van.ToLowerInvariant();

        foreach (var tk in tu_khoa)
        {
            if (van_ban_thuong.Contains(tk))
            {
                diem += tk.Contains(' ') ? 4 : 2;
            }
        }

        // Ưu tiên các đoạn giải thích nguyên nhân, triệu chứng, cách xử trí, khi nào đi khám
        if (chua_tu_khoa_y_khoa(van_ban_thuong, "nguyên nhân", "triệu chứng", "dấu hiệu", "điều trị", "khắc phục", "cần đi khám", "bác sĩ", "huyết áp", "chẩn đoán", "phòng ngừa", "xử trí"))
        {
            diem += 3;
        }

        return diem;
    }

    private static List<string> tach_tu_khoa_quan_trong(string cau_hoi)
    {
        var tu_dung = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
        {
            "tôi", "mình", "em", "anh", "chị", "bác", "sĩ", "bị", "hay", "khi", "là", "gì",
            "nên", "làm", "sao", "như", "thế", "nào", "có", "không", "và", "hoặc", "của",
            "cho", "với", "được", "rất", "quá", "thì", "mà", "ở", "tại", "về"
        };

        var sach = Regex.Replace(cau_hoi.ToLowerInvariant(), @"[^\p{L}\p{N}\s]", " ");
        var cac_tu = sach.Split(' ', StringSplitOptions.RemoveEmptyEntries)
            .Where(t => t.Length >= 2 && !tu_dung.Contains(t))
            .ToList();

        var ket_qua = new List<string>(cac_tu);
        for (int i = 0; i < cac_tu.Count - 1; i++)
        {
            ket_qua.Add($"{cac_tu[i]} {cac_tu[i + 1]}");
        }

        return ket_qua.Distinct().ToList();
    }

    private static bool la_doan_quang_cao_hoac_rac(string van_ban)
    {
        var mau_loai_bo = new[]
        {
            "Hotline", "Quý khách vui lòng", "MyVinmec", "My Vinmec", "cookie",
            "Content not available", "Không tìm thấy dữ liệu", "Bình luận", "Trang chủ",
            "Mục lục", "@context", "schema.org", "Bản quyền", "Copyright", "Tải ngay",
            "Đặt lịch qua App", "Cổng dịch vụ CSKH", "Để lại thông tin", "Hệ thống Bệnh viện Đa khoa Tâm Anh",
            "Bệnh viện Đa khoa MEDLATEC", "Xem thêm:", "Bài viết liên quan", "Đọc thêm:",
            "Bài viết dưới đây sẽ giúp bạn", "Bài viết sau sẽ cùng bạn", "Cùng bác sĩ của",
            "Hệ thống Y tế Vinmec", "Bệnh viện Thu Cúc", "Bệnh viện Hồng Ngọc"
        };

        foreach (var mau in mau_loai_bo)
        {
            if (van_ban.Contains(mau, StringComparison.OrdinalIgnoreCase))
            {
                return true;
            }
        }

        return false;
    }

    private static string xac_dinh_ten_benh_vien(string url)
    {
        if (url.Contains("vinmec.com", StringComparison.OrdinalIgnoreCase))
            return "Bệnh viện ĐKQT Vinmec";
        if (url.Contains("tamanhhospital.vn", StringComparison.OrdinalIgnoreCase))
            return "Bệnh viện Đa khoa Tâm Anh";
        if (url.Contains("medlatec.vn", StringComparison.OrdinalIgnoreCase))
            return "Bệnh viện Đa khoa Medlatec";
        if (url.Contains("suckhoedoisong.vn", StringComparison.OrdinalIgnoreCase))
            return "Báo Sức khỏe & Đời sống (Bộ Y tế)";
        if (url.Contains("benhvienthucuc.vn", StringComparison.OrdinalIgnoreCase))
            return "Hệ thống Y tế Thu Cúc TCI";
        if (url.Contains("hongngochospital.vn", StringComparison.OrdinalIgnoreCase))
            return "Bệnh viện Đa khoa Hồng Ngọc";
        return string.Empty;
    }

    private static string lam_sach_html(string html)
    {
        if (string.IsNullOrWhiteSpace(html)) return string.Empty;
        var khong_the = Regex.Replace(html, @"<[^>]+>", " ");
        var thay_the_d = khong_the
            .Replace("&dstrok;", "đ", StringComparison.Ordinal)
            .Replace("&Dstrok;", "Đ", StringComparison.Ordinal);
        var giai_ma = WebUtility.HtmlDecode(thay_the_d);
        return Regex.Replace(giai_ma, @"\s+", " ").Trim();
    }

    private static string lam_sach_tom_tat_tim_kiem(string tom_tat)
    {
        // Bỏ tiền tố ngày tháng ở đầu snippet như "20 thg 8, 2022 · "
        return Regex.Replace(tom_tat, @"^\d{1,2}\s+thg\s+\d{1,2},\s+\d{4}\s*·\s*", "").Trim();
    }

    private static string tong_hop_cau_tra_loi_tu_benh_vien(
        string cau_hoi,
        List<KetQuaBaiVietBenhVien> danh_sach_bai_viet)
    {
        var sb = new StringBuilder();
        var co_canh_bao_cap_cuu = kiem_tra_dau_hieu_cap_cuu(cau_hoi);

        if (co_canh_bao_cap_cuu)
        {
            sb.AppendLine("⚠️ **CẢNH BÁO CẤP CỨU Y TẾ:**");
            sb.AppendLine("Triệu chứng của bạn có dấu hiệu nguy hiểm cần được xử trí khẩn cấp. Hãy **gọi ngay 115** hoặc nhờ người thân đưa đến khoa Cấp cứu bệnh viện gần nhất ngay lập tức!");
            sb.AppendLine();
        }

        if (danh_sach_bai_viet.Count > 0)
        {
            sb.AppendLine($"Về tình trạng **\"{cau_hoi}\"**, dưới đây là các thông tin y khoa bạn cần lưu ý:");
            sb.AppendLine();

            var cac_y_chinh = new List<string>();
            var da_them = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

            // 1. Lấy các đoạn chuyên môn trích xuất trực tiếp từ bài viết bệnh viện
            foreach (var bai in danh_sach_bai_viet)
            {
                foreach (var doan in bai.CacDoanChuyenMon)
                {
                    if (cac_y_chinh.Count >= 4) break;
                    var doan_gon = rut_gon_doan_van(doan, 280);
                    if (da_them.Add(doan_gon))
                    {
                        cac_y_chinh.Add(doan_gon);
                    }
                }
            }

            // 2. Bổ sung từ tóm tắt bài viết của các bệnh viện khác nếu cần
            foreach (var bai in danh_sach_bai_viet)
            {
                if (cac_y_chinh.Count >= 4) break;
                if (!string.IsNullOrWhiteSpace(bai.TomTatTimKiem) && bai.TomTatTimKiem.Length > 45)
                {
                    var tom_tat_gon = rut_gon_doan_van(bai.TomTatTimKiem, 260);
                    if (da_them.Add(tom_tat_gon))
                    {
                        cac_y_chinh.Add(tom_tat_gon);
                    }
                }
            }

            foreach (var y in cac_y_chinh)
            {
                sb.AppendLine($"• {y}");
            }

            sb.AppendLine();
            var chuyen_khoa_goi_y = goi_y_chuyen_khoa_kham(cau_hoi + " " + string.Join(" ", cac_y_chinh));
            sb.AppendLine($"🩺 **Khuyến nghị thăm khám:** Bạn nên theo dõi triệu chứng và đặt lịch khám chuyên khoa **{chuyen_khoa_goi_y}** để bác sĩ kiểm tra trực tiếp, xác định chính xác nguyên nhân (đặc biệt nếu triệu chứng lặp lại nhiều lần hoặc nặng dần).");

            return sb.ToString().Trim();
        }

        // Trường hợp không kết nối được internet hoặc câu hỏi quá đặc thù
        var ck = goi_y_chuyen_khoa_kham(cau_hoi);
        sb.AppendLine($"Về vấn đề **\"{cau_hoi}\"**, để đảm bảo an toàn và chính xác theo chuẩn y khoa:");
        sb.AppendLine("• Bạn hãy mô tả rõ hơn triệu chứng cụ thể (vị trí đau/khó chịu, thời gian xuất hiện trong bao lâu, mức độ tăng giảm khi vận động hay nghỉ ngơi, các triệu chứng đi kèm).");
        sb.AppendLine($"• Bạn có thể đặt lịch khám trực tiếp với bác sĩ chuyên khoa **{ck}** trên hệ thống ClinicBooking để được thăm khám lâm sàng chính xác nhất.");
        return sb.ToString().Trim();
    }

    private static string rut_gon_doan_van(string van_ban, int do_dai_toi_da)
    {
        if (van_ban.Length <= do_dai_toi_da) return van_ban;
        var cat = van_ban[..do_dai_toi_da];
        var vi_tri_cham = cat.LastIndexOf(". ", StringComparison.Ordinal);
        if (vi_tri_cham > do_dai_toi_da / 2)
        {
            return cat[..(vi_tri_cham + 1)].Trim();
        }
        var vi_tri_cach = cat.LastIndexOf(' ');
        return (vi_tri_cach > 0 ? cat[..vi_tri_cach] : cat).Trim() + "...";
    }

    private static bool kiem_tra_dau_hieu_cap_cuu(string van_ban)
    {
        return Regex.IsMatch(
            van_ban,
            @"\b(đau\s+ngực\s+dữ\s+dội|khó\s+thở\s+cấp|không\s+thở\s+được|đột\s+quỵ|liệt\s+nửa\s+người|méo\s+miệng|chảy\s+máu\s+nhiều|nôn\s+ra\s+máu|ngất\s+xỉu|bất\s+tỉnh|co\s+giật|tự\s+tử|tự\s+hại)\b",
            RegexOptions.IgnoreCase
        );
    }

    private static string goi_y_chuyen_khoa_kham(string van_ban)
    {
        var v = van_ban.ToLowerInvariant();
        if (chua_tu_khoa_y_khoa(v, "tim mạch", "nhịp tim", "huyết áp", "đau ngực", "mạch vành", "suy tim", "đánh trống ngực"))
            return "Tim mạch hoặc Nội tổng quát";
        if (chua_tu_khoa_y_khoa(v, "tai trong", "tiền đình", "ù tai", "điếc", "viêm họng", "viêm xoang", "viêm tai", "mũi họng", "amidan"))
            return "Tai Mũi Họng hoặc Nội tổng quát";
        if (chua_tu_khoa_y_khoa(v, "da liễu", "nổi mẩn", "mề đay", "viêm da", "dị ứng da", "mụn", "nấm da", "ngứa da"))
            return "Da liễu";
        if (chua_tu_khoa_y_khoa(v, "trẻ em", "trẻ nhỏ", "bé bị", "sơ sinh", "nhi khoa"))
            return "Nhi khoa";
        return "Nội tổng quát";
    }

    private static bool chua_tu_khoa_y_khoa(string van_ban, params string[] tu_khoa)
    {
        foreach (var tk in tu_khoa)
        {
            if (van_ban.Contains(tk, StringComparison.OrdinalIgnoreCase))
            {
                return true;
            }
        }
        return false;
    }

    private string? doc_gemini_api_key()
    {
        var key = Environment.GetEnvironmentVariable("GEMINI_API_KEY")
                  ?? _cau_hinh["Gemini:ApiKey"]
                  ?? _cau_hinh["GEMINI_API_KEY"]
                  ?? _cau_hinh["GeminiApiKey"];

        if (kiem_tra_gemini_key_hop_le(key))
        {
            return key!.Trim();
        }

        var thu_muc_goc = Directory.GetParent(_moi_truong.ContentRootPath)?.Parent?.FullName;
        var cac_duong_dan_env = new List<string>();

        if (!string.IsNullOrEmpty(thu_muc_goc))
        {
            cac_duong_dan_env.Add(Path.Combine(thu_muc_goc, ".env.local"));
            cac_duong_dan_env.Add(Path.Combine(thu_muc_goc, ".env"));
            cac_duong_dan_env.Add(Path.Combine(thu_muc_goc, "frontend", ".env.local"));
            cac_duong_dan_env.Add(Path.Combine(thu_muc_goc, "frontend", ".env"));
        }
        cac_duong_dan_env.Add(Path.Combine(_moi_truong.ContentRootPath, ".env.local"));
        cac_duong_dan_env.Add(Path.Combine(_moi_truong.ContentRootPath, ".env"));

        foreach (var duong_dan in cac_duong_dan_env)
        {
            if (!System.IO.File.Exists(duong_dan)) continue;
            foreach (var dong in System.IO.File.ReadAllLines(duong_dan))
            {
                var dong_sach = dong.Trim();
                if (dong_sach.StartsWith("GEMINI_API_KEY=", StringComparison.OrdinalIgnoreCase))
                {
                    var gia_tri = dong_sach["GEMINI_API_KEY=".Length..].Trim().Trim('"', '\'');
                    if (kiem_tra_gemini_key_hop_le(gia_tri))
                    {
                        return gia_tri;
                    }
                }
            }
        }

        return null;
    }

    private static bool kiem_tra_gemini_key_hop_le(string? key)
    {
        if (string.IsNullOrWhiteSpace(key)) return false;
        var k = key.Trim();
        if (k.Contains("...") || k.Length < 20) return false;
        return true;
    }

    private static async Task<string?> goi_gemini_api_kem_nguon_benh_vien_async(
        string api_key,
        List<TinNhanChatDto> danh_sach_tin_nhan,
        List<KetQuaBaiVietBenhVien> ket_qua_benh_vien,
        string thong_tin_bac_si_he_thong)
    {
        var ngu_canh_benh_vien = new StringBuilder();
        if (!string.IsNullOrWhiteSpace(thong_tin_bac_si_he_thong))
        {
            ngu_canh_benh_vien.AppendLine("\n\n" + thong_tin_bac_si_he_thong);
        }
        if (ket_qua_benh_vien.Count > 0)
        {
            ngu_canh_benh_vien.AppendLine("\n\nDỮ LIỆU Y KHOA TRA CỨU TỪ CÁC BỆNH VIỆN UY TÍN (Vinmec, Tâm Anh, Medlatec...):");
            foreach (var b in ket_qua_benh_vien)
            {
                ngu_canh_benh_vien.AppendLine($"- Nguồn: [{b.TenBenhVien}] {b.TieuDe} ({b.Url})");
                if (!string.IsNullOrWhiteSpace(b.TomTatTimKiem))
                    ngu_canh_benh_vien.AppendLine($"  Tóm tắt: {b.TomTatTimKiem}");
                foreach (var doan in b.CacDoanChuyenMon.Take(3))
                    ngu_canh_benh_vien.AppendLine($"  Chi tiết: {doan}");
            }
        }

        var system_text = SYSTEM_PROMPT + ngu_canh_benh_vien;

        // Chuẩn hóa danh sách tin nhắn theo cấu trúc contents của Gemini API
        var danh_sach_contents = new List<object>();
        string? vai_tro_truoc = null;
        var cac_doan_hien_tai = new List<object>();

        int vi_tri_user_cuoi = danh_sach_tin_nhan.FindLastIndex(m => m.Role != "assistant");

        for (int idx = 0; idx < danh_sach_tin_nhan.Count; idx++)
        {
            var m = danh_sach_tin_nhan[idx];
            var vai_tro = m.Role == "assistant" ? "model" : "user";
            var text = (m.Content ?? string.Empty).Trim();
            if (string.IsNullOrEmpty(text)) continue;

            // Đính kèm thông tin định danh (bạn là ai, phụ trách việc gì, hỗ trợ gì, không đưa thông tin ngoài lề) trước tin nhắn của người dùng
            if (idx == vi_tri_user_cuoi)
            {
                text = dinh_kem_thong_tin_dinh_danh_truoc_tin_nhan(text, thong_tin_bac_si_he_thong);
            }

            if (vai_tro == vai_tro_truoc && danh_sach_contents.Count > 0)
            {
                cac_doan_hien_tai.Add(new { text });
            }
            else
            {
                cac_doan_hien_tai = new List<object> { new { text } };
                danh_sach_contents.Add(new { role = vai_tro, parts = cac_doan_hien_tai });
                vai_tro_truoc = vai_tro;
            }
        }

        // Đảm bảo tin nhắn đầu tiên là user
        if (danh_sach_contents.Count > 0)
        {
            var first_json = JsonSerializer.Serialize(danh_sach_contents[0]);
            if (first_json.Contains("\"role\":\"model\""))
            {
                danh_sach_contents.RemoveAt(0);
            }
        }

        if (danh_sach_contents.Count == 0)
        {
            var cau_hoi_fallback = danh_sach_tin_nhan.LastOrDefault()?.Content ?? "Xin chào";
            var noi_dung_kem_dinh_danh = dinh_kem_thong_tin_dinh_danh_truoc_tin_nhan(cau_hoi_fallback, thong_tin_bac_si_he_thong);
            danh_sach_contents.Add(new
            {
                role = "user",
                parts = new[] { new { text = noi_dung_kem_dinh_danh } }
            });
        }

        var cac_model = new[]
        {
            "gemini-3.1-flash-lite",
            "gemini-3.1-flash-lite-preview",
            "gemini-flash-lite-latest",
            "gemini-3.8-flash",
            "gemini-3.5-flash",
            "gemini-pro-latest"
        };

        foreach (var model in cac_model)
        {
            try
            {
                var url = $"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={Uri.EscapeDataString(api_key)}";
                using var req = new HttpRequestMessage(HttpMethod.Post, url);
                req.Headers.Add("x-goog-api-key", api_key);

                var payload = JsonSerializer.Serialize(new
                {
                    system_instruction = new
                    {
                        parts = new[] { new { text = system_text } }
                    },
                    contents = danh_sach_contents,
                    generationConfig = new
                    {
                        temperature = 0.4,
                        maxOutputTokens = 1200
                    }
                });

                req.Content = new StringContent(payload, Encoding.UTF8, "application/json");
                using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(15));
                using var res = await _http_client.SendAsync(req, cts.Token);

                if (!res.IsSuccessStatusCode) continue;

                using var doc = await JsonDocument.ParseAsync(await res.Content.ReadAsStreamAsync(cts.Token));
                if (doc.RootElement.TryGetProperty("candidates", out var candidates) &&
                    candidates.ValueKind == JsonValueKind.Array &&
                    candidates.GetArrayLength() > 0)
                {
                    var first_candidate = candidates[0];
                    if (first_candidate.TryGetProperty("content", out var content) &&
                        content.TryGetProperty("parts", out var parts) &&
                        parts.ValueKind == JsonValueKind.Array &&
                        parts.GetArrayLength() > 0)
                    {
                        var cac_doan_text = new List<string>();
                        foreach (var part in parts.EnumerateArray())
                        {
                            if (part.TryGetProperty("text", out var t) && !string.IsNullOrWhiteSpace(t.GetString()))
                            {
                                cac_doan_text.Add(t.GetString()!);
                            }
                        }

                        if (cac_doan_text.Count > 0)
                        {
                            return string.Join("\n", cac_doan_text).Trim();
                        }
                    }
                }
            }
            catch
            {
                // Thử model tiếp theo
            }
        }

        return null;
    }

    private string? doc_anthropic_api_key()
    {
        var key = Environment.GetEnvironmentVariable("ANTHROPIC_API_KEY")
                  ?? _cau_hinh["ANTHROPIC_API_KEY"]
                  ?? _cau_hinh["Anthropic:ApiKey"];

        if (kiem_tra_key_hop_le(key))
        {
            return key!.Trim();
        }

        var thu_muc_goc = Directory.GetParent(_moi_truong.ContentRootPath)?.Parent?.FullName;
        var cac_duong_dan_env = new List<string>();

        if (!string.IsNullOrEmpty(thu_muc_goc))
        {
            cac_duong_dan_env.Add(Path.Combine(thu_muc_goc, ".env.local"));
            cac_duong_dan_env.Add(Path.Combine(thu_muc_goc, ".env"));
            cac_duong_dan_env.Add(Path.Combine(thu_muc_goc, "frontend", ".env.local"));
            cac_duong_dan_env.Add(Path.Combine(thu_muc_goc, "frontend", ".env"));
        }
        cac_duong_dan_env.Add(Path.Combine(_moi_truong.ContentRootPath, ".env.local"));
        cac_duong_dan_env.Add(Path.Combine(_moi_truong.ContentRootPath, ".env"));

        foreach (var duong_dan in cac_duong_dan_env)
        {
            if (!System.IO.File.Exists(duong_dan)) continue;
            foreach (var dong in System.IO.File.ReadAllLines(duong_dan))
            {
                var dong_sach = dong.Trim();
                if (dong_sach.StartsWith("ANTHROPIC_API_KEY=", StringComparison.OrdinalIgnoreCase))
                {
                    var gia_tri = dong_sach["ANTHROPIC_API_KEY=".Length..].Trim().Trim('"', '\'');
                    if (kiem_tra_key_hop_le(gia_tri))
                    {
                        return gia_tri;
                    }
                }
            }
        }

        return null;
    }

    private static bool kiem_tra_key_hop_le(string? key)
    {
        if (string.IsNullOrWhiteSpace(key)) return false;
        var k = key.Trim();
        if (k.Contains("...") || k.Length < 20) return false;
        return k.StartsWith("sk-ant-", StringComparison.OrdinalIgnoreCase);
    }

    private static async Task<string?> goi_anthropic_api_kem_nguon_benh_vien_async(
        string api_key,
        List<TinNhanChatDto> danh_sach_tin_nhan,
        List<KetQuaBaiVietBenhVien> ket_qua_benh_vien,
        string thong_tin_bac_si_he_thong)
    {
        var ngu_canh_benh_vien = new StringBuilder();
        if (!string.IsNullOrWhiteSpace(thong_tin_bac_si_he_thong))
        {
            ngu_canh_benh_vien.AppendLine("\n\n" + thong_tin_bac_si_he_thong);
        }
        if (ket_qua_benh_vien.Count > 0)
        {
            ngu_canh_benh_vien.AppendLine("\n\nDỮ LIỆU Y KHOA TRA CỨU TỪ CÁC BỆNH VIỆN UY TÍN:");
            foreach (var b in ket_qua_benh_vien)
            {
                ngu_canh_benh_vien.AppendLine($"- Nguồn: [{b.TenBenhVien}] {b.TieuDe} ({b.Url})");
                if (!string.IsNullOrWhiteSpace(b.TomTatTimKiem))
                    ngu_canh_benh_vien.AppendLine($"  Tóm tắt: {b.TomTatTimKiem}");
                foreach (var doan in b.CacDoanChuyenMon.Take(3))
                    ngu_canh_benh_vien.AppendLine($"  Chi tiết: {doan}");
            }
        }

        int vi_tri_user_cuoi = danh_sach_tin_nhan.FindLastIndex(m => m.Role != "assistant");
        var cac_model = new[] { "claude-sonnet-4-20250514", "claude-3-5-sonnet-latest", "claude-3-haiku-20240307" };
        var tin_nhan_gui = danh_sach_tin_nhan
            .Select((m, idx) => new
            {
                role = m.Role,
                content = idx == vi_tri_user_cuoi
                    ? dinh_kem_thong_tin_dinh_danh_truoc_tin_nhan(m.Content, thong_tin_bac_si_he_thong)
                    : m.Content
            })
            .ToList();

        foreach (var model in cac_model)
        {
            try
            {
                using var req = new HttpRequestMessage(HttpMethod.Post, "https://api.anthropic.com/v1/messages");
                req.Headers.Add("x-api-key", api_key);
                req.Headers.Add("anthropic-version", "2023-06-01");

                var payload = JsonSerializer.Serialize(new
                {
                    model,
                    max_tokens = 900,
                    system = SYSTEM_PROMPT + ngu_canh_benh_vien,
                    messages = tin_nhan_gui
                });

                req.Content = new StringContent(payload, Encoding.UTF8, "application/json");
                using var res = await _http_client.SendAsync(req);

                if (!res.IsSuccessStatusCode) continue;

                using var doc = await JsonDocument.ParseAsync(await res.Content.ReadAsStreamAsync());
                if (doc.RootElement.TryGetProperty("content", out var content_arr) &&
                    content_arr.ValueKind == JsonValueKind.Array)
                {
                    var cac_doan_text = new List<string>();
                    foreach (var phan_tu in content_arr.EnumerateArray())
                    {
                        if (phan_tu.TryGetProperty("type", out var loai) &&
                            loai.GetString() == "text" &&
                            phan_tu.TryGetProperty("text", out var van_ban))
                        {
                            var t = van_ban.GetString();
                            if (!string.IsNullOrWhiteSpace(t)) cac_doan_text.Add(t);
                        }
                    }

                    if (cac_doan_text.Count > 0)
                    {
                        return string.Join("\n", cac_doan_text);
                    }
                }
            }
            catch
            {
                // Chuyển sang model tiếp theo hoặc dùng bộ tổng hợp trực tiếp từ bệnh viện
            }
        }

        return null;
    }
}
