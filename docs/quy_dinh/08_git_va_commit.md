# 08. Git và Commit

## Nhánh
| Nhánh | Mục đích |
|---|---|
| `main` | Bản ổn định, chạy được, dùng để nộp |
| `develop` | Tích hợp hằng ngày |
| `feature/<ma_chuc_nang>_<mo_ta>` | Mỗi chức năng một nhánh, ví dụ `feature/f_pat_03_dat_lich` |
| `fix/<mo_ta>` | Sửa lỗi |
| `docs/<mo_ta>` | Chỉ sửa tài liệu/báo cáo |

Quy trình: tạo nhánh từ `develop` → làm xong → merge vào `develop` → cuối mỗi mốc GVHD merge vào `main` và gắn tag (`v0.2-backend`, `v0.3-frontend`...).

## Commit message
Mẫu: `<loai>(<pham_vi>): <mo_ta_ngan>`

| Loại | Dùng khi |
|---|---|
| `feat` | Thêm chức năng |
| `fix` | Sửa lỗi |
| `docs` | Tài liệu, báo cáo |
| `refactor` | Sửa cấu trúc, không đổi hành vi |
| `test` | Thêm/sửa test |
| `chore` | Cấu hình, gói thư viện |
| `db` | Script cơ sở dữ liệu |

Ví dụ:
```
feat(appointments): đặt lịch kèm sinh mã QR
fix(schedules): sửa lỗi hiển thị khung giờ đã đặt
db(scripts): thêm unique index chống đặt trùng
```
- Mô tả viết tiếng Việt (có dấu được), ≤ 72 ký tự, không kết thúc bằng dấu chấm.
- Mỗi commit làm **một việc**, build được.

## Quy tắc
1. Commit ít nhất mỗi ngày làm việc; không dồn một commit khổng lồ.
2. **Không commit**: `appsettings.Development.json`, `.env`, mật khẩu, `bin/`, `obj/`, `node_modules/`.
3. Lỡ commit bí mật: đổi ngay khóa đó, không chỉ xóa file.
4. Trước mỗi lần gặp GVHD: merge vào `main` và gắn tag.
5. Sao lưu repo lên GitHub/GitLab (private).
