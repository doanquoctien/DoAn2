# 12. Checklist trước khi commit / trước khi gặp GVHD

## Mỗi lần commit
- [ ] Code build được, không còn cảnh báo đặt tên (`.editorconfig` / ESLint).
- [ ] Hàm, biến, tham số: tiếng Việt không dấu `abcd_abcd`; không viết tắt.
- [ ] Không có bí mật (mật khẩu, khóa, chuỗi kết nối) trong code.
- [ ] Không còn `console.log`, code chú thích thừa, `TODO` chưa xử lý.
- [ ] Controller không chứa nghiệp vụ; trả DTO, không trả Entity.
- [ ] Có kiểm tra dữ liệu vào và kiểm tra quyền (vai trò + quyền sở hữu).
- [ ] Chức năng mới có test hoặc có kịch bản thử ghi lại.
- [ ] Commit message đúng mẫu, một commit một việc.

## Mỗi mốc GVHD
- [ ] Merge vào `main`, gắn tag.
- [ ] Chạy thử toàn bộ luồng chính từ đầu đến cuối trên máy sạch.
- [ ] Cập nhật bảng endpoint ở `07_quy_uoc_api.md` và danh sách gói ở `01`.
- [ ] Ghi biên bản buổi gặp vào `docs/bien_ban_gvhd/`.
- [ ] Chụp ảnh màn hình mới vào `docs/anh_chup_man_hinh/`.

## Trước khi nộp
- [ ] `InitDatabase.sql` chạy sạch trên SQL Server mới, có dữ liệu mẫu.
- [ ] Hướng dẫn cài đặt trong README đủ để người khác chạy được.
- [ ] Báo cáo đúng số trang, đúng quy cách theo quyết định của trường.
- [ ] `deliverables/`: mã nguồn sạch (không `bin`, `obj`, `node_modules`), báo cáo Word + PDF, slide.
- [ ] Không còn dữ liệu cá nhân thật.
