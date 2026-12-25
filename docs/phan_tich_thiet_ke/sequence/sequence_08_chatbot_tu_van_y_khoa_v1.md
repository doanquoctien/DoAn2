# Biểu đồ Tuần tự – `sd ChatbotTuVanSucKhoe` (Chatbot Tư vấn Y khoa Trực tuyến)

Biểu đồ tuân thủ chuẩn **UML 2.5**: mô tả tương tác giữa **Bệnh nhân** (tại Trang chủ `/`) với lớp `TroLySucKhoeAI`, các cổng y khoa bệnh viện uy tín (`MedicalReferencePortals`), dịch vụ **Google Gemini API** (`gemini-3.1-flash-lite` kèm chuỗi dự phòng nội bộ), gợi ý **Card bác sĩ** liên kết lọc bệnh/khoa và tùy chọn **Đặt lịch khám gần nhất** dùng JWT đã đăng nhập.

---

## 1. Biểu đồ Tuần tự (`sd ChatbotTuVanSucKhoe`)

```mermaid
sequenceDiagram
    actor bn as bn : BenhNhan
    participant p as :BenhNhan
    participant bot as :TroLySucKhoe
    participant ck as :ChuyenKhoa
    participant web as :MedicalReferencePortals
    participant ai as :GoogleGeminiAPI

    Note over bn,p: State Invariant: {duongDan == "/" && vaiTro == Patient}
    Note over bn,bot: Lần đầu mở chat: nhắc bệnh nhân không nhập thông tin định danh cá nhân

    bn->>+p: guiCauHoiSucKhoe(noiDung)

    break noiDung rỗng
        p-->>bn: baoLoi("Vui lòng nhập triệu chứng cần tư vấn")
    end

    p->>+bot: phanTichTrieuChung(lichSuChat)

    alt Là câu chào ngắn
        bot-->>p: loiChaoTroLySucKhoe
        p-->>bn: hienThiLoiChao()
    else Câu hỏi triệu chứng y khoa
        bot->>bot: traCuuBenhVienUyTin(truyVan)
        bot->>+web: timKiemYKhoa(truyVan)
        web-->>-bot: dsBaiViet

        par Trích xuất song song bài viết bệnh viện 1
            bot->>+web: taiNoiDungBaiViet(baiViet1)
            web-->>-bot: doanChuyenMon1
        and Trích xuất song song bài viết bệnh viện 2
            bot->>+web: taiNoiDungBaiViet(baiViet2)
            web-->>-bot: doanChuyenMon2
        end

        Note over bot: Kiểm tra dấu hiệu cấp cứu 115 & chấm điểm đoạn khớp triệu chứng
        bot->>bot: tongHopTuVanYKhoa(duLieuBenhVien, cauHoi)

        alt Có API key hợp lệ và AI phản hồi kịp thời
            bot->>+ai: sinhPhanHoiAI(duLieuBenhVien, cauHoi)
            ai-->>-bot: phanHoiYKhoa
        else Không có API key, lỗi kết nối hoặc hết thời gian chờ
            Note over bot: Tự tổng hợp nội bộ từ đoạn chuyên môn đã trích xuất (không hiển thị nguồn)
        end

        bot->>+ck: goiYTheoTrieuChung(tuKhoa)
        ck-->>-bot: chuyenKhoaGoiY

        bot-->>-p: cauTraLoiKemGoiYChuyenKhoa
        p-->>-bn: hienThiTuVanVaNutDatLichKham()
    end
```

---

## 2. Đặc điểm Thiết kế & Đồng bộ Sơ đồ Lớp

- **Khối `par`**: Trích xuất song song nội dung chuyên môn từ tối đa 2 bài viết bệnh viện uy tín giúp tối ưu thời gian phản hồi.
- **Nhánh dự phòng (`alt`)**: Đảm bảo bệnh nhân luôn nhận được nội dung tư vấn y khoa đúng triệu chứng kèm gợi ý chuyên khoa (`ChuyenKhoa.goiYTheoTrieuChung`) ngay cả khi dịch vụ AI bên ngoài không khả dụng, không hiển thị danh sách nguồn rườm rà.
