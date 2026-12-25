# Biểu đồ Tuần tự – `sd XemHoSoBenhAn` (Xem Danh sách & Chi tiết Bệnh án)

Biểu đồ tuân thủ chuẩn **UML 2.x**: tách độc lập cho `UC-07` nhằm mô tả luồng bệnh nhân tra cứu lịch sử hồ sơ bệnh án của chính mình và xem chi tiết từng hồ sơ kèm kiểm tra quyền truy cập nghiêm ngặt (chỉ chính bệnh nhân, bác sĩ phụ trách ca khám hoặc Quản trị viên mới được phép xem).

---

## 1. Biểu đồ Tuần tự (`sd XemHoSoBenhAn`)

```mermaid
sequenceDiagram
    actor bn as bn : BenhNhan
    participant p as :BenhNhan
    participant lh as :LichHen
    participant ba as :HoSoBenhAn

    Note over bn,p: ref [sd DangNhapJWT] (Bệnh nhân đã xác thực vai trò Patient)

    bn->>+p: xemDanhSachBenhAn()
    p->>+ba: layTheoBenhNhan(maBenhNhan)
    ba-->>-p: dsBenhAn
    p-->>-bn: hienThiDanhSachHoSo(dsBenhAn)

    opt Bệnh nhân bấm Xem chi tiết một hồ sơ bệnh án
        bn->>+lh: timTheoMaHoacQR(maLichHen)
        lh-->>-bn: lichHen

        break lichHen == null
            Note over bn: Báo lỗi không tìm thấy hồ sơ (404)
        end

        bn->>+ba: layChiTietTheoLichHen(maLichHen, bn)

        break Không phải bệnh nhân sở hữu, bác sĩ phụ trách hoặc Quản trị viên
            ba-->>bn: baoLoi("Không có quyền xem hồ sơ bệnh án này")
        end

        ba-->>-bn: hienThiChiTiet(chanDoan, donThuoc, ghiChu, ngayTaiKham)
    end
```

---

## 2. Kiểm soát Quyền riêng tư & Đồng bộ Sơ đồ Lớp

- **Bảo vệ dữ liệu y tế**: Chặn tuyệt đối truy cập chéo hồ sơ giữa các bệnh nhân bằng khối `break` kiểm tra quyền sở hữu trước khi trả về `HoSoBenhAn`.
- **Đồng bộ Sơ đồ Lớp**: Các phương thức `BenhNhan.xemDanhSachBenhAn()`, `LichHen.timTheoMaHoacQR()`, `HoSoBenhAn.layTheoBenhNhan()`, `HoSoBenhAn.layChiTietTheoLichHen()` khớp 1–1 với Ngăn 3 của Sơ đồ Lớp (Chương 1).
