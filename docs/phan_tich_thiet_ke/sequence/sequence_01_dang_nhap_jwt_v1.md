# Biểu đồ Tuần tự – `sd DangNhapJWT` (Đăng nhập & Xác thực)

Biểu đồ tuân thủ chuẩn **UML 2.x** (*The Interaction Diagrams – Sequence Diagram*): sử dụng đối tượng trừu tượng ánh xạ trực tiếp với lớp `{abstract} NguoiDung` trong Sơ đồ Lớp (Chương 1), thanh thực thi (**Execution Specification**), toán tử dừng sớm **`break`** cho 3 trường hợp lỗi và **State Invariant** `{nguoiDung.dangHoatDong == true}`.

---

## 1. Biểu đồ Tuần tự (`sd DangNhapJWT`)

```mermaid
sequenceDiagram
    actor nd as nd : NguoiDung
    participant u as :NguoiDung

    nd->>+u: timTheoDinhDanh(dinhDanh)

    break nguoiDung == null
        u-->>nd: baoLoi("Email/SĐT hoặc mật khẩu không đúng")
    end

    nd->>u: xacThucMatKhau(matKhau)

    break hopLe == false
        u-->>nd: baoLoi("Email/SĐT hoặc mật khẩu không đúng")
    end

    nd->>u: kiemTraHoatDong()

    break dangHoatDong == false
        u-->>nd: baoLoi("Tài khoản đã bị khóa")
    end

    Note over u: State Invariant: {nguoiDung.dangHoatDong == true}
    u->>u: capTokenTruyCap()
    u-->>-nd: traVePhienDangNhap(token, vaiTro)
```

---

## 2. Giải thích Ký hiệu chuẩn UML & Bảo mật

- **Ba khối `break` dừng sớm**: Lỗi không tìm thấy tài khoản và sai mật khẩu cùng trả về một thông báo chung (`401 Unauthorized`) để chống dò tài khoản; tài khoản bị khóa trả về `403 Forbidden`.
- **State Invariant `{nguoiDung.dangHoatDong == true}`**: Bất biến trạng thái bắt buộc thỏa mãn trước khi gọi `capTokenTruyCap()`.
- **Đồng bộ với Sơ đồ Lớp**: Cả 4 phương thức `timTheoDinhDanh()`, `xacThucMatKhau()`, `kiemTraHoatDong()`, `capTokenTruyCap()` đều nằm trong Ngăn 3 của `{abstract} NguoiDung`.
