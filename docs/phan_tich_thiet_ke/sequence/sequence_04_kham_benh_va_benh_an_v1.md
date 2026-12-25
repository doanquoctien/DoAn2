# Biểu đồ Tuần tự – `sd GhiBenhAnVaTaiKham` (Ghi Bệnh án & Hẹn tái khám)

Biểu đồ tuân thủ chuẩn **UML 2.x**: lưu hồ sơ bệnh án, hoàn thành ca khám (`Completed`) và (tùy chọn) tạo lịch hẹn tái khám mới nằm gọn trong một khối giao dịch nguyên tử **`critical`** (phần bệnh nhân xem hồ sơ bệnh án được tách riêng sang `sd XemHoSoBenhAn`).

---

## 1. Biểu đồ Tuần tự (`sd GhiBenhAnVaTaiKham`)

```mermaid
sequenceDiagram
    actor bs as bs : BacSi
    participant d as :BacSi
    participant lh as :LichHen
    participant ca as :CaLamViec
    participant ba as :HoSoBenhAn

    Note over bs,d: Tùy chọn (UC-10a): bác sĩ chọn trước 1 ô trống tái khám trên bảng tuần 30 phút

    bs->>+d: lapHoSoBenhAn(maLichHen, chanDoan, donThuoc, maCaTaiKham)
    d->>d: timTheoNguoiDung(maNguoiDung)
    d->>+lh: timTheoMaHoacQR(maLichHen)
    lh-->>-d: lichHen

    break lichHen == null hoặc lichHen.maBacSi != bacSi.maBacSi
        d-->>bs: baoLoi("Không có quyền lưu bệnh án cho lịch hẹn này")
    end

    break lichHen đã có HoSoBenhAn
        d-->>bs: baoLoi("Ca khám này đã được lập bệnh án")
    end

    break lichHen.trangThai != CheckedIn
        d-->>bs: canhBao("Cần check-in tiếp đón bệnh nhân trước khi ghi bệnh án")
    end

    Note over d,lh: State Invariant: {lichHen.trangThai == CheckedIn}

    critical Giao dịch nguyên tử lưu bệnh án, hoàn thành ca và hẹn tái khám
        opt maCaTaiKham != null
            d->>+ca: kiemTraKhaDung(maCaTaiKham)
            ca-->>-d: khaDung

            break khaDung == false hoặc khung tái khám không thuộc bác sĩ này
                Note over d,ca: Hoàn tác giao dịch (ROLLBACK)
                d-->>bs: baoLoi("Khung giờ tái khám không khả dụng, mời chọn ô khác")
            end

            d->>+lh: taoLichHen(lichHen.maBenhNhan, maCaTaiKham, "Tái khám")
            lh->>+ca: khoaKhungGio()
            ca-->>-lh: ok
            lh-->>-d: lichTaiKham(Confirmed)
        end

        d->>+ba: taoBenhAn(maLichHen, chanDoan, donThuoc, ghiChu)
        ba-->>-d: hoSoBenhAn
        d->>+lh: hoanThanhKham()
        Note over lh: Cập nhật trangThai = Completed ("Đã khám")
        lh-->>-d: ok

        break Vi phạm ràng buộc duy nhất trong lúc lưu
            Note over d,ba: Hoàn tác giao dịch (ROLLBACK)
            d-->>bs: baoLoi("Dữ liệu vừa bị thay đổi, vui lòng thử lại")
        end
    end

    d-->>-bs: thongBaoThanhCong("Đã lưu bệnh án & hoàn tất ca khám")
```

---

## 2. Đảm bảo Toàn vẹn & Đồng bộ Sơ đồ Lớp

- **Khối `critical` toàn phần**: Kiểm tra khung tái khám thuộc đúng bác sĩ, khóa ô `CaLamViec.khoaKhungGio()`, tạo `LichHen` tái khám, lưu `HoSoBenhAn.taoBenhAn()` và chuyển `LichHen.hoanThanhKham()` đều thực hiện nguyên tử trong 1 giao dịch.
- **Tách biệt Use Case**: Thao tác bệnh nhân xem danh sách & chi tiết hồ sơ bệnh án (`UC-07`) được biểu diễn độc lập tại `sd XemHoSoBenhAn`.
