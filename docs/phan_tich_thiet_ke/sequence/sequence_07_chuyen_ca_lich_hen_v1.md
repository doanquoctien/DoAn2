# Biểu đồ Tuần tự – `sd DoiLichChuyenCa` (Dời lịch khám & Điều phối chuyển ca)

Biểu đồ tuân thủ chuẩn **UML 2.5**: áp dụng cho cả **Bác sĩ** (`UC-12`: chỉ dời lịch của chính mình sang khung giờ trống của chính mình khi còn cách giờ khám **≥ 12 giờ**) và **Quản trị viên** (`UC-18`: điều phối liên bác sĩ, miễn giới hạn 12 giờ), sử dụng khối **`critical`** để hoán đổi khung giờ nguyên tử và tự động gửi **thông báo SMS qua SĐT bệnh nhân** kèm Email cập nhật.

---

## 1. Biểu đồ Tuần tự (`sd DoiLichChuyenCa`)

```mermaid
sequenceDiagram
    actor nv as nv : BacSi / QuanTriVien
    participant d as :BacSi
    participant ad as :QuanTriVien
    participant lh as :LichHen
    participant ca as :CaLamViec

    Note over nv,ad: ref [sd DangNhapJWT] (Vai trò Doctor hoặc Admin)

    alt Người thực hiện là Bác sĩ (UC-12)
        nv->>+d: doiLichKham(maLichHen, maCaMoi)
        d->>d: timTheoNguoiDung(maNguoiDung)
        d->>+lh: timTheoMaHoacQR(maLichHen)
        lh-->>-d: lichHen
    else Người thực hiện là Quản trị viên (UC-18)
        nv->>+ad: dieuPhoiChuyenCa(maLichHen, maCaMoi)
        ad->>+lh: timTheoMaHoacQR(maLichHen)
        lh-->>-ad: lichHen
    end

    break lichHen == null hoặc lichHen.trangThai != Confirmed
        lh-->>nv: baoLoi("Lịch hẹn không tồn tại hoặc không ở trạng thái Đã xác nhận")
    end

    break Vai trò là Bác sĩ và lichHen.maBacSi != bacSi.maBacSi
        lh-->>nv: baoLoi("Bác sĩ chỉ được dời lịch hẹn của chính mình")
    end

    critical Giao dịch hoán đổi khung giờ nguyên tử
        lh->>+ca: kiemTraKhaDung(maCaMoi)
        ca-->>-lh: khaDung

        break khaDung == false hoặc đã qua giờ hoặc bác sĩ mới ngừng hoạt động hoặc Bác sĩ chọn khung của bác sĩ khác
            Note over lh,ca: Hoàn tác giao dịch (ROLLBACK)
            lh-->>nv: baoLoi("Khung giờ đích không khả dụng hoặc vượt quá quyền")
        end

        Note over lh,ca: State Invariant: {lichHen.trangThai == Confirmed && caMoi.conTrong == true}
        nv->>+lh: chuyenCa(caMoi, nv)
        lh->>+ca: moLaiKhungGio()
        Note over ca: Mở khung cũ (caCu.conTrong = true)
        ca-->>-lh: ok
        lh->>+ca: khoaKhungGio()
        Note over ca: Khóa khung mới (caMoi.conTrong = false)
        ca-->>-lh: ok
        Note over lh: Đồng bộ maCaLamViec, maBacSi và phiKham theo caMoi

        break Vi phạm ràng buộc duy nhất khi lưu đồng thời
            Note over lh,ca: Hoàn tác giao dịch (ROLLBACK)
            lh-->>nv: baoLoi("Khung giờ đích vừa có người đặt")
        end

        lh-->>-nv: capNhatBangDieuPhoiThanhCong(lichHen)
    end
```

---

## 2. Kiểm soát Phân quyền & Toàn vẹn Dữ liệu

- **Phân quyền rõ ràng giữa Bác sĩ và Quản trị viên**: Bác sĩ bị chặn cả 2 chiều (không dời lịch của bác sĩ khác và không chuyển sang khung của bác sĩ khác); Quản trị viên được phép điều phối liên bác sĩ và hệ thống tự đồng bộ lại `maBacSi` và `phiKham`.
- **Ràng buộc 12 giờ & Thông báo SMS**: Bác sĩ chỉ được dời lịch khi `gioKham - hienTai >= 12 giờ` (Quản trị viên được miễn trừ); sau khi `COMMIT`, hệ thống gửi thông báo SMS chứa giờ khám cũ/mới tới số điện thoại bệnh nhân và đẩy email cập nhật vào hàng đợi nền.
- **Khối `critical`**: Đảm bảo mở khung cũ (`moLaiKhungGio`), khóa khung mới (`khoaKhungGio`) và cập nhật `LichHen.chuyenCa()` xảy ra nguyên tử, không bao giờ xảy ra mất ô trống hoặc giữ 2 ô đồng thời.
