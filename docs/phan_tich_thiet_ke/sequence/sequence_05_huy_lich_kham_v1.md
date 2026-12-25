# Biểu đồ Tuần tự – `sd HuyLichKham` (Hủy lịch khám & Giải phóng khung giờ)

Biểu đồ tuân thủ chuẩn **UML 2.x**: thể hiện rõ **Time Constraint** `{gioKham - hienTai >= 2h}` đối với Bệnh nhân (Quản trị viên được miễn giới hạn theo `UC-20`), xử lý đầy đủ mọi trạng thái lịch hẹn bằng toán tử **`break`**, và cập nhật hủy lịch kết hợp mở lại khung giờ trong cùng một thao tác nguyên tử.

---

## 1. Biểu đồ Tuần tự (`sd HuyLichKham`)

```mermaid
sequenceDiagram
    actor nd as nd : BenhNhan / QuanTriVien
    participant p as :BenhNhan
    participant ad as :QuanTriVien
    participant lh as :LichHen
    participant ca as :CaLamViec

    Note over nd,ad: ref [sd DangNhapJWT]

    alt Người hủy là Bệnh nhân
        nd->>+p: huyLichKham(maLichHen, lyDo)
        p->>+lh: timTheoMaHoacQR(maLichHen)
        lh-->>-p: lichHen
    else Người hủy là Quản trị viên
        nd->>+ad: huyLichKhongGioiHan(maLichHen, lyDo)
        ad->>+lh: timTheoMaHoacQR(maLichHen)
        lh-->>-ad: lichHen
    end

    break lichHen == null
        lh-->>nd: baoLoi("Lịch hẹn không tồn tại")
    end

    break Không phải Quản trị viên và lichHen.maBenhNhan != nd.maNguoiDung
        lh-->>nd: baoLoi("Không có quyền hủy lịch hẹn này")
    end

    break lichHen.trangThai == Cancelled
        lh-->>nd: baoLoi("Lịch hẹn đã được hủy trước đó")
    end

    break lichHen.trangThai thuộc {CheckedIn, Completed, NoShow}
        lh-->>nd: baoLoi("Không thể hủy lịch đã tiếp đón, đã khám hoặc vắng mặt")
    end

    Note over lh: State Invariant: {trangThai thuộc {Pending, Confirmed}}

    break Không phải Quản trị viên và (gioKham - hienTai < 2 giờ)
        Note over lh: Vi phạm Time Constraint: {gioKham - hienTai >= 2h}
        lh-->>nd: canhBao("Quá hạn hủy trực tuyến (< 2 giờ), vui lòng gọi Hotline")
    end

    Note over lh,ca: Time Constraint: {gioKham - hienTai >= 2h hoặc vaiTro == Admin}
    nd->>+lh: huyLich(nd, lyDo)
    Note over lh: Cập nhật trangThai = Cancelled, lyDoHuy, thoiGianHuy = hienTai
    lh->>+ca: moLaiKhungGio()
    Note over ca: Mở lại conTrong = true (cùng thao tác nguyên tử)
    ca-->>-lh: ok
    lh-->>-nd: thongBaoHuyThanhCongVaMoLaiKhungGio()
```

---

## 2. Ràng buộc Thời gian & Đồng bộ Sơ đồ Lớp

- **Xử lý đủ 6 trạng thái của `TrangThaiLichHen`**: Chỉ `Pending` và `Confirmed` được phép hủy; các trạng thái `Cancelled`, `CheckedIn`, `Completed`, `NoShow` bị chặn ngay bằng khối `break`.
- **Miễn trừ cho Quản trị viên (`UC-20`)**: `QuanTriVien.huyLichKhongGioiHan()` được miễn giới hạn 2 giờ trước giờ khám để hỗ trợ xử lý tình huống khẩn cấp.
