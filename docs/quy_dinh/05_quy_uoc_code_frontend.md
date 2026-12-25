# 05. Quy ước code Frontend (React + Vite + Tailwind)

## Cấu trúc và đặt tên file
| Loại | Quy ước | Ví dụ |
|---|---|---|
| Component | PascalCase, 1 component/file | `DoctorCard.jsx` |
| Trang | PascalCase + hậu tố `Page` | `DanhSachBacSiPage.jsx` |
| Layout | PascalCase + hậu tố `Layout` | `BenhNhanLayout.jsx` |
| Hook | `use_...` snake_case | `use_xac_thuc.js` |
| Service gọi API | snake_case + hậu tố `_api` | `lich_hen_api.js` |
| Tiện ích | snake_case | `dinh_dang_ngay.js` |

Hàm, biến, tham số bên trong: theo `03_quy_uoc_dat_ten.md`.

## Quy tắc bắt buộc
1. **Chỉ dùng function component + hooks**, không dùng class component.
2. **Không gọi axios trực tiếp trong component.** Mọi lời gọi API nằm trong `src/services/`; có một instance axios chung gắn token và xử lý lỗi 401.
3. **Địa chỉ API** lấy từ `import.meta.env.VITE_API_URL` (file `.env`), không hard-code `localhost:5086`.
4. **Bảo vệ route theo vai trò** trong `src/routes/` (`Patient`, `Doctor`, `Admin`). Ẩn menu chưa đủ, backend vẫn phải kiểm tra quyền.
5. **Mỗi thao tác bất đồng bộ phải có 3 trạng thái**: đang tải, thành công, lỗi (hiển thị toast).
6. **Kiểm tra form** phía client (email, mật khẩu ≥ 8 ký tự, số điện thoại) trước khi gửi; server vẫn kiểm tra lại.
7. **Responsive**: thiết kế mobile-first bằng Tailwind (`sm:`, `md:`, `lg:`). Kiểm tra ở 375px, 768px, 1280px.
8. **Không lưu dữ liệu nhạy cảm** (bệnh án) trong `localStorage`. Token: chọn một cách lưu và ghi lại lý do trong báo cáo.
9. Văn bản hiển thị cho người dùng viết **tiếng Việt có dấu**, gom hằng chuỗi vào `src/constants/` nếu dùng lại.
10. Không để `console.log` trong bản nộp.

## Tailwind
- Dùng class tiện ích trực tiếp; chỉ tách component khi lặp ≥ 3 lần.
- Màu và khoảng cách dùng thang của Tailwind, hạn chế giá trị tùy ý `[...]`.

## Quét QR (bác sĩ / lễ tân)
- Dùng thư viện quét QR chạy trên trình duyệt và phải hoạt động qua **HTTPS hoặc localhost** (camera yêu cầu ngữ cảnh an toàn).
- Có phương án dự phòng: nhập tay mã lịch hẹn.
