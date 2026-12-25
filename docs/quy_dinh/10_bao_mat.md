# 10. Bảo mật

## Xác thực và mật khẩu
1. Mật khẩu **tối thiểu 8 ký tự**, nên có chữ và số. Băm bằng **BCrypt**, không bao giờ lưu hay log mật khẩu thô.
2. JWT: thời hạn access token ngắn (ví dụ 30–60 phút); secret ≥ 32 ký tự, lưu ở User Secrets/biến môi trường.
3. Token chứa tối thiểu: `UserId`, `Role`. Không chứa dữ liệu nhạy cảm.
4. Tài khoản bị khóa (`IsActive = 0`) phải bị chặn ngay: kiểm tra trạng thái khi xác thực hoặc dùng token sống ngắn.
5. Thông báo đăng nhập sai chung chung (“Email hoặc mật khẩu không đúng”), không tiết lộ email có tồn tại hay không.

## Phân quyền
- Kiểm tra vai trò bằng `[Authorize(Roles = "...")]` **và** kiểm tra quyền sở hữu dữ liệu trong Service.
- Mặc định đóng, mở có chủ đích.

## Mã QR
- Giá trị trong QR là **token ngẫu nhiên không đoán được** (GUID hoặc chuỗi ký HMAC), lưu ở `Appointments.QRCode`. Không dùng chuỗi suy ra từ mã lịch hẹn như `QR_APT-..._VALID`.
- Khi check-in kiểm tra: tồn tại, đúng ngày khám, đúng trạng thái `Confirmed`, **chưa dùng**. Sau khi dùng chuyển `CheckedIn`.
- QR chỉ có hiệu lực trong ngày khám.

## Dữ liệu y tế
- Bệnh án, chẩn đoán, đơn thuốc là **dữ liệu sức khỏe nhạy cảm**: chỉ bệnh nhân đó, bác sĩ phụ trách và Admin (khi cần) được xem.
- Không đưa dữ liệu thật vào bản demo, báo cáo hay ảnh chụp màn hình. Dùng dữ liệu giả.
- Không ghi nội dung bệnh án vào log.
- Báo cáo nên có một mục nêu rõ biện pháp bảo vệ dữ liệu cá nhân của hệ thống.

## Phòng lỗi thường gặp
| Rủi ro | Cách phòng |
|---|---|
| SQL Injection | Dùng EF Core/parameterized query, không nối chuỗi SQL |
| XSS | React tự escape; không dùng `dangerouslySetInnerHTML` với dữ liệu người dùng |
| Truy cập chéo dữ liệu (IDOR) | Luôn lọc theo `UserId` từ token, không tin `id` do client gửi |
| Lộ bí mật | `.gitignore`, User Secrets, không đưa lên repo |
| Gửi quá nhiều request | Giới hạn tần suất cho đăng nhập/đăng ký (rate limiting) |
| CORS rộng | Chỉ cho phép origin frontend |
