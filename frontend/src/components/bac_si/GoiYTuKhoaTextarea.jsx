import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Sparkles, Clock, BookOpen, Check, X, ChevronUp } from 'lucide-react';
import {
  tim_kiem_goi_y_chan_doan,
  tim_kiem_goi_y_don_thuoc
} from '../../utils/du_lieu_y_khoa_mau';

/**
 * Lấy dòng hiện tại hoặc từ khóa hiện tại mà con trỏ đang đứng
 */
function lay_tu_khoa_hien_tai(van_ban, con_tro, loai) {
  if (!van_ban) return '';
  if (loai === 'chan_doan') {
    return van_ban.trim();
  }
  // Đối với Đơn thuốc: lấy dòng hiện tại mà con trỏ đang ở
  const vi_tri = con_tro !== undefined ? con_tro : van_ban.length;
  const chuoi_truoc_con_tro = van_ban.slice(0, vi_tri);
  const cac_dong = chuoi_truoc_con_tro.split('\n');
  const dong_hien_tai = cac_dong[cac_dong.length - 1];
  // Loại bỏ tiền tố số thứ tự (ví dụ: "1. ", "2. ")
  return dong_hien_tai.replace(/^\s*\d+[.)]\s*/, '').trim();
}

/**
 * GoiYTuKhoaTextarea
 * Component nhập liệu thông minh dành cho Bác sĩ (Chẩn đoán & Đơn thuốc):
 * - Bấm vào gợi ý là điền ngay vào textarea, không cần nhấn thêm bất kỳ phím nào
 * - Hỗ trợ nhấn Phím cách (Space) / Tab / Enter để chọn phương án đang highlight
 * - Lăn chuột (Mouse Wheel) hoặc phím mũi tên Lên/Xuống để duyệt các phương án
 * - Gợi ý nhanh (Quick chips) từ lịch sử đã kê
 */
export default function GoiYTuKhoaTextarea({
  loai = 'chan_doan', // 'chan_doan' | 'don_thuoc'
  label = 'Nội dung',
  required = false,
  rows = 3,
  value = '',
  onChange,
  placeholder = '',
  chanDoanHienTai = '',
  lichSuBacSi = { chan_doan: [], don_thuoc: [], dong_thuoc: [] },
  className = ''
}) {
  const [mo_goi_y, dat_mo_goi_y] = useState(false);
  const [vi_tri_chon, dat_vi_tri_chon] = useState(0);
  const [bat_du_doan, dat_bat_du_doan] = useState(true);
  const [tu_khoa_tim_kiem, dat_tu_khoa_tim_kiem] = useState('');

  const hop_chua_ref = useRef(null);
  const textarea_ref = useRef(null);
  const danh_sach_ref = useRef(null);
  const da_chon_goi_y_ref = useRef(false);

  // Cập nhật từ khóa tìm kiếm khi value hoặc con trỏ thay đổi
  useEffect(() => {
    if (!bat_du_doan) {
      dat_mo_goi_y(false);
      return;
    }
    const con_tro = textarea_ref.current?.selectionStart;
    const tk = lay_tu_khoa_hien_tai(value, con_tro, loai);
    dat_tu_khoa_tim_kiem(tk);
  }, [value, bat_du_doan, loai]);

  // Tính toán danh sách gợi ý phù hợp
  const danh_sach_goi_y = useMemo(() => {
    if (!bat_du_doan) return [];

    let ket_qua = [];
    if (loai === 'chan_doan') {
      ket_qua = tim_kiem_goi_y_chan_doan({
        tu_khoa: tu_khoa_tim_kiem,
        lich_su: lichSuBacSi.chan_doan || []
      });
      // Nếu nội dung hiện tại đã trùng khớp 100% với một gợi ý, ẩn gợi ý trùng lặp đó
      if (value.trim()) {
        const val_chuan = value.trim().toLowerCase();
        ket_qua = ket_qua.filter((item) => item.text.trim().toLowerCase() !== val_chuan);
      }
    } else if (loai === 'don_thuoc') {
      ket_qua = tim_kiem_goi_y_don_thuoc({
        tu_khoa: tu_khoa_tim_kiem,
        chan_doan_hien_tai: chanDoanHienTai,
        lich_su_don_thuoc: lichSuBacSi.don_thuoc || [],
        lich_su_dong_thuoc: lichSuBacSi.dong_thuoc || []
      });
      if (value.trim()) {
        const val_chuan = value.trim().toLowerCase();
        ket_qua = ket_qua.filter((item) => item.text.trim().toLowerCase() !== val_chuan);
      }
    }

    return ket_qua;
  }, [loai, tu_khoa_tim_kiem, chanDoanHienTai, lichSuBacSi, bat_du_doan, value]);

  // Reset vị trí chọn về 0 khi danh sách gợi ý thay đổi
  useEffect(() => {
    dat_vi_tri_chon(0);
  }, [danh_sach_goi_y]);

  // Đóng gợi ý khi click ra ngoài
  useEffect(() => {
    function xu_ly_click_ngoai(e) {
      if (hop_chua_ref.current && !hop_chua_ref.current.contains(e.target)) {
        dat_mo_goi_y(false);
      }
    }
    document.addEventListener('mousedown', xu_ly_click_ngoai);
    return () => document.removeEventListener('mousedown', xu_ly_click_ngoai);
  }, []);

  // Cuộn item được chọn vào tầm nhìn trong danh sách gợi ý
  useEffect(() => {
    if (danh_sach_ref.current && danh_sach_goi_y.length > 0) {
      const phan_tu_chon = danh_sach_ref.current.children[vi_tri_chon];
      if (phan_tu_chon) {
        phan_tu_chon.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }
  }, [vi_tri_chon, danh_sach_goi_y]);

  // Áp dụng gợi ý vào văn bản - Bấm là điền ngay lập tức và đóng dropdown
  function ap_dung_goi_y(item) {
    if (!item) return;

    // Đánh dấu đã chọn gợi ý để ngăn onFocus vô tình mở lại bảng
    da_chon_goi_y_ref.current = true;
    dat_mo_goi_y(false);

    if (loai === 'chan_doan') {
      onChange(item.text);
      return;
    }

    if (loai === 'don_thuoc') {
      // Nếu là Đơn thuốc toàn bộ (Template trọn gói)
      if (item.isTemplate) {
        onChange(item.text);
        return;
      }

      // Nếu là từng dòng thuốc đơn lẻ
      const con_tro = textarea_ref.current?.selectionStart || value.length;
      const van_ban_truoc = value.slice(0, con_tro);
      const van_ban_sau = value.slice(con_tro);

      const cac_dong = van_ban_truoc.split('\n');
      const dong_hien_tai = cac_dong[cac_dong.length - 1];

      // Tìm số thứ tự của dòng hiện tại (nếu có)
      const khop_stt = dong_hien_tai.match(/^\s*(\d+)[.)]/);
      let dong_moi = item.text;

      if (khop_stt) {
        const so = khop_stt[1];
        const text_khong_stt = item.text.replace(/^\s*\d+[.)]\s*/, '');
        dong_moi = `${so}. ${text_khong_stt}`;
      } else if (!dong_moi.match(/^\s*\d+[.)]/)) {
        const stt = cac_dong.length;
        dong_moi = `${stt}. ${dong_moi}`;
      }

      // Thay thế dòng hiện tại bằng dòng thuốc hoàn chỉnh và ngắt dòng mới
      cac_dong[cac_dong.length - 1] = dong_moi;
      const ket_qua_moi = `${cac_dong.join('\n')}\n${van_ban_sau.replace(/^\n?/, '')}`;

      onChange(ket_qua_moi);
    }
  }

  // Xử lý các phím: Phím cách (Space), Tab, Enter, Mũi tên Lên/Xuống, Esc
  function xu_ly_keydown(e) {
    if (!bat_du_doan) return;

    if (mo_goi_y && danh_sach_goi_y.length > 0) {
      // 1. Phím cách (Space) - Hoàn thành từ đang chọn
      if (e.key === ' ' && !e.shiftKey) {
        if (tu_khoa_tim_kiem.length >= 1) {
          e.preventDefault();
          ap_dung_goi_y(danh_sach_goi_y[vi_tri_chon]);
          return;
        }
      }

      // 2. Phím Tab hoặc Enter
      if (e.key === 'Tab' || (e.key === 'Enter' && !e.shiftKey && loai === 'chan_doan')) {
        e.preventDefault();
        ap_dung_goi_y(danh_sach_goi_y[vi_tri_chon]);
        return;
      }

      // 3. Phím Mũi tên Xuống
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        dat_vi_tri_chon((prev) => (prev + 1) % danh_sach_goi_y.length);
        return;
      }

      // 4. Phím Mũi tên Lên
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        dat_vi_tri_chon((prev) => (prev - 1 + danh_sach_goi_y.length) % danh_sach_goi_y.length);
        return;
      }

      // 5. Phím Escape để đóng nhanh
      if (e.key === 'Escape') {
        e.preventDefault();
        dat_mo_goi_y(false);
        return;
      }
    }

    // Ctrl+Space để chủ động mở lại bảng gợi ý
    if (e.key === ' ' && e.ctrlKey) {
      e.preventDefault();
      da_chon_goi_y_ref.current = false;
      dat_mo_goi_y(true);
    }
  }

  // Xử lý Lăn chuột (Mouse Wheel) để đổi phương án
  function xu_ly_lan_chuot(e) {
    if (mo_goi_y && danh_sach_goi_y.length > 1) {
      e.preventDefault();
      if (e.deltaY > 0) {
        dat_vi_tri_chon((prev) => (prev + 1) % danh_sach_goi_y.length);
      } else if (e.deltaY < 0) {
        dat_vi_tri_chon((prev) => (prev - 1 + danh_sach_goi_y.length) % danh_sach_goi_y.length);
      }
    }
  }

  // Quick Chips
  const chip_goi_y_nhanh = useMemo(() => {
    if (loai === 'chan_doan') {
      return (lichSuBacSi.chan_doan || []).slice(0, 3);
    }
    if (loai === 'don_thuoc') {
      return (lichSuBacSi.don_thuoc || []).slice(0, 2);
    }
    return [];
  }, [loai, lichSuBacSi]);

  return (
    <div ref={hop_chua_ref} className="relative space-y-1.5" onWheel={xu_ly_lan_chuot}>
      {/* Header dòng tiêu đề & nút bật/tắt dự đoán */}
      <div className="flex items-center justify-between">
        <label className="block text-sm font-medium text-slate-700">
          {label} {required && <span className="text-rose-500">*</span>}
        </label>

        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => dat_bat_du_doan(!bat_du_doan)}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border transition-colors ${
              bat_du_doan
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 font-medium'
                : 'bg-slate-100 text-slate-500 border-slate-200'
            }`}
            title="Bật/Tắt tính năng dự đoán từ khóa và tự động điền"
          >
            <Sparkles className="w-3 h-3 text-emerald-600" />
            <span>{bat_du_doan ? 'Dự đoán: Bật' : 'Dự đoán: Tắt'}</span>
          </button>
        </div>
      </div>

      {/* Quick Chips: Các mục bác sĩ hay dùng nhất */}
      {chip_goi_y_nhanh.length > 0 && !value && (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
            <Clock className="w-3 h-3 text-slate-400" />
            Đã kê gần đây:
          </span>
          {chip_goi_y_nhanh.map((item, idx) => (
            <button
              key={idx}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                ap_dung_goi_y(item);
              }}
              onClick={() => ap_dung_goi_y(item)}
              className="text-xs px-2.5 py-1 rounded-lg bg-sky-50 text-sky-800 hover:bg-sky-100 border border-sky-200 transition-colors truncate max-w-[200px]"
              title={item.text}
            >
              + {loai === 'don_thuoc' && item.diagnosis ? item.diagnosis : item.text.slice(0, 30)}
              {item.count ? ` (${item.count})` : ''}
            </button>
          ))}
        </div>
      )}

      {/* Textarea nhập liệu */}
      <div className="relative">
        <textarea
          ref={textarea_ref}
          required={required}
          rows={rows}
          value={value}
          onChange={(e) => {
            da_chon_goi_y_ref.current = false;
            onChange(e.target.value);
            if (bat_du_doan && !mo_goi_y) {
              dat_mo_goi_y(true);
            }
          }}
          onFocus={() => {
            if (bat_du_doan && !da_chon_goi_y_ref.current && danh_sach_goi_y.length > 0) {
              dat_mo_goi_y(true);
            }
          }}
          onKeyDown={xu_ly_keydown}
          placeholder={placeholder || (loai === 'chan_doan' ? 'Nhập tên bệnh hoặc triệu chứng...' : 'Nhập đơn thuốc (1. Tên thuốc liều dùng...)...')}
          className={`w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all ${className}`}
        />

        {/* Nút nhỏ mở dropdown gợi ý nếu có */}
        {bat_du_doan && (
          <button
            type="button"
            onClick={() => {
              da_chon_goi_y_ref.current = false;
              dat_mo_goi_y(!mo_goi_y);
            }}
            className="absolute top-2.5 right-2.5 p-1 text-slate-400 hover:text-emerald-600 transition-colors rounded-md"
            title="Xem danh sách từ khóa gợi ý"
          >
            {mo_goi_y ? <ChevronUp className="w-4 h-4" /> : <Sparkles className="w-4 h-4 text-emerald-600" />}
          </button>
        )}
      </div>

      {/* DROPDOWN DANH SÁCH DỰ ĐOÁN & GỢI Ý TỪ KHÓA */}
      {mo_goi_y && bat_du_doan && danh_sach_goi_y.length > 0 && (
        <div className="absolute left-0 right-0 z-50 mt-1 bg-white rounded-xl shadow-xl border border-slate-200 overflow-hidden divide-y divide-slate-100 animate-in fade-in duration-150">
          {/* Header gợi ý */}
          <div className="px-3.5 py-2 bg-gradient-to-r from-emerald-50 to-teal-50 flex items-center justify-between text-xs border-b border-emerald-100">
            <span className="font-semibold text-emerald-900 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              Gợi ý dự đoán ({danh_sach_goi_y.length} kết quả)
            </span>
            <span className="text-[11px] text-emerald-700 bg-white/80 px-2 py-0.5 rounded-full border border-emerald-200">
              Bấm vào gợi ý hoặc nhấn <strong>[Phím cách]</strong> để điền
            </span>
          </div>

          {/* Danh sách các kết quả gợi ý */}
          <div
            ref={danh_sach_ref}
            className="max-h-56 overflow-y-auto overscroll-contain py-1"
          >
            {danh_sach_goi_y.map((item, index) => {
              const la_dang_chon = index === vi_tri_chon;
              return (
                <div
                  key={item.id || index}
                  onMouseDown={(e) => {
                    // Ngăn chặn blur và điền ngay lập tức khi click
                    e.preventDefault();
                    ap_dung_goi_y(item);
                  }}
                  onClick={(e) => {
                    e.preventDefault();
                    ap_dung_goi_y(item);
                  }}
                  onMouseEnter={() => dat_vi_tri_chon(index)}
                  className={`px-3.5 py-2.5 cursor-pointer transition-colors flex items-start justify-between gap-3 ${
                    la_dang_chon
                      ? 'bg-emerald-50 text-emerald-950 border-l-4 border-emerald-600'
                      : 'hover:bg-slate-50 text-slate-800'
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-semibold ${la_dang_chon ? 'text-emerald-900' : 'text-slate-800'}`}>
                        {item.title || item.text}
                      </span>

                      {/* Huy hiệu nguồn gốc: Lịch sử vs Mẫu chuẩn */}
                      {item.isHistory ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 border border-amber-200">
                          <Clock className="w-2.5 h-2.5" />
                          {item.sourceLabel || 'Lịch sử đã kê'}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.2 rounded bg-sky-100 text-sky-800 border border-sky-200">
                          <BookOpen className="w-2.5 h-2.5" />
                          {item.sourceLabel || 'Mẫu chuẩn'}
                        </span>
                      )}
                    </div>

                    {/* Dòng xem trước chi tiết (nếu có đơn thuốc hoặc mô tả) */}
                    {item.preview && item.preview !== item.title && (
                      <p className="text-[11px] text-slate-500 mt-1 line-clamp-1 italic">
                        {item.preview}
                      </p>
                    )}
                  </div>

                  {/* Phím tắt chỉ dẫn ở mục đang chọn */}
                  {la_dang_chon && (
                    <div className="shrink-0 flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-white px-2 py-1 rounded-md border border-emerald-300 shadow-xs">
                      <span>Bấm chọn</span>
                      <Check className="w-3 h-3 text-emerald-600" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Footer chỉ dẫn thao tác: Phím cách & Lăn chuột */}
          <div className="px-3.5 py-2 bg-slate-50 text-[11px] text-slate-500 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200">
            <div className="flex items-center gap-3">
              <span>
                🖱️ <strong>Click chọn</strong> / ⌨️ <kbd className="px-1.5 py-0.5 bg-white border border-slate-300 rounded text-slate-700 font-semibold">Phím cách</kbd>: Điền ngay
              </span>
              <span>
                🖱️ <strong className="text-slate-700">Lăn chuột</strong> / <kbd className="px-1 py-0.5 bg-white border border-slate-300 rounded text-slate-700 font-semibold">↑</kbd><kbd className="px-1 py-0.5 bg-white border border-slate-300 rounded text-slate-700 font-semibold">↓</kbd>: Đổi phương án
              </span>
              <span>
                <kbd className="px-1 py-0.5 bg-white border border-slate-300 rounded text-slate-700 font-semibold">Esc</kbd>: Ẩn
              </span>
            </div>

            <button
              type="button"
              onClick={() => dat_mo_goi_y(false)}
              className="text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
