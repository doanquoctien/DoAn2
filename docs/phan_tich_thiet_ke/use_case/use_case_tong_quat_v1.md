# Sơ đồ Use Case Tổng quát – Hệ thống ClinicBooking

Tài liệu được xây dựng tuân thủ chặt chẽ chuẩn **UML 2.x** (theo giáo trình *The Use Case Diagram*): phân tách rõ **System Boundary**, phân loại **Actor** theo 3 cặp tiêu chí, sử dụng **Abstract Actor Generalization** để biểu diễn chính xác quan hệ "Hoặc (Either/Or)", sử dụng đúng chiều quan hệ `«include»` / `«extend»` kèm **Extension Points & Conditions**, và không mô hình hóa quy trình tuần tự trên biểu đồ Use Case.

---

## 1. Xác định & Phân loại Tác nhân (Actors)

Tất cả các Actor đều nằm **bên ngoài ranh giới hệ thống** (`System Boundary`) và được phân loại theo 3 cặp tiêu chí chuẩn UML:

| Tác nhân (Actor) | Human / Non-human | Primary / Secondary | Active / Passive | Vai trò & Mối quan hệ kế thừa |
|---|---|---|---|---|
| **Khách vãng lai** | Human | Primary | Active | Người dùng chưa đăng nhập; có thể đăng ký tài khoản bệnh nhân (`UC-01`) và tìm kiếm bác sĩ / tra cứu ca trống (`UC-03`). |
| **`{abstract} Người dùng`** | Human | Primary | Active | Actor trừu tượng tổng quát hóa cho 3 vai trò người dùng hệ thống (`Bệnh nhân`, `Bác sĩ`, `Quản trị viên`) dùng chung chức năng Đăng nhập (`UC-02`) và Quản lý hồ sơ cá nhân. |
| **Bệnh nhân (`Patient`)** | Human | Primary | Active | Kế thừa `{abstract} Người dùng`. Tìm bác sĩ, đặt lịch khám 30 phút, xem/tải QR check-in, xem lịch sử & chi tiết bệnh án, hủy lịch ($\ge 2$ giờ), sử dụng Chatbot tư vấn sức khỏe & Hotline/Zalo. |
| **Bác sĩ (`Doctor`)** | Human | Primary | Active | Kế thừa `{abstract} Người dùng`. Quản lý lịch khám hôm nay & tiếp đón (QR / xác nhận), ghi bệnh án & hẹn tái khám, quản lý bảng tuần ca làm việc 30 phút, dời lịch khám / tái khám của mình, xem/in/xuất PDF bệnh án A4, theo dõi thông báo. |
| **Quản trị viên (`Admin`)** | Human | Primary | Active | Kế thừa `{abstract} Người dùng`. Quản lý chuyên khoa, quản lý bác sĩ, quản lý tài khoản người dùng (khóa/mở), điều phối chuyển ca lịch hẹn, xem Dashboard thống kê doanh thu, xem & hủy mọi lịch hẹn (không giới hạn 2 giờ). |
| **`«actor» E-Mail Server (SMTP)`** | Non-human | Secondary | Passive | Hệ thống bên ngoài nhận tín hiệu từ tiến trình gửi email nền để gửi email xác nhận lịch khám kèm ảnh mã QR và thông báo khi lịch hẹn được dời ca. |
| **`«actor» Dịch vụ Thông báo SMS`** | Non-human | Secondary | Passive | Hệ thống ngoài gửi nội dung thông báo thay đổi thời gian khám tới số điện thoại bệnh nhân khi Bác sĩ (`UC-12`, trước ≥ 12 giờ) hoặc Quản trị viên (`UC-18`) dời lịch. |
| **`«actor» Medical Reference Portals`** | Non-human | Secondary | Passive | Các cổng thông tin y khoa bệnh viện uy tín bên ngoài được hệ thống tra cứu khi bệnh nhân đặt câu hỏi qua Chatbot sức khỏe. |
| **`«actor» Google Gemini API`** | Non-human | Secondary | Passive | Dịch vụ AI tạo sinh (`gemini-3.1-flash-lite` kèm chuỗi dự phòng) tổng hợp phản hồi tư vấn y khoa ngắn gọn, đính kèm cảnh báo 115 và nhánh dự phòng nội bộ. |

---

## 2. Biểu đồ Use Case Tổng quát Toàn hệ thống

> **Tuân thủ các quy tắc chuẩn UML**:
> - Mọi tác nhân con người vẽ dưới dạng **người que (Stick Figure)** đặt bên ngoài ranh giới hệ thống `ClinicBooking System`; tác nhân hệ thống ngoài vẽ dưới dạng hộp `«actor»`.
> - Ba vai trò chính **Bệnh nhân**, **Bác sĩ**, **Quản trị viên** đều là **Primary Actor** và cùng kế thừa `{abstract} Người dùng` (không tạo tác nhân trừu tượng dư thừa; tách rõ `UC-12 Dời lịch khám / tái khám` cho Bác sĩ và `UC-18 Điều phối / Chuyển ca lịch hẹn` cho Quản trị viên).
> - Tách `UC-10a Chọn khung giờ tái khám` mở rộng (`«extend»`) `UC-10 Ghi bệnh án & Hẹn tái khám` ở cùng mức trừu tượng; `UC-05 Xem & Tải mã QR check-in` chỉ là Use Case được `UC-04` tích hợp (`«include»`), đồng thời Bệnh nhân có thể mở trực tiếp từ lịch hẹn.

```mermaid
%%{init: {'theme': 'default', 'themeVariables': {'fontSize': '18px'}, 'flowchart': {'nodeSpacing': 16, 'rankSpacing': 46, 'padding': 12}}}%%
flowchart LR
    %% ================= ACTORS (DANG NGUOI QUE - BEN NGOAI RANH GIOI HE THONG) =================
    GUEST["◯<br/>─┼─<br/>╱ ╲<br/>Khách vãng lai"]
    ABS_USER["◯<br/>─┼─<br/>╱ ╲<br/>{abstract}<br/>Người dùng"]
    BN["◯<br/>─┼─<br/>╱ ╲<br/>Bệnh nhân<br/>(Primary)"]
    BS["◯<br/>─┼─<br/>╱ ╲<br/>Bác sĩ<br/>(Primary)"]
    AD["◯<br/>─┼─<br/>╱ ╲<br/>Quản trị viên<br/>(Primary)"]

    BN -->|kế thừa| ABS_USER
    BS -->|kế thừa| ABS_USER
    AD -->|kế thừa| ABS_USER

    %% ================= SYSTEM BOUNDARY (2 COT NGANG CAN DOI TREN 1 TRANG A4) =================
    subgraph SYSTEM ["System Boundary: ClinicBooking System"]
        %% Cot 1 trong System Boundary (11 Use Cases)
        UC_REG(["UC-01: Đăng ký tài khoản"])
        UC_LOGIN(["UC-02: Đăng nhập hệ thống"])
        UC_PROF(["Quản lý hồ sơ cá nhân"])
        UC_SEARCH(["UC-03: Tìm bác sĩ & Tra cứu ca trống"])
        UC_BOOK(["UC-04: Đặt lịch khám trực tuyến"])
        UC_HISTORY(["UC-07: Xem lịch sử & Chi tiết bệnh án<br/>---<br/>extension point: Hủy lịch"])
        UC_CHAT(["UC-08: Tư vấn sức khỏe (Chatbot)"])
        UC_TODAY(["UC-09: Quản lý lịch hôm nay & Tiếp đón"])
        UC_RECORD(["UC-10: Ghi bệnh án & Hẹn tái khám<br/>---<br/>extension point: Chọn lịch tái khám"])
        UC_SCHED(["UC-11: Quản lý bảng tuần ca 30 phút"])
        UC_DOC_MOVE(["UC-12: Dời lịch khám / tái khám"])

        %% Cot 2 trong System Boundary (11 Use Cases)
        UC_QR(["UC-05: Xem & Tải mã QR check-in"])
        UC_CANCEL(["UC-06: Hủy lịch khám"])
        UC_FOLLOWUP(["UC-10a: Chọn khung giờ tái khám"])
        UC_DOC_REC(["UC-13: Xuất / In PDF bệnh án A4"])
        UC_NOTIF(["UC-14: Xem thông báo & Lịch sử in"])
        UC_SPEC(["UC-15: Quản lý chuyên khoa"])
        UC_DOC(["UC-16: Quản lý hồ sơ bác sĩ"])
        UC_USER(["UC-17: Quản lý tài khoản (khóa / mở)"])
        UC_REASSIGN(["UC-18: Điều phối / Chuyển ca lịch hẹn"])
        UC_STATS(["UC-19: Dashboard thống kê doanh thu"])
        UC_ADMIN_CANCEL(["UC-20: Xem & Hủy mọi lịch hẹn (không giới hạn 2h)"])

        %% Quan he «include» & «extend» chuan UML + Dan trang 2 cot
        UC_BOOK -.->|"«include»"| UC_QR
        UC_HISTORY <-.-|"«extend»<br/>[Confirmed/Pending, >= 2h]"| UC_CANCEL
        UC_RECORD <-.-|"«extend»<br/>[Bác sĩ hẹn tái khám]"| UC_FOLLOWUP
        UC_REG ~~~ UC_SPEC
        UC_LOGIN ~~~ UC_DOC
        UC_PROF ~~~ UC_USER
        UC_SEARCH ~~~ UC_REASSIGN
        UC_TODAY ~~~ UC_STATS
        UC_SCHED ~~~ UC_ADMIN_CANCEL
        UC_DOC_MOVE ~~~ UC_DOC_REC
        UC_CHAT ~~~ UC_NOTIF
    end

    %% ================= TAC NHAN HE THONG NGOAI =================
    MAIL["«actor»<br/>E-Mail Server<br/>(SMTP, Secondary)"]
    MED_WEB["«actor»<br/>Medical Reference<br/>Portals (Secondary)"]
    AI_API["«actor»<br/>Google Gemini API<br/>(Secondary)"]

    %% ================= ASSOCIATIONS (LIEN KET) =================
    GUEST --- UC_REG
    GUEST --- UC_SEARCH

    ABS_USER --- UC_LOGIN
    ABS_USER --- UC_PROF

    BN --- UC_SEARCH
    BN --- UC_BOOK
    BN --- UC_QR
    BN --- UC_HISTORY
    BN --- UC_CHAT

    BS --- UC_TODAY
    BS --- UC_RECORD
    BS --- UC_SCHED
    BS --- UC_DOC_MOVE
    BS --- UC_DOC_REC
    BS --- UC_NOTIF

    AD --- UC_SPEC
    AD --- UC_DOC
    AD --- UC_USER
    AD --- UC_REASSIGN
    AD --- UC_STATS
    AD --- UC_ADMIN_CANCEL

    %% Lien ket tac nhan ngoai (Passive Secondary Actors)
    UC_QR ~~~ MAIL
    UC_BOOK --- MAIL
    UC_CHAT --- MED_WEB
    UC_CHAT --- AI_API

    %% Style: Actor nguoi que khong khung vien
    classDef actor fill:transparent,stroke:none,color:#0c4a6e,font-weight:700;
    classDef extactor fill:#fef3c7,stroke:#d97706,stroke-width:2px,color:#78350f,font-weight:600;
    classDef usecase fill:#ffffff,stroke:#334155,stroke-width:1.8px,color:#0f172a;
    class GUEST,ABS_USER,BN,BS,AD actor;
    class MAIL,MED_WEB,AI_API extactor;
    class UC_REG,UC_LOGIN,UC_PROF,UC_SEARCH,UC_BOOK,UC_QR,UC_CANCEL,UC_HISTORY,UC_CHAT,UC_TODAY,UC_RECORD,UC_FOLLOWUP,UC_SCHED,UC_DOC_MOVE,UC_DOC_REC,UC_NOTIF,UC_SPEC,UC_DOC,UC_USER,UC_REASSIGN,UC_STATS,UC_ADMIN_CANCEL usecase;
```

---

## 3. Giải thích các Mối quan hệ chuẩn UML trong Biểu đồ

1. **Generalization của Actor (Kế thừa tác nhân)**:
   - `Bệnh nhân`, `Bác sĩ`, `Quản trị viên` đều kế thừa `{abstract} Người dùng` $\Rightarrow$ Bất kỳ vai trò nào cũng sử dụng chung chức năng **Đăng nhập hệ thống (`UC-02`)** và **Quản lý hồ sơ cá nhân**.
   - `Khách vãng lai` là tác nhân chưa xác thực, chỉ thực hiện **Đăng ký tài khoản (`UC-01`)** và **Tìm bác sĩ & Tra cứu ca trống (`UC-03`)**.
2. **Mối quan hệ `«include»` (Bắt buộc tích hợp)**:
   - `UC-04 Đặt lịch khám trực tuyến` $\dashrightarrow$ `«include»` $\dashrightarrow$ `UC-05 Xem & Tải mã QR check-in`: Mỗi khi đặt lịch thành công, hệ thống bắt buộc khởi tạo mã định danh `MaQR` để hiển thị/tải mã check-in; ngoài ra Bệnh nhân cũng có thể mở trực tiếp `UC-05` từ trang lịch hẹn.
3. **Mối quan hệ `«extend»` (Mở rộng có điều kiện & Extension Points)**:
   - `UC-06 Hủy lịch khám` $\dashrightarrow$ `«extend»` $\dashrightarrow$ `UC-07 Xem lịch sử & Chi tiết bệnh án` tại Extension Point `Hủy lịch` với điều kiện `{TrangThai ∈ {Pending, Confirmed} && ThoiGianConLai >= 2h}`.
   - `UC-10a Chọn khung giờ tái khám` $\dashrightarrow$ `«extend»` $\dashrightarrow$ `UC-10 Ghi bệnh án & Hẹn tái khám` tại Extension Point `Chọn lịch tái khám` với điều kiện `{Bác sĩ hẹn tái khám}`.
4. **Liên kết với Non-human Secondary Passive Actors**:
   - `E-Mail Server (SMTP)` nhận tín hiệu từ `UC-04` để gửi email xác nhận kèm ảnh QR.
   - `Medical Reference Portals` và `Google Gemini API` hỗ trợ `UC-08 Tư vấn sức khỏe (Chatbot)` tra cứu nguồn bệnh viện uy tín, tổng hợp tư vấn y khoa ngắn gọn, gợi ý Card bác sĩ và đặt lịch gần nhất.

---

> Xem bảng đặc tả chi tiết 10 trường chuẩn UML cho từng Use Case tại [use_case_chi_tiet_v1.md](file:///e:/DoAn_2/docs/phan_tich_thiet_ke/use_case/use_case_chi_tiet_v1.md).
