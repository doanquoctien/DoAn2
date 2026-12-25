# Biểu đồ Hoạt động (Activity Diagram) – Quy trình Khép kín 3 Làn xử lý

Biểu đồ hoạt động phân tách rõ **3 làn xử lý (Swimlanes)**: **Làn 1: Bệnh nhân (`Patient`)**, **Làn 2: Hệ thống ClinicBooking**, **Làn 3: Bác sĩ (`Doctor`)**, bao quát toàn bộ vòng đời lịch hẹn bao gồm nhánh **Hủy lịch** (còn $\ge 2$ giờ) và nhánh **Xung đột khung giờ tái khám (`409 Conflict`)**.

```mermaid
%%{init: {'theme': 'default', 'themeVariables': {'fontSize': '21px'}, 'flowchart': {'nodeSpacing': 55, 'rankSpacing': 16, 'padding': 14, 'wrappingWidth': 270, 'subGraphTitleMargin': {'top': 10, 'bottom': 16}}}}%%
flowchart TD
    subgraph BN ["Làn 1: Bệnh nhân"]
        A1(["Bắt đầu"]) --> A2["Đăng nhập & Chọn khung giờ 30 phút trống"]
        A2 --> A4["Xác nhận đặt lịch khám"]
        A5["Nhận Email xác nhận & Lưu mã QR"]
        A6{"Cần hủy lịch?"}
        A7["Hủy lịch (trước giờ khám >= 2 giờ)"]
        A8["Đến phòng khám đúng ngày giờ hẹn"]
        A9["Xem chi tiết hồ sơ bệnh án"] --> A10(["Kết thúc"])
    end

    subgraph SYS ["Làn 2: Hệ thống ClinicBooking"]
        S1["Mở Transaction, kiểm tra ConTrong & giờ khám"]
        S2{"Khung giờ hợp lệ & chưa đặt trùng?"}
        S3["ROLLBACK & Báo lỗi 409"]
        S4["Tạo LichHen + MaQR, khóa slot & đẩy EmailQueue"]
        S5(["Cập nhật Cancelled & Mở lại ConTrong = true"])
        S6{"QR / Mã hẹn hợp lệ, đúng ngày & Confirmed?"}
        S7["Từ chối tiếp đón & Báo lỗi"]
        S8["Cập nhật TrangThai = CheckedIn"]
        S9{"Khung tái khám còn trống & đúng bác sĩ?"}
        S10["ROLLBACK & Báo lỗi 409"]
        S11["Lưu HoSoBenhAn, chuyển Completed (+ tạo LichHen tái khám)"]
        S12["Kết xuất bản In / PDF A4 & ghi thông báo bác sĩ"]
    end

    subgraph BS ["Làn 3: Bác sĩ"]
        B1["Mở trang Lịch khám hôm nay & Quét QR / Xác nhận"]
        B3["Khám bệnh, nhập Chẩn đoán, Đơn thuốc, Lời dặn"]
        B4{"Có hẹn tái khám?"}
        B5["Chọn 1 ô trống trên bảng tuần 30 phút"]
        B6["Chọn Xem chi tiết / In / Xuất PDF bệnh án"]
    end

    %% Luồng liên kết giữa 3 làn
    A4 --> S1
    S1 --> S2
    S2 -- "Không" --> S3
    S3 --> A2
    S2 -- "Có" --> S4
    S4 --> A5
    A5 --> A6
    A6 -- "Có" --> A7
    A7 --> S5
    A6 -- "Không" --> A8
    A8 --> B1
    B1 --> S6
    S6 -- "Không" --> S7
    S7 --> B1
    S6 -- "Có" --> S8
    S8 --> B3
    B3 --> B4
    B4 -- "Có" --> B5
    B5 --> S9
    S9 -- "Không" --> S10
    S10 --> B5
    S9 -- "Có" --> S11
    B4 -- "Không" --> S11
    S11 --> B6
    B6 --> S12
    S12 --> A9
```
