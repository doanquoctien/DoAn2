# Biểu đồ Tuần tự – `sd DatLichKham` (Đặt lịch khám & Chống đặt trùng)

Biểu đồ tuân thủ chuẩn **UML 2.x**: tham chiếu `sd DangNhapJWT`, sử dụng khối nguyên tử **`critical`** chống đặt trùng đồng thời (Concurrency Control), toán tử **`par`** kết hợp thông điệp bất đồng bộ (**`-)`**) để tách riêng tiến trình gửi email kèm ảnh QR qua `E-Mail Server`.

---

## 1. Biểu đồ Tuần tự (`sd DatLichKham`)

```mermaid
sequenceDiagram
    actor bn as bn : BenhNhan
    participant p as :BenhNhan
    participant ck as :ChuyenKhoa
    participant ca as :CaLamViec
    participant lh as :LichHen
    participant mail as :ThongBaoEmail
    participant smtp as :EMailServer

    Note over bn,p: ref [sd DangNhapJWT] (Bệnh nhân đã xác thực vai trò Patient)

    bn->>+ck: layDanhSachHoatDong()
    ck-->>-bn: dsChuyenKhoa
    bn->>+ca: layDanhSachTheoNgay(maBacSi, ngayLam)
    ca-->>-bn: dsKhungGio30Phut

    bn->>+p: datLichKham(maCa, trieuChung)

    critical Giao dịch nguyên tử chống đặt trùng khung giờ
        p->>+ca: kiemTraKhaDung(maCa)
        ca-->>-p: khaDung

        break khaDung == false hoặc đã qua giờ hoặc bác sĩ ngừng hoạt động
            p-->>bn: baoLoi("Khung giờ không còn trống hoặc không hợp lệ")
        end

        Note over ca,lh: State Invariant: {ca.conTrong == true && gioKham > hienTai}
        p->>+lh: taoLichHen(maBenhNhan, maCa, trieuChung)
        lh->>+ca: khoaKhungGio()
        ca-->>-lh: ok

        break Vi phạm ràng buộc duy nhất UX_LichHen_MaCaLamViec_HoatDong
            Note over lh,ca: Hoàn tác giao dịch (ROLLBACK)
            lh-->>p: baoXungDot("Khung giờ vừa có người đặt nhanh hơn")
            p-->>bn: baoLoi("Mời chọn khung giờ khác")
        end

        lh-->>-p: lichHen(maDatLich, maQR, Confirmed)
    end

    par Phản hồi tức thì cho Bệnh nhân
        p-)mail: dayVaoHangDoi(lichHen)
        p-->>-bn: hienThiThanhCongVaMaQR(lichHen)
    and Tiến trình nền gửi Email xác nhận bất đồng bộ
        mail->>+mail: sinhAnhQR(lichHen.maQR)
        mail-->>-mail: anhQR_PNG
        mail->>mail: guiEmailXacNhan()
        mail-)smtp: guiThuSMTP(tieuDe, noiDungHtml, anhQR_PNG)
        smtp-)bn: nhanEmailXacNhanKemQR()
    end
```

---

## 2. Kiểm soát Đồng thời & Đồng bộ Sơ đồ Lớp

- **Khối `critical`**: Đảm bảo kiểm tra khả dụng (`kiemTraKhaDung`), khởi tạo `LichHen` (`taoLichHen`) và khóa ô 30 phút (`khoaKhungGio`) thực thi nguyên tử trong 1 Transaction; nếu xảy ra xung đột đồng thời, toàn bộ giao dịch được hoàn tác (`ROLLBACK`).
- **Khối `par` + Tín hiệu bất đồng bộ (`-)`)**: Gửi email kèm ảnh QR (`dayVaoHangDoi`, `sinhAnhQR`, `guiEmailXacNhan`) diễn ra bất đồng bộ, không làm chậm phản hồi đặt lịch của bệnh nhân.
