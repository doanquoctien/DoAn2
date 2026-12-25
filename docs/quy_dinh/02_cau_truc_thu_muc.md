# 02. Cấu trúc thư mục

## Cây thư mục

```
Do_An_2/
├── docs/
│   ├── quy_dinh/                  # Bộ quy định (các file này)
│   ├── phan_tich_thiet_ke/
│   │   ├── use_case/              # Use Case tổng quát + chi tiết 3 phân hệ
│   │   ├── erd/                   # Sơ đồ ERD
│   │   ├── sequence/              # Đặt lịch, đăng nhập JWT
│   │   ├── activity/              # Check-in, khám bệnh
│   │   └── wireframe/             # Mockup giao diện
│   ├── bao_cao/                   # Bản nháp báo cáo từng chương
│   ├── tai_lieu_tham_khao/
│   ├── anh_chup_man_hinh/         # Ảnh cho Chương 4
│   ├── test_case/                 # Bảng test case
│   └── bien_ban_gvhd/            # Biên bản các lần gặp GVHD
├── database/
│   ├── scripts/                   # InitDatabase.sql và các script cập nhật
│   └── seed_data/                 # Dữ liệu mẫu
├── backend/
│   ├── .editorconfig              # Ép quy ước đặt tên snake_case
│   ├── ClinicBooking.Api/
│   │   ├── Controllers/           # Chỉ nhận request, gọi Service, trả response
│   │   ├── Services/              # Nghiệp vụ
│   │   │   └── Interfaces/
│   │   ├── Repositories/          # Truy cập dữ liệu
│   │   │   └── Interfaces/
│   │   ├── Models/
│   │   │   ├── Entities/          # 7 entity ánh xạ bảng
│   │   │   ├── Dtos/              # Dữ liệu vào/ra API
│   │   │   └── Enums/             # Trạng thái lịch hẹn, vai trò...
│   │   ├── Data/                  # ClinicDbContext, cấu hình EF
│   │   ├── Helpers/               # JWT, QR, tạo mã lịch hẹn...
│   │   ├── Middlewares/           # Xử lý lỗi toàn cục
│   │   ├── Configurations/        # Đăng ký DI, JWT, CORS, OpenAPI
│   │   ├── BackgroundJobs/        # Gửi email nền
│   │   └── Properties/
│   └── ClinicBooking.Tests/
│       ├── UnitTests/
│       └── IntegrationTests/
├── frontend/
│   ├── public/
│   └── src/
│       ├── assets/
│       ├── components/chung/      # Component dùng lại nhiều nơi
│       ├── layouts/               # Header, Footer, khung từng phân hệ
│       ├── pages/
│       │   ├── chung/             # Trang chủ, đăng nhập, đăng ký
│       │   ├── benh_nhan/
│       │   ├── bac_si/
│       │   └── quan_tri/
│       ├── services/              # Gọi API (axios)
│       ├── hooks/
│       ├── context/               # Auth context...
│       ├── routes/                # Định tuyến + bảo vệ theo vai trò
│       ├── utils/
│       └── constants/
└── deliverables/                  # Chỉ chứa bản cuối để nộp
```

## Nguyên tắc đặt file
1. **Mỗi tầng một trách nhiệm.** Controller không chứa nghiệp vụ; Service không viết truy vấn SQL trực tiếp; Repository không chứa luật nghiệp vụ.
2. **Một class một file**, tên file trùng tên class.
3. Thư mục kỹ thuật dùng tên tiếng Anh chuẩn (`Controllers`, `components`, `services`...). Thư mục nghiệp vụ dùng tiếng Việt không dấu snake_case (`benh_nhan`, `bac_si`, `quan_tri`).
4. Thư mục rỗng giữ lại bằng file `.gitkeep`.
5. Không đặt file trong `deliverables/` khi chưa hoàn chỉnh.
6. Ảnh chụp màn hình đặt tên: `chuong4_<so_thu_tu>_<mo_ta>.png`, ví dụ `chuong4_03_man_hinh_ma_qr.png`.
7. Tài liệu thiết kế đặt tên: `<loai>_<noi_dung>_v<so>.<duoi>`, ví dụ `erd_clinic_booking_v2.drawio`.
