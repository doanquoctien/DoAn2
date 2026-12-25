# Đặc tả Chi tiết Use Case – Hệ thống ClinicBooking (Chuẩn UML 10 trường)

Tài liệu đặc tả chi tiết các Use Case cốt lõi của hệ thống **ClinicBooking** theo đúng **mẫu bảng chuẩn 10 trường** của giáo trình *The Use Case Diagram* (`Name`, `Short description`, `Precondition`, `Postcondition`, `Error situations`, `System state in the event of an error`, `Actors`, `Trigger`, `Standard process`, `Alternative processes`).

---

## PHẦN 1. PHÂN HỆ KHÁCH VÃNG LAI & BỆNH NHÂN (PATIENT)

### 1.1. Sơ đồ Use Case Phân hệ Bệnh nhân

```mermaid
flowchart LR
    GUEST["◯<br/>─┼─<br/>╱ ╲<br/>Khách vãng lai"]
    BN["◯<br/>─┼─<br/>╱ ╲<br/>Bệnh nhân<br/>(Primary)"]

    subgraph SYS_BN ["ClinicBooking – Phân hệ Bệnh nhân"]
        UC01(["UC-01: Đăng ký tài khoản"])
        UC02(["UC-02: Đăng nhập hệ thống"])
        UC03(["UC-03: Tìm kiếm bác sĩ & Tra cứu ca trống"])
        UC04(["UC-04: Đặt lịch khám trực tuyến"])
        UC05(["UC-05: Xem & Tải mã QR check-in"])
        UC06(["UC-06: Hủy lịch khám"])
        UC07(["UC-07: Xem lịch sử & Chi tiết bệnh án<br/>---<br/>extension point: Hủy lịch"])
        UC08(["UC-08: Tư vấn sức khỏe trực tuyến (Chatbot)"])

        UC04 -.->|"«include»"| UC05
        UC06 -.->|"«extend»<br/>[Confirmed/Pending, >= 2h]"| UC07
    end

    MAIL["«actor»<br/>E-Mail Server"]
    MED["«actor»<br/>Medical Reference Portals"]
    AI["«actor»<br/>Anthropic API"]

    GUEST --- UC01
    GUEST --- UC03
    BN --- UC02
    BN --- UC03
    BN --- UC04
    BN --- UC05
    BN --- UC07
    BN --- UC08
    UC04 --- MAIL
    UC08 --- MED
    UC08 --- AI

    classDef actor fill:transparent,stroke:none,color:#0c4a6e,font-weight:600;
    classDef extactor fill:#fef3c7,stroke:#d97706,stroke-width:2px,color:#78350f;
    class GUEST,BN actor;
    class MAIL,MED,AI extactor;
```

---

### 1.2. Bảng Đặc tả Chi tiết Use Case Phân hệ Bệnh nhân (Chuẩn 10 trường)

#### UC-01: Đăng ký tài khoản bệnh nhân
| Mục đặc tả | Nội dung chi tiết |
|---|---|
| **Name** | Đăng ký tài khoản bệnh nhân (`UC-01`) |
| **Short description** | Khách vãng lai tạo tài khoản bệnh nhân mới trong hệ thống để sử dụng các chức năng đặt lịch khám và theo dõi hồ sơ bệnh án. |
| **Precondition** | Người dùng chưa đăng nhập hệ thống và truy cập trang `/dang-ky`. |
| **Postcondition** | Bản ghi tài khoản mới được lưu với `vaiTro = Patient`, `dangHoatDong = true`, mật khẩu băm an toàn bằng BCrypt; người dùng nhận token phiên đăng nhập hợp lệ. |
| **Error situations** | Số điện thoại hoặc Email đã tồn tại (`409 Conflict`); Mật khẩu < 8 ký tự hoặc dữ liệu đầu vào không hợp lệ (`400 Bad Request`). |
| **System state in the event of an error** | Không có bản ghi nào được tạo; hệ thống giữ nguyên trang đăng ký và hiển thị thông báo lỗi cụ thể. |
| **Actors** | Khách vãng lai (`Human`, `Primary`, `Active`). |
| **Trigger** | *External*: Người dùng có nhu cầu tạo tài khoản và nhấn nút "Đăng ký". |
| **Standard process** | (1) Khách vãng lai mở trang `/dang-ky`.<br/>(2) Nhập Họ tên, Số điện thoại, Mật khẩu, Email (tùy chọn), Ngày sinh, Giới tính, Địa chỉ.<br/>(3) Hệ thống kiểm tra hợp lệ dữ liệu và tính duy nhất của Số điện thoại / Email.<br/>(4) Hệ thống băm mật khẩu bằng BCrypt và lưu tài khoản `BenhNhan`.<br/>(5) Hệ thống cấp JWT Access Token (hạn 7 ngày) và chuyển hướng về Trang chủ (`/`). |
| **Alternative processes** | (3') Số điện thoại hoặc Email đã được đăng ký.<br/>(4') Hệ thống trả về `409 Conflict` và đề nghị chuyển sang trang Đăng nhập (`/dang-nhap`). |

#### UC-02: Đăng nhập hệ thống (JWT)
| Mục đặc tả | Nội dung chi tiết |
|---|---|
| **Name** | Đăng nhập hệ thống (`UC-02`) |
| **Short description** | Người dùng (Bệnh nhân, Bác sĩ hoặc Quản trị viên) xác thực danh tính bằng Email hoặc Số điện thoại và Mật khẩu để nhận JWT Access Token. |
| **Precondition** | Người dùng đã có tài khoản tồn tại trong hệ thống. |
| **Postcondition** | Hệ thống cấp JWT Token chứa thông tin định danh & vai trò (`UserId`, `Role`, `FullName`, `Email`), lưu vào `sessionStorage` và điều hướng đúng phân hệ. |
| **Error situations** | Tài khoản không tồn tại hoặc sai mật khẩu (`401 Unauthorized`); Tài khoản bị khóa `dangHoatDong = false` (`403 Forbidden`). |
| **System state in the event of an error** | Không cấp JWT Token; người dùng vẫn ở trạng thái chưa đăng nhập. |
| **Actors** | `{abstract} Người dùng` (gồm Bệnh nhân, Bác sĩ, Quản trị viên — `Human`, `Primary`, `Active`). |
| **Trigger** | *External*: Người dùng truy cập `/dang-nhap` và gửi thông tin đăng nhập. |
| **Standard process** | (1) Người dùng nhập Định danh (Email hoặc Số điện thoại) và Mật khẩu.<br/>(2) Hệ thống tìm đối tượng `NguoiDung` theo định danh.<br/>(3) Hệ thống xác thực mật khẩu bằng BCrypt và kiểm tra `dangHoatDong == true`.<br/>(4) Hệ thống cấp JWT Token và trả về thông tin tài khoản.<br/>(5) Giao diện điều hướng theo vai trò (`Patient` $\rightarrow$ `/`, `Doctor` $\rightarrow$ `/bac-si`, `Admin` $\rightarrow$ `/quan-tri`). |
| **Alternative processes** | (3') Sai định danh hoặc mật khẩu: trả về `401 Unauthorized` với thông báo chung để chống dò tài khoản.<br/>(3'') Tài khoản đang bị khóa (`dangHoatDong == false`): trả về `403 Forbidden`. |

#### UC-04: Đặt lịch khám trực tuyến (Chống đặt trùng)
| Mục đặc tả | Nội dung chi tiết |
|---|---|
| **Name** | Đặt lịch khám trực tuyến (`UC-04`) |
| **Short description** | Bệnh nhân chọn chuyên khoa, bác sĩ, ngày khám và một khung giờ 30 phút còn trống để đặt lịch hẹn khám bệnh trực tuyến kèm cơ chế chống trùng lịch đồng thời. |
| **Precondition** | Bệnh nhân đã đăng nhập (`Role == Patient`), chọn khung giờ có `CaLamViec.conTrong == true`, bác sĩ còn hoạt động và thời gian khám lớn hơn thời điểm hiện tại. |
| **Postcondition** | Tạo mới `LichHen` (`trangThai = Confirmed`, mã `APT-YYYYMMDD-XXX`, `maQR`), khóa `CaLamViec.conTrong = false`, đẩy `ThongBaoEmail` kèm ảnh QR vào hàng đợi gửi nền. |
| **Error situations** | Khung giờ vừa bị người khác đặt cùng lúc (`409 Conflict`); Khung giờ đã qua giờ khám hoặc bác sĩ ngừng hoạt động (`400 Bad Request`). |
| **System state in the event of an error** | Giao dịch trên CSDL được hoàn tác (`ROLLBACK`) toàn bộ; không có lịch hẹn mới nào được tạo và không gửi email. |
| **Actors** | Bệnh nhân (`Human`, `Primary`, `Active`); `E-Mail Server` (`Non-human`, `Secondary`, `Passive`). |
| **Trigger** | *External*: Bệnh nhân chọn khung giờ 30 phút trống và nhấn "Xác nhận đặt lịch". |
| **Standard process** | (1) Bệnh nhân chọn chuyên khoa, bác sĩ, ngày khám và 1 ô giờ 30 phút còn trống.<br/>(2) Bệnh nhân nhập triệu chứng ban đầu (tùy chọn) và xác nhận đặt lịch.<br/>(3) Hệ thống mở giao dịch nguyên tử, kiểm tra khung giờ khả dụng và bác sĩ đang hoạt động.<br/>(4) Hệ thống tạo `LichHen` kèm `maDatLich`, `maQR` và khóa `CaLamViec.conTrong = false`.<br/>(5) Hệ thống xác nhận giao dịch, trả về kết quả kèm mã QR (`UC-05`) đồng thời đẩy `ThongBaoEmail` gửi nền qua `E-Mail Server`. |
| **Alternative processes** | (3') Hai bệnh nhân đặt cùng 1 khung giờ tại cùng thời điểm.<br/>(4') Hệ thống phát hiện xung đột chỉ mục duy nhất, hoàn tác giao dịch, báo `409 Conflict` và làm mới danh sách khung giờ trống. |

#### UC-06: Hủy lịch khám bệnh (Ràng buộc $\ge$ 2 giờ)
| Mục đặc tả | Nội dung chi tiết |
|---|---|
| **Name** | Hủy lịch khám (`UC-06`) |
| **Short description** | Bệnh nhân hủy một lịch hẹn đang ở trạng thái `Pending` hoặc `Confirmed` trước giờ khám ít nhất 2 giờ và giải phóng khung giờ trống. |
| **Precondition** | Bệnh nhân đã đăng nhập, sở hữu lịch hẹn ở trạng thái `Pending` hoặc `Confirmed`, thời gian từ hiện tại đến giờ bắt đầu khám $\ge 2$ giờ. |
| **Postcondition** | `LichHen.trangThai = Cancelled`, lưu `lyDoHuy`, `thoiGianHuy`; khung giờ `CaLamViec.conTrong` được mở lại thành `true` trong cùng thao tác nguyên tử. |
| **Error situations** | Thời gian còn lại đến giờ khám < 2 giờ (`400 Bad Request`); Lịch hẹn đã Check-in, Đã khám, Đã hủy hoặc Vắng mặt (`400 Bad Request`); Không phải chủ lịch hẹn (`403 Forbidden`). |
| **System state in the event of an error** | Trạng thái lịch hẹn giữ nguyên và khung giờ vẫn giữ trạng thái khóa `conTrong = false`. |
| **Actors** | Bệnh nhân (`Human`, `Primary`, `Active`). |
| **Trigger** | *External*: Bệnh nhân nhấn nút "Hủy lịch" tại trang Lịch hẹn của tôi (`/benh-nhan/lich-su`). |
| **Standard process** | (1) Bệnh nhân chọn lịch hẹn cần hủy và nhập lý do hủy.<br/>(2) Hệ thống kiểm tra tồn tại, quyền sở hữu, trạng thái hợp lệ (`Pending` / `Confirmed`) và điều kiện `gioKham - hienTai >= 2 giờ`.<br/>(3) Hệ thống cập nhật `LichHen.trangThai = Cancelled` và mở lại `CaLamViec.conTrong = true`.<br/>(4) Hệ thống trả về kết quả và cập nhật giao diện lịch hẹn. |
| **Alternative processes** | (2') Thời gian đến giờ khám còn < 2 giờ.<br/>(3') Hệ thống từ chối hủy trực tuyến và hướng dẫn bệnh nhân liên hệ Hotline phòng khám (hoặc nhờ Quản trị viên xử lý theo `UC-20`). |

#### UC-07: Xem lịch sử khám & Chi tiết Hồ sơ bệnh án
| Mục đặc tả | Nội dung chi tiết |
|---|---|
| **Name** | Xem lịch sử khám & Chi tiết bệnh án (`UC-07`) |
| **Short description** | Bệnh nhân tra cứu toàn bộ lịch hẹn đã đặt (bao gồm lịch tái khám), mở mã QR check-in và xem chi tiết hồ sơ bệnh án sau khám. |
| **Precondition** | Bệnh nhân đã đăng nhập (`Role == Patient`). |
| **Postcondition** | Danh sách lịch hẹn và chi tiết hồ sơ bệnh án (Chẩn đoán, Đơn thuốc, Lời dặn, Ngày tái khám) được hiển thị an toàn, đúng quyền sở hữu. |
| **Error situations** | Chưa có lịch hẹn hoặc chưa có bệnh án; Truy cập bệnh án của bệnh nhân khác (`403 Forbidden`). |
| **System state in the event of an error** | Hiển thị danh sách rỗng hoặc từ chối truy cập, không làm thay đổi dữ liệu hệ thống. |
| **Actors** | Bệnh nhân (`Human`, `Primary`, `Active`). |
| **Trigger** | *External*: Bệnh nhân mở trang `/benh-nhan/lich-su` hoặc `/benh-nhan/benh-an`. |
| **Standard process** | (1) Hệ thống tải danh sách lịch hẹn và danh sách `HoSoBenhAn` thuộc bệnh nhân đang đăng nhập.<br/>(2) Bệnh nhân chọn một hồ sơ bệnh án và bấm nút "Xem chi tiết".<br/>(3) Hệ thống kiểm tra quyền truy cập và trả về đầy đủ Chẩn đoán, Đơn thuốc, Ghi chú, Ngày tái khám.<br/>(4) Giao diện hiển thị hộp thoại chi tiết hồ sơ bệnh án ở chế độ chỉ đọc. |
| **Alternative processes** | (2') Tại danh sách lịch hẹn, bệnh nhân chọn hủy lịch (Extension Point `Hủy lịch` — `UC-06`) hoặc xem mã QR check-in (`UC-05`). |

#### UC-08: Tư vấn sức khỏe trực tuyến (Chatbot & Hotline/Zalo)
| Mục đặc tả | Nội dung chi tiết |
|---|---|
| **Name** | Tư vấn sức khỏe trực tuyến (`UC-08`) |
| **Short description** | Bệnh nhân sử dụng Chatbot Trợ lý sức khỏe tại Trang chủ để tra cứu thông tin y khoa theo triệu chứng thực tế và liên hệ Hotline/Zalo tư vấn trực tiếp. |
| **Precondition** | Người dùng đang ở Trang chủ (`/`) và đã đăng nhập bằng tài khoản Bệnh nhân (`Role == Patient`). |
| **Postcondition** | Bệnh nhân nhận được nội dung tư vấn y khoa tham khảo đúng triệu chứng kèm gợi ý chuyên khoa thăm khám, hoặc kết nối Hotline/Zalo thành công. |
| **Error situations** | Tin nhắn rỗng (`400 Bad Request`); Không kết nối được nguồn tra cứu hoặc dịch vụ AI bên ngoài (hết thời gian chờ). |
| **System state in the event of an error** | Khung chat vẫn mở, không mất lịch sử tin nhắn đã gửi và tự động chuyển sang nhánh tổng hợp nội bộ an toàn. |
| **Actors** | Bệnh nhân (`Human`, `Primary`, `Active`); `Medical Reference Portals` (`Non-human`, `Secondary`, `Passive`); `Anthropic API` (`Non-human`, `Secondary`, `Passive`). |
| **Trigger** | *External*: Bệnh nhân mở nút tròn Chatbox (hoặc nút Điện thoại / Zalo) ở góc dưới bên phải Trang chủ và gửi câu hỏi sức khỏe. |
| **Standard process** | (1) Bệnh nhân nhập triệu chứng trong khung chat (lần đầu hiển thị lưu ý không nhập thông tin định danh cá nhân).<br/>(2) `TroLySucKhoe` phân tích ngữ cảnh hội thoại và tra cứu song song bài viết trên `Medical Reference Portals`.<br/>(3) Hệ thống kiểm tra dấu hiệu cấp cứu 115, tổng hợp nội dung qua `Anthropic API` (hoặc tổng hợp nội bộ nếu không có API key) và gọi `ChuyenKhoa` gợi ý chuyên khoa phù hợp (không hiển thị danh sách nguồn rườm rà).<br/>(4) Giao diện hiển thị câu trả lời định dạng rõ ràng kèm nút đặt lịch khám. |
| **Alternative processes** | (1') Bệnh nhân cần tư vấn trực tiếp: bấm nút tròn **Điện thoại** để gọi Hotline (`0783 255 954`) hoặc bấm nút tròn **Zalo** để chat Zalo trực tiếp. |

---

## PHẦN 2. PHÂN HỆ BÁC SĨ (DOCTOR)

### 2.1. Sơ đồ Use Case Phân hệ Bác sĩ

```mermaid
flowchart LR
    BS["◯<br/>─┼─<br/>╱ ╲<br/>Bác sĩ<br/>(Primary)"]

    subgraph SYS_BS ["ClinicBooking – Phân hệ Bác sĩ"]
        UC09(["UC-09: Quản lý lịch khám hôm nay & Tiếp đón"])
        UC10(["UC-10: Ghi bệnh án & Hẹn tái khám<br/>---<br/>extension point: Chọn lịch tái khám"])
        UC10a(["UC-10a: Chọn khung giờ tái khám"])
        UC11(["UC-11: Quản lý bảng tuần ca 30 phút"])
        UC12(["UC-12: Dời lịch khám / tái khám"])
        UC13(["UC-13: Xuất / In PDF bệnh án A4"])
        UC14(["UC-14: Xem thông báo & Lịch sử in"])

        UC10a -.->|"«extend»<br/>[Bác sĩ hẹn tái khám]"| UC10
    end

    BS --- UC09
    BS --- UC10
    BS --- UC11
    BS --- UC12
    BS --- UC13
    BS --- UC14

    classDef actor fill:transparent,stroke:none,color:#0c4a6e,font-weight:600;
    class BS actor;
```

---

### 2.2. Bảng Đặc tả Chi tiết Use Case Phân hệ Bác sĩ (Chuẩn 10 trường)

#### UC-09: Quản lý lịch khám hôm nay & Tiếp đón bệnh nhân
| Mục đặc tả | Nội dung chi tiết |
|---|---|
| **Name** | Quản lý lịch khám hôm nay & Tiếp đón bệnh nhân (`UC-09`) |
| **Short description** | Bác sĩ theo dõi danh sách lịch hẹn trong ngày hiện tại (`/bac-si`) và xác nhận tiếp đón bệnh nhân qua quét mã QR hoặc nút xác nhận trực tiếp. |
| **Precondition** | Bác sĩ đã đăng nhập (`Role == Doctor`); Lịch hẹn thuộc bác sĩ phụ trách, đúng ngày hôm nay và ở trạng thái `Confirmed`. |
| **Postcondition** | `LichHen.trangThai` chuyển từ `Confirmed` sang `CheckedIn`, ghi nhận `thoiGianCheckIn`. |
| **Error situations** | Mã QR / mã hẹn không tồn tại (`404 Not Found`); Lịch hẹn của bác sĩ khác (`403 Forbidden`); Sai ngày khám hoặc trạng thái không phải `Confirmed` (`400 Bad Request`). |
| **System state in the event of an error** | Trạng thái lịch hẹn không thay đổi; giao diện hiển thị lý do từ chối tiếp đón. |
| **Actors** | Bác sĩ (`Human`, `Primary`, `Active`). |
| **Trigger** | *External*: Bệnh nhân đến phòng khám xuất trình mã QR/mã hẹn, hoặc bác sĩ bấm nút xác nhận tiếp đón. |
| **Standard process** | (1) Bác sĩ mở trang Lịch khám hôm nay (`/bac-si`) để xem danh sách ca hẹn.<br/>(2) Bác sĩ quét mã QR / nhập mã `APT-...` hoặc bấm nút xác nhận trực tiếp.<br/>(3) Hệ thống tìm `LichHen`, xác thực quyền bác sĩ phụ trách, đúng ngày hôm nay và trạng thái `Confirmed`.<br/>(4) Hệ thống cập nhật `trangThai = CheckedIn`, `thoiGianCheckIn` và bật nút "Ghi bệnh án". |
| **Alternative processes** | (3') Quét mã QR của lịch hẹn ngày khác, đã tiếp đón hoặc đã hủy.<br/>(4') Hệ thống từ chối (`400 Bad Request`) và hiển thị cảnh báo chi tiết cho bác sĩ. |

#### UC-10 & UC-10a: Ghi bệnh án & Chọn khung giờ hẹn tái khám tự động
| Mục đặc tả | Nội dung chi tiết |
|---|---|
| **Name** | Ghi bệnh án & Hẹn tái khám (`UC-10`, mở rộng `UC-10a`) |
| **Short description** | Bác sĩ nhập chẩn đoán, đơn thuốc, lời dặn cho ca khám đã tiếp đón và (tùy chọn) chọn ô trống trên bảng tuần để tự động tạo lịch hẹn tái khám. |
| **Precondition** | Ca khám thuộc bác sĩ đang đăng nhập, ở trạng thái `CheckedIn` và chưa có bản ghi `HoSoBenhAn`. |
| **Postcondition** | Tạo mới `HoSoBenhAn`, chuyển `LichHen.trangThai = Completed`; nếu chọn khung tái khám (`UC-10a`), tự động tạo `LichHen` tái khám (`Confirmed`) và khóa `CaLamViec.conTrong = false` trong cùng giao dịch. |
| **Error situations** | Ca khám đã có bệnh án (`409 Conflict`); Ca khám chưa check-in (`400 Bad Request`); Khung giờ tái khám vừa bị đặt hoặc không thuộc bác sĩ (`409 Conflict`). |
| **System state in the event of an error** | Giao dịch bị `ROLLBACK`; không lưu bệnh án, không đổi trạng thái ca khám hay khung giờ tái khám. |
| **Actors** | Bác sĩ (`Human`, `Primary`, `Active`). |
| **Trigger** | *External*: Bác sĩ bấm "Ghi bệnh án" trên ca khám hôm nay và nhấn "Lưu bệnh án". |
| **Standard process** | (1) Bác sĩ mở biểu mẫu Ghi bệnh án, nhập Chẩn đoán, Đơn thuốc, Lời dặn.<br/>(2) (Tùy chọn – Extension Point `Chọn lịch tái khám`, `UC-10a`) Bác sĩ chọn 1 ô trống trên bảng tuần 30 phút của mình.<br/>(3) Bác sĩ nhấn "Lưu bệnh án".<br/>(4) Hệ thống mở giao dịch nguyên tử: lưu `HoSoBenhAn`, chuyển lịch hiện tại sang `Completed`; nếu có khung tái khám thì kiểm tra khả dụng, khóa ô và tạo `LichHen` tái khám.<br/>(5) Hệ thống xác nhận giao dịch và thông báo hoàn tất. |
| **Alternative processes** | (2') Không hẹn tái khám: bỏ trống lịch tái khám và lưu bệnh án bình thường.<br/>(4') Khung tái khám vừa bị đặt trùng: hệ thống hoàn tác giao dịch và báo `409 Conflict` để bác sĩ chọn ô khác. |

#### UC-11 & UC-12: Quản lý bảng tuần Ca làm việc 30 phút & Dời lịch khám
| Mục đặc tả | Nội dung chi tiết |
|---|---|
| **Name** | Quản lý bảng tuần Ca làm việc 30 phút & Dời lịch (`UC-11`, `UC-12`) |
| **Short description** | Bác sĩ xem lịch tuần 7 ngày theo từng khung 30 phút (Ca sáng `08:00–11:30`, Nghỉ trưa `11:30–13:00`, Ca chiều `13:00–17:00`), tạo hàng loạt ca 30 phút và dời lịch khám/tái khám của chính mình sang khung giờ trống khác. |
| **Precondition** | Bác sĩ đã đăng nhập (`Role == Doctor`). Khi dời lịch (`UC-12`), lịch hẹn phải thuộc bác sĩ đó, đang ở trạng thái `Confirmed` và khung đích phải của chính bác sĩ đó, `conTrong == true`, chưa qua giờ. |
| **Postcondition** | Hiển thị/tạo đúng bảng tuần 30 phút; khi dời lịch thành công, khung cũ mở lại `conTrong = true`, khung mới khóa `conTrong = false` và `LichHen` trỏ sang khung mới trong cùng giao dịch. |
| **Error situations** | Khung giờ mới đã có người đặt (`409 Conflict`); Cố dời lịch không thuộc mình hoặc sang khung của bác sĩ khác (`403 Forbidden`); Cố tạo/xóa khung giờ đã qua (`400 Bad Request`). |
| **System state in the event of an error** | Giao dịch hoán đổi khung giờ bị `ROLLBACK`; lịch hẹn giữ nguyên khung giờ ban đầu. |
| **Actors** | Bác sĩ (`Human`, `Primary`, `Active`). |
| **Trigger** | *External*: Bác sĩ truy cập `/bac-si/ca-lam-viec`, tạo ca hàng loạt hoặc bấm "Dời lịch khám" trên thẻ chi tiết. |
| **Standard process** | (1) Hệ thống tải danh sách `CaLamViec` trong tuần; nếu ngày từ hôm nay trở đi chưa có ca thì khởi tạo 15 khung 30 phút mặc định.<br/>(2) Bác sĩ có thể tạo bổ sung khung giờ hàng loạt bằng cách chọn ngày, giờ bắt đầu và giờ kết thúc (bước nhảy 30 phút).<br/>(3) Để dời lịch (`UC-12`), bác sĩ chọn ca `Confirmed` của mình, chọn 1 ô trống mới của mình và xác nhận.<br/>(4) Hệ thống mở giao dịch nguyên tử: mở khung cũ, khóa khung mới và cập nhật `LichHen`. |
| **Alternative processes** | (3') Bác sĩ hủy thao tác dời lịch trước khi xác nhận: hệ thống quay về chế độ xem bình thường mà không thay đổi CSDL. |

#### UC-13 & UC-14: Quản lý Hồ sơ bệnh án (Xem, In, Xuất PDF A4) & Thông báo
| Mục đặc tả | Nội dung chi tiết |
|---|---|
| **Name** | Xuất / In PDF bệnh án A4 & Xem thông báo (`UC-13`, `UC-14`) |
| **Short description** | Bác sĩ tra cứu hồ sơ bệnh án đã lập (`/bac-si/benh-an`), xem chi tiết dạng hộp thoại, in trực tiếp hoặc xuất PDF chuẩn 1 trang A4 và theo dõi thông báo lịch khám cùng lịch sử in/xuất PDF (`/bac-si/thong-bao`). |
| **Precondition** | Bác sĩ đã đăng nhập (`Role == Doctor`). |
| **Postcondition** | Hiển thị đầy đủ chi tiết bệnh án, kết xuất bản in/PDF 1 trang A4 thành công và ghi nhận mốc thời gian vào danh sách lịch sử in/thông báo. |
| **Error situations** | Không tìm thấy bệnh án khớp từ khóa; Trình duyệt chặn cửa sổ in. |
| **System state in the event of an error** | Hiển thị thông báo không có dữ liệu hoặc nhắc cho phép cửa sổ in, không ảnh hưởng dữ liệu CSDL. |
| **Actors** | Bác sĩ (`Human`, `Primary`, `Active`). |
| **Trigger** | *External*: Bác sĩ mở `/bac-si/benh-an` hoặc chuông thông báo `/bac-si/thong-bao`. |
| **Standard process** | (1) Hệ thống tải danh sách bệnh án của bác sĩ.<br/>(2) Bác sĩ bấm **"Xem hồ sơ bệnh án"** để xem chi tiết, hoặc bấm **"In bệnh án"** / **"Xuất PDF"** để kết xuất 1 trang A4.<br/>(3) Hệ thống ghi nhận sự kiện in/xuất PDF vào lịch sử thông báo bác sĩ.<br/>(4) Tại `/bac-si/thong-bao`, hiển thị thông báo mới nhất trước kèm lịch sử in/xuất PDF. |
| **Alternative processes** | (1') Mở liên kết `?ma=APT-YYYYMMDD-XXX` từ bảng tuần ca làm việc: hệ thống tự lọc đúng hồ sơ bệnh án tương ứng. |

---

## PHẦN 3. PHÂN HỆ QUẢN TRỊ VIÊN (ADMIN)

### 3.1. Sơ đồ Use Case Phân hệ Quản trị viên

```mermaid
flowchart LR
    AD["◯<br/>─┼─<br/>╱ ╲<br/>Quản trị viên<br/>(Primary)"]

    subgraph SYS_AD ["Phân hệ Quản trị viên"]
        UC15(["UC-15: Quản lý chuyên khoa"])
        UC16(["UC-16: Quản lý hồ sơ bác sĩ"])
        UC17(["UC-17: Quản lý tài khoản (khóa / mở)"])
        UC18(["UC-18: Điều phối / Chuyển ca lịch hẹn"])
        UC19(["UC-19: Dashboard thống kê doanh thu"])
        UC20(["UC-20: Xem & Hủy mọi lịch hẹn (không giới hạn 2h)"])
    end

    AD --- UC15
    AD --- UC16
    AD --- UC17
    AD --- UC18
    AD --- UC19
    AD --- UC20

    classDef actor fill:transparent,stroke:none,color:#0c4a6e,font-weight:600;
    class AD actor;
```

### 3.2. Tóm tắt Đặc tả các Use Case Quản trị viên

- **UC-15 – Quản lý chuyên khoa (`ChuyenKhoa`)**: Thêm, cập nhật hoặc vô hiệu hóa mềm (`dangHoatDong = false`) chuyên khoa tại `/quan-tri/chuyen-khoa`. Lỗi: trùng tên chuyên khoa (`409 Conflict`).
- **UC-16 – Quản lý hồ sơ bác sĩ (`BacSi`, `NguoiDung`)**: Khởi tạo tài khoản bác sĩ kèm hồ sơ chuyên môn (chuyên khoa, học vị, phòng khám, phí khám, năm kinh nghiệm) hoặc cập nhật trạng thái hoạt động tại `/quan-tri/bac-si`.
- **UC-17 – Quản lý tài khoản người dùng (`NguoiDung`)**: Tìm kiếm theo từ khóa/vai trò và khóa/mở khóa tài khoản (`dangHoatDong`) tại `/quan-tri/nguoi-dung`.
- **UC-18 – Điều phối / Chuyển ca lịch hẹn (`LichHen`, `CaLamViec`)**: Chuyển một lịch hẹn `Confirmed` sang khung giờ trống của cùng bác sĩ hoặc bác sĩ khác đang hoạt động, đồng bộ lại bác sĩ phụ trách và phí khám trong cùng giao dịch nguyên tử.
- **UC-19 – Dashboard thống kê & doanh thu**: Theo dõi tổng số bệnh nhân, bác sĩ, lịch hẹn hôm nay, biểu đồ phân bố 7 ngày gần nhất và doanh thu thực tế theo chuyên khoa từ các ca đã hoàn thành (`Completed`).
- **UC-20 – Xem & Hủy mọi lịch hẹn (không giới hạn 2 giờ)**: Quản trị viên tra cứu toàn bộ lịch hẹn toàn phòng khám và có quyền hủy lịch hẹn đang ở trạng thái `Pending` / `Confirmed` mà được miễn giới hạn 2 giờ trước giờ khám, đồng thời mở lại khung giờ trống.
