# Biểu đồ Tuần tự – `sd CheckInTiepDon` (Quét mã QR / Xác nhận tiếp đón)

Biểu đồ tuân thủ chuẩn **UML 2.x**: mô tả đầy đủ thứ tự kiểm tra bảo mật (tồn tại lịch hẹn → đúng bác sĩ phụ trách → đúng ngày khám hôm nay → đúng trạng thái `Confirmed`) bằng toán tử **`break`**, kèm **State Invariant** `{ngayLamViec == homNay && trangThai == Confirmed}`.

---

## 1. Biểu đồ Tuần tự (`sd CheckInTiepDon`)

```mermaid
sequenceDiagram
    actor bs as bs : BacSi
    participant d as :BacSi
    participant lh as :LichHen

    Note over bs,d: ref [sd DangNhapJWT] (Bác sĩ đã xác thực vai trò Doctor)

    bs->>+d: tiepDonBenhNhan(maQR)
    Note over d: Áp dụng chung cho quét QR, nhập mã APT-... hoặc bấm nút Xác nhận trực tiếp

    d->>+lh: timTheoMaHoacQR(maQR)
    lh-->>-d: lichHen

    break lichHen == null
        d-->>bs: baoLoi("Mã QR hoặc mã lịch hẹn không tồn tại")
    end

    d->>d: timTheoNguoiDung(maNguoiDung)

    break lichHen.maBacSi != bacSi.maBacSi
        d-->>bs: baoLoi("Lịch hẹn không thuộc ca khám của bạn")
    end

    break lichHen.ngayLamViec != homNay
        d-->>bs: canhBao("Mã QR chỉ có hiệu lực trong ngày khám hôm nay")
    end

    break lichHen.trangThai != Confirmed
        d-->>bs: canhBao("Lịch hẹn đã check-in, đã hủy hoặc chưa xác nhận")
    end

    Note over lh: State Invariant: {ngayLamViec == homNay && trangThai == Confirmed}
    d->>+lh: xacNhanTiepDon(bacSi.maBacSi)
    Note over lh: Cập nhật trangThai = CheckedIn, thoiGianCheckIn = hienTai
    lh-->>-d: thanhCong
    d-->>-bs: capNhatTrangThaiVaBatNutGhiBenhAn(lichHen)
```

---

## 2. Ràng buộc Nghiệp vụ & Đồng bộ Sơ đồ Lớp

- **Xử lý đủ trạng thái không hợp lệ**: Các trạng thái `Pending`, `CheckedIn`, `Completed`, `Cancelled`, `NoShow` đều bị chặn bằng khối `break` trước khi tiếp đón.
- **Đồng bộ Sơ đồ Lớp**: Các phương thức `BacSi.tiepDonBenhNhan()`, `BacSi.timTheoNguoiDung()`, `LichHen.timTheoMaHoacQR()`, `LichHen.xacNhanTiepDon()` ánh xạ 1–1 với Ngăn 3 của Sơ đồ Lớp (Chương 1).
