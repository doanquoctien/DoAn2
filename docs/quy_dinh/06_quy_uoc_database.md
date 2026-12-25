# 06. Quy ước Cơ sở dữ liệu (SQL Server)

## Đặt tên
| Đối tượng | Quy ước | Ví dụ |
|---|---|---|
| Database | `ClinicBookingDb` | |
| Bảng | PascalCase, số nhiều | `Appointments` |
| Cột | PascalCase | `WorkDate` |
| Khóa chính | `<TenSoItBang>Id` | `AppointmentId` |
| Khóa ngoại | trùng tên khóa chính bảng cha | `DoctorId` |
| Index | `IX_<Bang>_<Cot>` | `IX_Appointments_PatientId` |
| Unique index | `UX_<Bang>_<Cot>` | `UX_Appointments_ScheduleId_Active` |
| Ràng buộc FK | `FK_<BangCon>_<BangCha>` | `FK_Doctors_Specialties` |

Script SQL: viết từ khóa **IN HOA** (`SELECT`, `WHERE`), mỗi bảng một khối `CREATE TABLE`, có `IF NOT EXISTS`/`DROP IF EXISTS` để chạy lại được.

## 7 bảng
`Roles`, `Users`, `Specialties`, `Doctors`, `Schedules`, `Appointments`, `MedicalRecords`.

## Quy tắc thiết kế
1. **Mỗi bảng có khóa chính**, kiểu `INT IDENTITY` (hoặc `UNIQUEIDENTIFIER` nếu cần).
2. **Ràng buộc đầy đủ**: `NOT NULL`, `UNIQUE` (Email), `CHECK` (giá khám ≥ 0), khóa ngoại.
3. **Không lưu mật khẩu thô**, chỉ lưu `PasswordHash` (BCrypt).
4. **Xóa mềm** cho dữ liệu đã được tham chiếu: thêm cột `IsActive BIT` ở `Users`, `Doctors`, `Specialties`. Không xóa cứng bản ghi đã có lịch hẹn.
5. **Lưu giá khám tại thời điểm đặt**: `Appointments.Fee` (tránh sai doanh thu khi Admin đổi giá).
6. **Có `CreatedAt`, `UpdatedAt`** ở bảng nghiệp vụ.
7. **Tránh dư thừa (3NF).**
   - `Appointments.DoctorId` chỉ giữ nếu có lý do rõ ràng; nếu không, suy ra từ `ScheduleId → Schedules.DoctorId`.
   - `MedicalRecords` suy ra bác sĩ/bệnh nhân từ `AppointmentId`.
   - Cờ `Schedules.IsAvailable` là dữ liệu suy ra được; nếu giữ để truy vấn nhanh thì phải ghi chú rõ trong báo cáo.

## Chống đặt trùng (quan trọng)
Một khung giờ chỉ có tối đa **một** lịch hẹn đang hoạt động. Đảm bảo bằng DB, không chỉ bằng code:

```sql
CREATE UNIQUE INDEX UX_Appointments_ScheduleId_Active
ON Appointments(ScheduleId)
WHERE Status <> 'Cancelled';
```

Luồng đặt lịch trong Service:
1. Mở transaction.
2. Kiểm tra khung giờ hợp lệ và còn trống.
3. Thêm `Appointments`, cập nhật `IsAvailable = 0`.
4. Commit. Nếu vi phạm unique → rollback → trả `409 Conflict` với thông báo “Khung giờ vừa được người khác đặt”.

## Mã lịch hẹn `APT-YYYYMMDD-XXX`
- Quy định `YYYYMMDD` là **ngày khám**.
- `XXX` là số thứ tự trong ngày, sinh **trong transaction** để không trùng (hoặc dùng sequence/bảng đếm).
- Mã QR là **token ngẫu nhiên riêng**, không dùng mã lịch hẹn đoán được (xem `10_bao_mat.md`).

## Script
- `database/scripts/InitDatabase.sql`: tạo bảng, khóa, ràng buộc.
- `database/seed_data/`: dữ liệu mẫu (3 vai trò, vài chuyên khoa, vài bác sĩ).
- Thay đổi schema sau này: thêm script đánh số `V002__them_cot_fee.sql`, không sửa script cũ đã chạy.
