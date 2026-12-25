# 03. Quy ước đặt tên  ★

## Quy tắc cốt lõi
**Tên hàm, biến, tham số được viết bằng tiếng Việt KHÔNG DẤU, dạng `abcd_abcd` (snake_case, toàn bộ chữ thường, ngăn cách bằng dấu gạch dưới).**

| Đúng | Sai | Lý do sai |
|---|---|---|
| `dat_lich_kham` | `DatLichKham`, `datLichKham` | Không dùng PascalCase/camelCase cho hàm/biến |
| `ma_lich_hen` | `mã_lịch_hẹn` | Có dấu |
| `danh_sach_bac_si` | `ds_bs` | Viết tắt khó hiểu |
| `lay_lich_su_dat_kham` | `get_lich_su` | Trộn Anh–Việt tùy tiện |
| `so_dien_thoai` | `sdt` | Viết tắt |
| `tong_doanh_thu_thang` | `tong_doanh_thu_cua_phong_kham_trong_thang_hien_tai` | Quá dài (tối đa 5 từ) |

## Phạm vi áp dụng

| Đối tượng | Quy ước | Ví dụ |
|---|---|---|
| Hàm / phương thức (C#, JS) | `snake_case` tiếng Việt, bắt đầu bằng **động từ** | `huy_lich_hen()` |
| Biến cục bộ | `snake_case` | `khung_gio_trong` |
| Tham số hàm | `snake_case` | `ma_bac_si`, `ngay_kham` |
| Field private (C#) | `_snake_case` | `_dich_vu_email` |
| Hằng số | `CHU_HOA_GACH_DUOI` | `SO_GIO_HUY_TOI_THIEU = 2` |
| Biến boolean | tiền tố `la_`, `co_`, `da_`, `can_` | `da_check_in`, `co_the_huy` |
| Hàm async (C#) | thêm hậu tố `_async` | `dat_lich_kham_async()` |
| Hàm xử lý sự kiện (React) | tiền tố `xu_ly_` | `xu_ly_bam_nut_dat_lich()` |
| Custom hook (React) | **bắt buộc** bắt đầu bằng `use` | `use_xac_thuc()` |

> Hook của React phải bắt đầu bằng `use` để hệ thống kiểm tra quy tắc hook hoạt động, nên đây là ngoại lệ duy nhất cho phần đầu tên.

## Ngoại lệ (giữ nguyên chuẩn của framework/kỹ thuật)
Các đối tượng sau **không** áp dụng snake_case tiếng Việt vì framework hoặc công cụ yêu cầu:

| Đối tượng | Quy ước | Ví dụ |
|---|---|---|
| Class, Interface, Enum (C#) | PascalCase, giữ tên theo đặc tả | `Appointment`, `IAppointmentService`, `AppointmentsController` |
| Thuộc tính Entity / DTO (C#) | PascalCase theo đúng tên cột DB | `WorkDate`, `ConsultationFee` |
| React Component | PascalCase, tên file trùng tên component | `DoctorCard.jsx` |
| Bảng, cột CSDL | PascalCase số nhiều (bảng), PascalCase (cột) | `Appointments.ScheduleId` |
| JSON trả về từ API | camelCase | `appointmentCode` |
| Route API | kebab-case, tiếng Anh | `/api/medical-records` |
| File/thư mục bắt buộc của framework | giữ nguyên | `Program.cs`, `appsettings.json`, `package.json` |
| File script SQL theo đặc tả | giữ nguyên | `InitDatabase.sql` |

## Quy tắc chọn từ
1. **Ưu tiên từ trong `11_tu_dien_thuat_ngu.md`.** Thuật ngữ nào chưa có thì thêm vào từ điển trước rồi mới dùng.
2. Cho phép giữ nguyên từ kỹ thuật không có bản dịch phổ biến: `token`, `jwt`, `qr`, `email`, `api`, `id`, `check_in`, `dashboard`. Ví dụ: `tao_token_jwt()`, `quet_ma_qr()`.
3. Không viết tắt trừ các từ ở mục 2.
4. Một khái niệm chỉ có **một** tên. Không dùng lẫn `lich_hen` và `cuoc_hen` cho cùng một thứ.
5. Tên phải nói rõ *làm gì* hoặc *chứa gì*. Không dùng `a`, `b`, `tmp`, `data`, `kq1`.
6. Tối đa **5 từ** mỗi tên. Quá dài thì tách hàm hoặc đổi tên.
7. Vòng lặp ngắn có thể dùng `i`, `j` hoặc `ban_ghi`, `phan_tu`.

## Động từ chuẩn cho hàm

| Hành động | Động từ | Ví dụ |
|---|---|---|
| Lấy 1 / nhiều bản ghi | `lay_` | `lay_chi_tiet_bac_si`, `lay_danh_sach_chuyen_khoa` |
| Tạo mới | `tao_` | `tao_lich_hen` |
| Cập nhật | `cap_nhat_` | `cap_nhat_trang_thai_lich_hen` |
| Xóa | `xoa_` | `xoa_chuyen_khoa` |
| Kiểm tra (trả boolean) | `kiem_tra_` | `kiem_tra_khung_gio_con_trong` |
| Tìm kiếm | `tim_` | `tim_bac_si_theo_ten` |
| Gửi | `gui_` | `gui_email_xac_nhan` |
| Xác thực | `xac_thuc_` | `xac_thuc_ma_qr` |
| Sinh/tạo chuỗi, mã | `sinh_` | `sinh_ma_lich_hen`, `sinh_anh_qr` |
| Chuyển đổi | `chuyen_` | `chuyen_entity_sang_dto` |
| Tính toán | `tinh_` | `tinh_tong_doanh_thu` |

## Ví dụ C#

```csharp
public class AppointmentService : IAppointmentService
{
    private const int SO_GIO_HUY_TOI_THIEU = 2;
    private readonly IAppointmentRepository _kho_lich_hen;

    public AppointmentService(IAppointmentRepository kho_lich_hen)
    {
        _kho_lich_hen = kho_lich_hen;
    }

    public async Task<AppointmentDto> dat_lich_kham_async(int ma_benh_nhan, DatLichRequest yeu_cau)
    {
        var khung_gio = await _kho_lich_hen.lay_khung_gio_async(yeu_cau.ScheduleId);
        bool con_trong = khung_gio != null && khung_gio.IsAvailable;
        if (!con_trong) throw new NghiepVuException("Khung giờ đã được đặt.");
        // ...
    }
}
```

## Ví dụ JavaScript / React

```jsx
// pages/benh_nhan/DatLichPage.jsx
export default function DatLichPage() {
  const [danh_sach_khung_gio, dat_danh_sach_khung_gio] = useState([]);
  const [dang_tai, dat_dang_tai] = useState(false);

  async function xu_ly_bam_nut_dat_lich(ma_khung_gio) {
    dat_dang_tai(true);
    try {
      await lich_hen_api.tao_lich_hen({ scheduleId: ma_khung_gio });
    } finally {
      dat_dang_tai(false);
    }
  }
  return <button onClick={() => xu_ly_bam_nut_dat_lich(1)}>Đặt lịch</button>;
}
```

> State setter của React đặt theo mẫu `dat_<ten_state>` thay cho `set<TenState>`.

## Công cụ ép quy ước
- Backend: `backend/.editorconfig` (cảnh báo khi hàm/biến/tham số không phải snake_case).
- Frontend: dán `frontend/eslint.rules.snippet.json` vào cấu hình ESLint (tắt `camelcase`, bật `id-match`).
