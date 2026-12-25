# Biểu đồ Tuần tự – `sd QuanLyCaLamViec30Phut` (Quản lý bảng tuần & Tạo ca 30 phút)

Biểu đồ tuân thủ chuẩn **UML 2.x**: tách rõ hai phần nghiệp vụ gồm **Phần 1** (Xem bảng tuần chỉ đọc và khởi tạo 15 khung mặc định cho ngày từ hôm nay trở đi) và **Phần 2** (Tạo bổ sung hàng loạt ca 30 phút bằng toán tử **`loop`** và chặn ngày/giờ quá khứ bằng **`break`**).

---

## 1. Biểu đồ Tuần tự (`sd QuanLyCaLamViec30Phut`)

```mermaid
sequenceDiagram
    actor bs as bs : BacSi
    participant d as :BacSi
    participant ca as :CaLamViec

    Note over bs,d: ref [sd DangNhapJWT] (Vai trò Doctor hoặc Admin)
    Note over bs,ca: Phần 1 – Xem bảng tuần (chỉ đọc) & Khởi tạo 15 khung mặc định

    bs->>+d: quanLyCaLamViec(ngayLam)
    d->>d: timTheoNguoiDung(maNguoiDung)
    d->>+ca: layDanhSachTheoNgay(maBacSi, ngayLam)
    ca-->>-d: dsCa

    opt dsCa rỗng và ngayLam >= homNay
        Note over ca: Khởi tạo 15 khung 30 phút: Sáng 08:00-11:30 (7), Chiều 13:00-17:00 (8)
        d->>+ca: khoiTaoMacDinh15Khung(maBacSi, ngayLam)
        ca-->>-d: dsCaMacDinh
    end

    d-->>-bs: hienThiBangLuoiTuan30Phut(dsCa)

    Note over bs,ca: Phần 2 – Tạo bổ sung khung giờ hàng loạt (30 phút/khung)

    opt Bác sĩ yêu cầu tạo ca hàng loạt
        bs->>+ca: taoHangLoat30Phut(maBacSi, ngay, gioBD, gioKT)

        break ngay < homNay hoặc gioKT <= gioBD
            ca-->>bs: baoLoi("Ngày hoặc khoảng giờ không hợp lệ")
        end

        Note over ca: gioHienTai = gioBD, dsMoi = rỗng
        loop gioHienTai + 30 phút <= gioKT
            opt Không trùng khung giờ đã có và khung giờ chưa qua
                Note over ca: Thêm CaLamViec(conTrong = true) vào dsMoi
            end
            Note over ca: gioHienTai = gioHienTai + 30 phút
        end

        break dsMoi rỗng
            ca-->>bs: baoLoi("Các khung giờ yêu cầu đã tồn tại")
        end

        ca-->>-bs: capNhatBangTuan(dsMoi)
    end
```

---

## 2. Quy tắc Nghiệp vụ & Đồng bộ Sơ đồ Lớp

- **Tách đọc và khởi tạo**: `layDanhSachTheoNgay()` chỉ đọc dữ liệu; khi ngày từ hôm nay trở đi chưa có ca, hệ thống mới gọi `khoiTaoMacDinh15Khung()` (idempotent).
- **Khóa thời gian quá khứ**: Mọi yêu cầu tạo/sửa cho `ngay < homNay` đều dừng sớm qua khối `break` nhằm bảo toàn dữ liệu lịch sử khám bệnh.
