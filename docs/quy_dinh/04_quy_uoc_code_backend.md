# 04. Quy ước code Backend (ASP.NET Core)

## Kiến trúc phân tầng
```
Controller  →  Service  →  Repository  →  DbContext (SQL Server)
   (HTTP)      (nghiệp vụ)   (truy vấn)
```

| Tầng | Được làm | Không được làm |
|---|---|---|
| Controller | Nhận request, kiểm tra quyền (`[Authorize]`), gọi Service, trả mã HTTP | Viết nghiệp vụ, truy vấn DB |
| Service | Luật nghiệp vụ, transaction, gọi nhiều Repository, gửi email | Dùng `HttpContext`, trả về Entity thẳng cho client |
| Repository | Truy vấn EF Core, lưu dữ liệu | Chứa luật nghiệp vụ |

## Quy tắc bắt buộc
1. **Dùng DTO** cho request/response. Không trả Entity ra API (tránh lộ `PasswordHash`, vòng lặp tham chiếu).
2. **Mọi I/O dùng async/await**, hàm có hậu tố `_async`.
3. **Dependency Injection** qua constructor; đăng ký ở `Configurations/`.
4. **Xử lý lỗi tập trung** bằng middleware trong `Middlewares/`. Controller không bọc try/catch tràn lan.
5. Ném `NghiepVuException` cho lỗi nghiệp vụ (→ 400/409), `KhongTimThayException` (→ 404).
6. **Kiểm tra dữ liệu vào** bằng Data Annotations hoặc FluentValidation.
7. **Không hard-code** chuỗi kết nối, JWT secret, SMTP, cổng. Đọc từ cấu hình / User Secrets.
8. **CORS** chỉ cho phép origin của frontend đã cấu hình.
9. **Giờ hệ thống**: lưu thời gian thống nhất (khuyến nghị UTC) và quy đổi sang giờ Việt Nam khi hiển thị. Luật “hủy trước 2 giờ” phải tính theo cùng một múi giờ.
10. Mỗi class ≤ ~300 dòng; mỗi hàm ≤ ~40 dòng. Quá dài thì tách.

## Trạng thái lịch hẹn (enum `AppointmentStatus`)
```
Pending → Confirmed → CheckedIn → Completed
              ↓            ↓
          Cancelled     NoShow
```
- Chỉ chuyển trạng thái theo mũi tên; mọi chuyển trạng thái khác phải bị từ chối.
- Hàm chuyển trạng thái đặt ở **một chỗ duy nhất** trong Service.

## Đặt lịch – chống đặt trùng
Xem `06_quy_uoc_database.md` mục “Chống đặt trùng”. Tóm tắt: dùng transaction **và** unique index có điều kiện; bắt `DbUpdateException` do vi phạm unique để trả `409 Conflict`.

## Gửi email
- Gửi bằng MailKit qua tác vụ nền (`BackgroundJobs/`). Lỗi gửi mail **không được** làm hỏng việc đặt lịch; ghi log và thử lại.
- Nội dung mail có: mã lịch hẹn, bác sĩ, giờ khám, ảnh QR.

## Log
- Dùng `ILogger<T>`. Không log mật khẩu, token, nội dung bệnh án.
