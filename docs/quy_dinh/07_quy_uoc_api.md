# 07. Quy ước API

## Route
- Tiền tố `/api`, kebab-case, danh từ số nhiều: `/api/medical-records`.
- Hành động đặc biệt dùng động từ ở cuối: `PUT /api/appointments/{id}/cancel`.
- Lọc/tìm kiếm/phân trang dùng **query string**: `GET /api/doctors?keyword=an&specialtyId=2&minFee=100000&maxFee=300000&page=1&pageSize=10`.

## Phương thức và mã trạng thái
| Tình huống | Mã |
|---|---|
| Lấy thành công | 200 OK |
| Tạo mới thành công | 201 Created |
| Dữ liệu gửi lên sai | 400 Bad Request |
| Chưa đăng nhập / token hết hạn | 401 Unauthorized |
| Không đủ quyền | 403 Forbidden |
| Không tìm thấy | 404 Not Found |
| Xung đột (đặt trùng giờ, email đã tồn tại) | 409 Conflict |
| Lỗi hệ thống | 500 (không lộ chi tiết nội bộ) |

## Định dạng JSON (camelCase)
Thành công:
```json
{ "success": true, "message": "Đặt lịch thành công", "data": { "appointmentCode": "APT-20261215-001" } }
```
Lỗi:
```json
{ "success": false, "message": "Khung giờ đã được đặt", "errors": [] }
```
- Ngày giờ theo ISO 8601.
- Danh sách có phân trang trả: `items`, `page`, `pageSize`, `totalItems`.

## Phân quyền
- Mặc định mọi endpoint yêu cầu đăng nhập; endpoint công khai phải khai báo `[AllowAnonymous]` có chủ đích.
- Kiểm tra **quyền sở hữu dữ liệu**: bệnh nhân chỉ truy cập lịch hẹn/bệnh án của mình; bác sĩ chỉ truy cập ca của mình.

## Danh mục endpoint cần có (đối chiếu đặc tả)
| Nhóm | Endpoint |
|---|---|
| Auth | `POST /api/auth/register`, `POST /api/auth/login` |
| Người dùng | `GET/PUT /api/users/me`; admin: `GET /api/users`, `PUT /api/users/{id}/status` |
| Chuyên khoa | `GET` (list, detail); admin: `POST`, `PUT`, `DELETE /api/specialties` |
| Bác sĩ | `GET /api/doctors` (có bộ lọc), `GET /api/doctors/{id}`; admin: `POST`, `PUT /api/doctors` |
| Ca làm việc | `GET /api/schedules/doctor/{id}?date=`; doctor/admin: `POST`, `POST /api/schedules/bulk`, `PUT`, `DELETE /api/schedules/{id}` |
| Lịch hẹn | `POST /api/appointments`, `GET /api/appointments/my-history`, `GET /api/appointments/doctor?date=`, `GET /api/appointments/{id}/qr-image`, `PUT /api/appointments/{id}/cancel`, `PUT /api/appointments/{id}/mark-examined`, `PUT /api/appointments/{id}/undo-examined`, `POST /api/appointments/checkin-qr`, admin: `GET /api/appointments`, `PUT /api/appointments/{id}/reassign` |
| Bệnh án | `POST /api/medical-records`, `GET /api/medical-records/appointment/{id}`, `GET /api/medical-records/my-records`, `GET /api/medical-records/doctor-records` |
| Thống kê | `GET /api/dashboard/stats` |

Mọi endpoint mới phải hiện trong Scalar và được bổ sung vào bảng này.
