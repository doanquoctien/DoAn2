# 09. Kiểm thử

## Phạm vi bắt buộc
| Mức | Công cụ | Nội dung |
|---|---|---|
| Unit test | xUnit (+ Moq) | Luật nghiệp vụ trong Service |
| Integration test | xUnit + WebApplicationFactory | Gọi API thật với DB test |
| Thủ công | Scalar / Postman | Kịch bản end-to-end 3 phân hệ |

## Đặt tên test
Tên test là tiếng Việt không dấu snake_case, mô tả *điều kiện + kết quả mong đợi*:

```csharp
[Fact]
public async Task dat_lich_khi_khung_gio_da_het_thi_bao_loi_409() { ... }

[Fact]
public async Task huy_lich_truoc_gio_hen_duoi_2_tieng_thi_bi_tu_choi() { ... }
```
File test: `<TenService>Tests.cs`, ví dụ `AppointmentServiceTests.cs`.

## Kịch bản bắt buộc (tối thiểu)
| Mã | Kịch bản | Kết quả mong đợi |
|---|---|---|
| TC-01 | Đăng ký email đã tồn tại | 409 |
| TC-02 | Đăng nhập sai mật khẩu | 401 |
| TC-03 | Đặt lịch khung giờ còn trống | 201, có mã QR, có email |
| TC-04 | **Hai người đặt cùng khung giờ cùng lúc** | Chỉ 1 thành công, người kia 409 |
| TC-05 | Hủy lịch trước giờ hẹn ≥ 2 tiếng | Thành công, khung giờ mở lại |
| TC-06 | Hủy lịch trước giờ hẹn < 2 tiếng | Bị từ chối |
| TC-07 | Check-in bằng QR hợp lệ | Trạng thái `CheckedIn` |
| TC-08 | Check-in bằng QR sai / đã dùng / sai ngày | Bị từ chối |
| TC-09 | Bệnh nhân A xem lịch hẹn của bệnh nhân B | 403/404 |
| TC-10 | Bệnh nhân gọi API của Admin | 403 |
| TC-11 | Token hết hạn | 401 |
| TC-12 | Tài khoản bị khóa đăng nhập | Bị từ chối |
| TC-13 | Bác sĩ lưu bệnh án | Lịch hẹn chuyển `Completed` |

## Bảng ghi test case (đưa vào Chương 4)
`docs/test_case/bang_test_case.md` gồm các cột: Mã | Chức năng | Các bước | Dữ liệu vào | Kết quả mong đợi | Kết quả thực tế | Đạt/Không đạt | Ngày test.

## Quy tắc
1. Viết test **cùng lúc** với chức năng, không dồn đến tuần cuối.
2. Mỗi lỗi đã sửa nên có ít nhất một test giữ lại.
3. Test không phụ thuộc thứ tự chạy và không dùng DB thật của bản demo.
