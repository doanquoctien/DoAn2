# 11. Từ điển thuật ngữ Anh – Việt (dùng để đặt tên)

Dùng đúng từ trong bảng khi đặt tên hàm/biến. **Thêm từ mới vào đây trước khi dùng.**

## Thực thể
| Tiếng Anh (đặc tả) | Tiếng Việt không dấu | Ghi chú |
|---|---|---|
| User | `nguoi_dung` | |
| Role | `vai_tro` | |
| Patient | `benh_nhan` | |
| Doctor | `bac_si` | |
| Admin | `quan_tri_vien` | |
| Staff | `nhan_vien` | Thực thể cha TPT của Admin, Lễ tân |
| Receptionist | `le_tan` | Tiếp đón QR, Walk-in, Thu phí |
| Specialty | `chuyen_khoa` | |
| Schedule / Time slot | `ca_lam_viec` / `khung_gio` | `ca_lam_viec` = ngày làm; `khung_gio` = khoảng 30 phút |
| Schedule template | `mau_lich_dinh_ky` | Bác sĩ đăng ký rảnh/nghỉ chờ Admin duyệt |
| Appointment | `lich_hen` | |
| Invoice | `hoa_don` | Hóa đơn phí khám |
| Payment | `thanh_toan` | Giao dịch Cash / VNPay / VietQR |
| System config | `cau_hinh_he_thong` | Tham số BR01–BR10 |
| Medical record | `benh_an` | |
| Diagnosis | `chan_doan` | |
| Prescription | `don_thuoc` | |
| Symptom | `trieu_chung` | |
| Follow-up date | `ngay_tai_kham` | |
| Clinic room | `phong_kham` | |
| Consultation fee | `gia_kham` | |
| Title (học vị) | `hoc_vi` | |

## Thuộc tính thường gặp
| Tiếng Anh | Tiếng Việt không dấu |
|---|---|
| id | `ma` (ví dụ `ma_bac_si`) hoặc `id` |
| code | `ma` |
| name / full name | `ten` / `ho_ten` |
| email | `email` |
| phone number | `so_dien_thoai` |
| password | `mat_khau` |
| gender | `gioi_tinh` |
| date of birth | `ngay_sinh` |
| date | `ngay` |
| time | `gio` |
| status | `trang_thai` |
| note | `ghi_chu` |
| description | `mo_ta` |
| image | `hinh_anh` |
| list | `danh_sach` |
| total | `tong` |
| count | `so_luong` |
| revenue | `doanh_thu` |

## Trạng thái
| Enum | Tiếng Việt | Biến boolean |
|---|---|---|
| Pending | `cho_xac_nhan` | |
| Confirmed | `da_xac_nhan` | |
| CheckedIn | `da_check_in` | `da_check_in` |
| Completed | `da_hoan_thanh` | `da_hoan_thanh` |
| Cancelled | `da_huy` | `da_huy` |
| NoShow | `vang_mat` | |
| Expired | `qua_han` | Treo cuối ngày chưa lập bệnh án |
| Unpaid / Paid / Refunded | `chua_thanh_toan` / `da_thanh_toan` / `da_hoan_tien` | Trạng thái hóa đơn |
| IsAvailable | `con_trong` | `con_trong` |
| IsActive | `dang_hoat_dong` | `dang_hoat_dong` |

## Hành động
| Tiếng Anh | Tiếng Việt không dấu |
|---|---|
| book | `dat` (`dat_lich_kham`) |
| cancel | `huy` |
| register | `dang_ky` |
| login | `dang_nhap` |
| logout | `dang_xuat` |
| search | `tim_kiem` |
| filter | `loc` |
| check-in | `check_in` |
| scan | `quet` |
| send | `gui` |
| confirm | `xac_nhan` |
| reschedule | `doi_lich` |
| collect fee | `thu_phi` |
| refund | `hoan_tien` |
| propose change | `de_xuat` |
| approve | `duyet` |
| reassign | `chuyen_ca` |
| lock / unlock | `khoa` / `mo_khoa` |
| statistics | `thong_ke` |

## Từ giữ nguyên
`token`, `jwt`, `qr`, `api`, `email`, `dashboard`, `check_in`, `id`.
