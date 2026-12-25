# Bảng Test Case – Hệ thống ClinicBooking

Kết quả kiểm thử tự động bằng **xUnit** (`ClinicBooking.Tests`: 13/13 test đạt) và kiểm thử API thực tế trên SQL Server `ClinicBookingDb`.

| Mã | Chức năng | Các bước | Dữ liệu vào | Kết quả mong đợi | Kết quả thực tế | Đạt/Không đạt | Ngày test |
|---|---|---|---|---|---|---|---|
| TC-01 | Đăng ký trùng email | Gọi `POST /api/auth/register` với email đã tồn tại | Email đã đăng ký trước đó | `409 Conflict` | Trả `409 Conflict` (`tc01_dang_ky_email_da_ton_tai_tra_409`) | Đạt | 2026-11-12 |
| TC-02 | Đăng nhập sai mật khẩu | Gọi `POST /api/auth/login` với mật khẩu sai | Email hợp lệ, mật khẩu sai | `401 Unauthorized` | Trả `401 Unauthorized` (`tc02_dang_nhap_sai_mat_khau_tra_401`) | Đạt | 2026-11-12 |
| TC-03 | Đặt lịch khung giờ trống | Đăng nhập Bệnh nhân, gọi `POST /api/appointments` | `ScheduleId` đang `IsAvailable = 1` | `201 Created`, có mã lịch hẹn & mã QR | Trả `201 Created`, sinh `APT-YYYYMMDD-XXX`, `QRCode` ngẫu nhiên, xếp hàng đợi email | Đạt | 2026-11-12 |
| TC-04 | Chống đặt trùng đồng thời | Gửi 2 request `POST /api/appointments` cùng lúc cho 1 `ScheduleId` | 2 tài khoản bệnh nhân, cùng `ScheduleId` | Chỉ 1 thành công (`201`), người kia `409` | 1 request `201 Created`, 1 request `409 Conflict` (`tc03_va_tc04_dat_lich_va_chong_dat_trung_cung_luc`) | Đạt | 2026-11-12 |
| TC-05 | Hủy lịch trước ≥ 2 tiếng | Bệnh nhân gọi `PUT /api/appointments/{id}/cancel` khi còn ≥ 2 giờ | Lịch hẹn `Confirmed` cách giờ khám 5 giờ | Thành công `200`, `IsAvailable = true` | `Status = Cancelled`, khung giờ mở lại (`huy_lich_truoc_gio_hen_tren_2_tieng_thi_mo_lai_khung_gio`) | Đạt | 2026-11-12 |
| TC-06 | Hủy lịch trước < 2 tiếng | Bệnh nhân gọi `PUT /api/appointments/{id}/cancel` khi còn < 2 giờ | Lịch hẹn cách giờ khám 45 phút | Bị từ chối (`400 Bad Request`) | Ném `NghiepVuException` (`huy_lich_truoc_gio_hen_duoi_2_tieng_thi_bi_tu_choi`) | Đạt | 2026-11-12 |
| TC-07 | Check-in QR hợp lệ | Bác sĩ gọi `POST /api/appointments/checkin-qr` đúng ngày khám | `QRCode` hợp lệ, đúng ngày, trạng thái `Confirmed` | Trạng thái chuyển `CheckedIn` | Trả `200 OK`, `Status = CheckedIn` (`tc07_tc08_tc13_check_in_qr_va_luu_benh_an`) | Đạt | 2026-11-12 |
| TC-08 | Check-in QR sai / đã dùng / sai ngày | Gửi mã QR không tồn tại, mã đã check-in hoặc sai ngày khám | `qr_khong_ton_tai`, mã đã dùng, mã ngày mai | Bị từ chối (`404` / `400`) | QR sai trả `404`, QR đã dùng trả `400`, sai ngày ném `NghiepVuException` | Đạt | 2026-11-12 |
| TC-09 | Bệnh nhân A xem lịch hẹn của B | Bệnh nhân B gọi `GET /api/appointments/{id}/qr-image` của A | Token Bệnh nhân B, ID lịch hẹn của A | `403 Forbidden` | Trả `403 Forbidden` (`tc09_va_tc10_kiem_tra_phan_quyen_va_so_huu`) | Đạt | 2026-11-12 |
| TC-10 | Bệnh nhân gọi API Admin | Bệnh nhân gọi `GET /api/dashboard/stats` | Token Bệnh nhân | `403 Forbidden` | Trả `403 Forbidden` (`tc09_va_tc10_kiem_tra_phan_quyen_va_so_huu`) | Đạt | 2026-11-12 |
| TC-11 | Token hết hạn | Gửi request kèm JWT đã quá hạn | JWT `exp` ở quá khứ | `401 Unauthorized` | Trả `401 Unauthorized` (`tc11_token_het_han_tra_401`) | Đạt | 2026-11-12 |
| TC-12 | Tài khoản bị khóa đăng nhập | Tài khoản `IsActive = 0` gọi đăng nhập | Email/mật khẩu đúng của tài khoản bị khóa | Bị từ chối (`403`) | Ném `KhongCoQuyenException` (`dang_nhap_tai_khoan_bi_khoa_thi_bi_tu_choi`) | Đạt | 2026-11-12 |
| TC-13 | Bác sĩ lưu bệnh án | Bác sĩ gọi `POST /api/medical-records` cho ca đã `CheckedIn` | `AppointmentId`, `Diagnosis`, `Prescription` | `201 Created`, lịch hẹn chuyển `Completed` | Trả `201 Created`, lịch hẹn chuyển `Completed` (`tc07_tc08_tc13_check_in_qr_va_luu_benh_an`) | Đạt | 2026-11-12 |
