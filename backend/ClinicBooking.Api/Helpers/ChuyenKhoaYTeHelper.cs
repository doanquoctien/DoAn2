using System.Text.RegularExpressions;

namespace ClinicBooking.Api.Helpers;

public class KetQuaKhopChuyenKhoa
{
    public string TenChuyenKhoa { get; set; } = string.Empty;
    public List<string> CacTrieuChungKhop { get; set; } = new();
    public int DiemKhop { get; set; }
}

public class PhanTichCauHoiYTe
{
    public bool LaCauHoiNgoaiLe { get; set; }
    public bool CoLienQuanYTe { get; set; }
    public List<KetQuaKhopChuyenKhoa> ChuyenKhoaGoiY { get; set; } = new();
    public List<string> TenBacSiNhacToi { get; set; } = new();
    public string TuKhoaBenhChinh { get; set; } = string.Empty;
}

public static class ChuyenKhoaYTeHelper
{
    private static readonly Dictionary<string, string[]> TU_DIEN_BENH_CHUYEN_KHOA = new(StringComparer.OrdinalIgnoreCase)
    {
        ["Tim mạch"] = new[]
        {
            "tim mạch", "bệnh tim", "nhịp tim", "tim đập nhanh", "đánh trống ngực", "hồi hộp",
            "loạn nhịp", "huyết áp", "cao huyết áp", "tăng huyết áp", "tụt huyết áp", "huyết áp thấp",
            "đau ngực", "tức ngực", "đau thắt ngực", "khó thở", "mạch vành", "suy tim", "van tim",
            "mỡ máu", "cholesterol", "xơ vữa", "nhồi máu", "đột quỵ", "tai biến", "đau tim"
        },
        ["Tai Mũi Họng"] = new[]
        {
            "tai mũi họng", "viêm họng", "đau họng", "rát họng", "ngứa họng", "khàn tiếng", "mất tiếng",
            "ho khan", "ho có đờm", "ho kéo dài", "bị ho", "amidan", "viêm amidan", "xoang", "viêm xoang",
            "viêm mũi", "viêm mũi dị ứng", "nghẹt mũi", "sổ mũi", "chảy nước mũi", "hắt hơi",
            "đau tai", "ù tai", "viêm tai", "viêm tai giữa", "chảy mủ tai", "nghe kém", "điếc",
            "tiền đình", "rối loạn tiền đình", "nuốt đau", "nuốt vướng", "chảy máu cam"
        },
        ["Da liễu"] = new[]
        {
            "da liễu", "bệnh ngoài da", "ngứa da", "bị ngứa", "nổi mẩn", "mẩn ngứa", "mẩn đỏ",
            "phát ban", "mề đay", "nổi mề đay", "dị ứng da", "viêm da", "viêm da cơ địa", "chàm",
            "eczema", "mụn", "mụn trứng cá", "mụn bọc", "mụn viêm", "nấm da", "nấm móng", "nấm đầu",
            "hắc lào", "lang ben", "vảy nến", "á sừng", "rụng tóc", "viêm nang lông", "zona",
            "thủy đậu", "dị ứng mỹ phẩm", "nám da", "tàn nhang", "bong tróc da", "lở loét"
        },
        ["Nhi khoa"] = new[]
        {
            "nhi khoa", "khám nhi", "trẻ em", "trẻ nhỏ", "trẻ sơ sinh", "sơ sinh", "em bé",
            "con tôi", "bé nhà", "bé bị", "trẻ bị", "bé sốt", "bé ho", "biếng ăn", "bé biếng ăn",
            "chậm lớn", "còi xương", "suy dinh dưỡng", "tay chân miệng", "tiêm chủng", "mọc răng",
            "trẻ quấy khóc", "nôn trớ", "rôm sảy", "nhi đồng"
        },
        ["Nội tổng quát"] = new[]
        {
            "nội tổng quát", "nội khoa", "khám tổng quát", "đau đầu", "nhức đầu", "đau nửa đầu",
            "chóng mặt", "hoa mắt", "mất ngủ", "khó ngủ", "rối loạn giấc ngủ", "ngủ không sâu",
            "sốt", "bị sốt", "cảm cúm", "cảm lạnh", "mệt mỏi", "suy nhược", "chán ăn", "sụt cân",
            "đau bụng", "đau dạ dày", "dạ dày", "viêm loét dạ dày", "trào ngược", "ợ chua", "ợ nóng",
            "đại tràng", "tiêu hóa", "rối loạn tiêu hóa", "tiêu chảy", "táo bón", "buồn nôn",
            "tiểu đường", "đái tháo đường", "đường huyết", "tuyến giáp", "gút", "gout", "đau khớp",
            "đau lưng", "mỏi vai gáy", "men gan", "bệnh gan", "bệnh thận", "tiểu buốt", "thiếu máu",
            "dinh dưỡng", "thực đơn", "tập luyện", "khám sức khỏe"
        }
    };

    private static readonly string[] TU_KHOA_BAC_SI = new[]
    {
        "lê minh tâm", "phạm hoàng nam", "nguyễn thu hà", "võ ngọc lan", "đặng quốc huy"
    };

    private static readonly string[] TU_KHOA_Y_TE_CHUNG = new[]
    {
        "bệnh", "khám", "bác sĩ", "triệu chứng", "đau", "thuốc", "điều trị", "chữa", "chuyên khoa",
        "khoa", "phòng khám", "đặt lịch", "tư vấn", "sức khỏe", "cấp cứu", "xét nghiệm", "chẩn đoán",
        "tái khám", "viêm", "nhức", "mỏi", "ngứa", "sưng", "ho", "sốt", "mệt", "ăn uống", "giấc ngủ"
    };

    private static readonly string[] TU_KHOA_NGOAI_LE = new[]
    {
        "viết code", "lập trình", "javascript", "python", "c#", "java", "html", "css", "sql",
        "giải phương trình", "tích phân", "đạo hàm", "chứng khoán", "bitcoin", "crypto", "bóng đá",
        "world cup", "ngoại hạng anh", "xổ số", "lô đề", "chính trị", "tổng thống", "chiến tranh",
        "viết văn", "làm thơ", "kể chuyện cười", "game", "liên quân", "lmht", "thời tiết hôm nay",
        "giá vàng", "tỷ giá", "công thức nấu", "review phim", "ca sĩ", "diễn viên"
    };

    public static PhanTichCauHoiYTe phan_tich_cau_hoi(string van_ban)
    {
        var ket_qua = new PhanTichCauHoiYTe();
        if (string.IsNullOrWhiteSpace(van_ban)) return ket_qua;

        var v = van_ban.ToLowerInvariant().Trim();

        // 1. Kiểm tra bác sĩ được nhắc tên trực tiếp
        foreach (var ten_bs in TU_KHOA_BAC_SI)
        {
            if (v.Contains(ten_bs, StringComparison.OrdinalIgnoreCase))
            {
                ket_qua.TenBacSiNhacToi.Add(ten_bs);
            }
        }

        // 2. Khớp các chuyên khoa theo từ khóa bệnh / triệu chứng
        foreach (var cap in TU_DIEN_BENH_CHUYEN_KHOA)
        {
            var chuyen_khoa = cap.Key;
            var ds_khop = new List<string>();
            int diem = 0;

            foreach (var tu_khoa in cap.Value)
            {
                if (v.Contains(tu_khoa, StringComparison.OrdinalIgnoreCase))
                {
                    ds_khop.Add(tu_khoa);
                    // Từ khóa dài và cụ thể hơn được cộng điểm cao hơn
                    diem += tu_khoa.Length >= 8 ? 3 : 2;
                }
            }

            // Kiểm tra từ đơn "ho" hoặc "da" hoặc "tim" bằng word boundary để tránh khớp nhầm
            if (chuyen_khoa == "Tai Mũi Họng" && Regex.IsMatch(v, @"\b(ho|họng|tai|mũi|xoang)\b", RegexOptions.IgnoreCase))
            {
                if (!ds_khop.Any()) ds_khop.Add("tai mũi họng");
                diem += 2;
            }
            else if (chuyen_khoa == "Da liễu" && Regex.IsMatch(v, @"\b(da|ngứa|mụn|nấm|ban)\b", RegexOptions.IgnoreCase))
            {
                if (!ds_khop.Any()) ds_khop.Add("bệnh da liễu");
                diem += 2;
            }
            else if (chuyen_khoa == "Tim mạch" && Regex.IsMatch(v, @"\b(tim|mạch)\b", RegexOptions.IgnoreCase))
            {
                if (!ds_khop.Any()) ds_khop.Add("tim mạch");
                diem += 2;
            }
            else if (chuyen_khoa == "Nhi khoa" && Regex.IsMatch(v, @"\b(bé|trẻ|nhi)\b", RegexOptions.IgnoreCase))
            {
                if (!ds_khop.Any()) ds_khop.Add("khám nhi");
                diem += 2;
            }

            if (diem > 0)
            {
                ket_qua.ChuyenKhoaGoiY.Add(new KetQuaKhopChuyenKhoa
                {
                    TenChuyenKhoa = chuyen_khoa,
                    CacTrieuChungKhop = ds_khop.Distinct().Take(3).ToList(),
                    DiemKhop = diem
                });
            }
        }

        ket_qua.ChuyenKhoaGoiY = ket_qua.ChuyenKhoaGoiY
            .OrderByDescending(x => x.DiemKhop)
            .ToList();

        if (ket_qua.ChuyenKhoaGoiY.Count > 0)
        {
            var dau_tien = ket_qua.ChuyenKhoaGoiY[0];
            ket_qua.TuKhoaBenhChinh = dau_tien.CacTrieuChungKhop.FirstOrDefault() ?? dau_tien.TenChuyenKhoa;
        }

        bool co_tu_y_te_chung = TU_KHOA_Y_TE_CHUNG.Any(tk => v.Contains(tk, StringComparison.OrdinalIgnoreCase));
        ket_qua.CoLienQuanYTe = ket_qua.ChuyenKhoaGoiY.Count > 0 || ket_qua.TenBacSiNhacToi.Count > 0 || co_tu_y_te_chung;

        bool co_tu_ngoai_le = TU_KHOA_NGOAI_LE.Any(tk => v.Contains(tk, StringComparison.OrdinalIgnoreCase));
        // Kiểm tra phép toán đơn giản ngoài lề như "1+1", "2*2"
        bool la_phep_toan = Regex.IsMatch(v, @"^\s*\d+\s*[\+\-\*\/]\s*\d+");

        ket_qua.LaCauHoiNgoaiLe = (co_tu_ngoai_le || la_phep_toan) && !ket_qua.CoLienQuanYTe;

        return ket_qua;
    }

    public static List<string> tim_chuyen_khoa_theo_tu_khoa_benh(string? tu_khoa)
    {
        if (string.IsNullOrWhiteSpace(tu_khoa)) return new List<string>();
        var phan_tich = phan_tich_cau_hoi(tu_khoa);
        return phan_tich.ChuyenKhoaGoiY.Select(x => x.TenChuyenKhoa).ToList();
    }
}
