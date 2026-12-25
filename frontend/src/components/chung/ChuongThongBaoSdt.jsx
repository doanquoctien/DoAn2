import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, BellRing, CheckCheck, MessageSquare, Phone, Trash2 } from 'lucide-react';
import { use_thong_bao } from '../../hooks/use_thong_bao';
import {
  danh_dau_tat_ca_sms_da_doc,
  lay_hop_thu_sms,
  xoa_hop_thu_sms,
} from '../../utils/thong_bao_sms';
import { dinh_dang_ngay_gio } from '../../utils/dinh_dang_ngay';

export default function ChuongThongBaoSdt({ nguoi_dung }) {
  const khoa_luu = `nhan_thong_bao_sdt_${nguoi_dung?.userId || 'khach'}`;
  const [da_bat, dat_da_bat] = useState(() => localStorage.getItem(khoa_luu) !== '0');
  const [mo_hop, dat_mo_hop] = useState(false);
  const [ds_sms, dat_ds_sms] = useState([]);
  const hop_ref = useRef(null);
  const { hien_thong_bao } = use_thong_bao();

  const tai_danh_sach_sms = useCallback(() => {
    const ds = lay_hop_thu_sms(nguoi_dung?.phoneNumber, nguoi_dung?.userId);
    dat_ds_sms(ds);
  }, [nguoi_dung?.phoneNumber, nguoi_dung?.userId]);

  useEffect(() => {
    dat_da_bat(localStorage.getItem(khoa_luu) !== '0');
    tai_danh_sach_sms();
  }, [khoa_luu, tai_danh_sach_sms]);

  useEffect(() => {
    function xu_ly_tin_moi(su_kien) {
      const chi_tiet = su_kien.detail;
      const sdt_hien_tai = nguoi_dung?.phoneNumber || '';
      const uid_hien_tai = nguoi_dung?.userId;
      if (
        (chi_tiet?.sdt && sdt_hien_tai && chi_tiet.sdt === sdt_hien_tai) ||
        (chi_tiet?.benh_nhan_id && uid_hien_tai && chi_tiet.benh_nhan_id === uid_hien_tai)
      ) {
        tai_danh_sach_sms();
        hien_thong_bao(
          `📲 [Tin nhắn SMS đến ${chi_tiet.sdt || 'SĐT của bạn'}]: ${chi_tiet.noi_dung}`,
          'info'
        );
      }
    }

    function xu_ly_cap_nhat() {
      tai_danh_sach_sms();
    }

    window.addEventListener('sms_thong_bao_moi', xu_ly_tin_moi);
    window.addEventListener('sms_da_cap_nhat', xu_ly_cap_nhat);
    return () => {
      window.removeEventListener('sms_thong_bao_moi', xu_ly_tin_moi);
      window.removeEventListener('sms_da_cap_nhat', xu_ly_cap_nhat);
    };
  }, [nguoi_dung, tai_danh_sach_sms, hien_thong_bao]);

  useEffect(() => {
    function xu_ly_nhan_ngoai(su_kien) {
      if (hop_ref.current && !hop_ref.current.contains(su_kien.target)) {
        dat_mo_hop(false);
      }
    }
    document.addEventListener('mousedown', xu_ly_nhan_ngoai);
    return () => document.removeEventListener('mousedown', xu_ly_nhan_ngoai);
  }, []);

  function xu_ly_bat_tat() {
    if (!nguoi_dung?.phoneNumber) {
      hien_thong_bao('Vui lòng cập nhật số điện thoại trong Hồ sơ cá nhân trước.', 'info');
      return;
    }
    const trang_thai_moi = !da_bat;
    dat_da_bat(trang_thai_moi);
    localStorage.setItem(khoa_luu, trang_thai_moi ? '1' : '0');
    hien_thong_bao(
      trang_thai_moi
        ? `Đã bật nhận thông báo qua SĐT ${nguoi_dung.phoneNumber}`
        : 'Đã tắt nhận thông báo qua SĐT'
    );
  }

  function xu_ly_danh_dau_da_doc() {
    danh_dau_tat_ca_sms_da_doc(nguoi_dung?.phoneNumber, nguoi_dung?.userId);
    tai_danh_sach_sms();
  }

  function xu_ly_xoa_lich_su() {
    xoa_hop_thu_sms(nguoi_dung?.phoneNumber, nguoi_dung?.userId);
    tai_danh_sach_sms();
    hien_thong_bao('Đã xóa lịch sử tin nhắn SMS.');
  }

  const so_chua_doc = ds_sms.filter((t) => !t.da_doc).length;

  return (
    <div ref={hop_ref} className="relative">
      <button
        type="button"
        onClick={() => {
          dat_mo_hop(!mo_hop);
          if (!mo_hop && so_chua_doc > 0) {
            xu_ly_danh_dau_da_doc();
          }
        }}
        aria-label="Thông báo qua số điện thoại"
        title={
          so_chua_doc > 0
            ? `Có ${so_chua_doc} thông báo SMS mới qua SĐT`
            : 'Hộp thư thông báo qua SĐT'
        }
        className="relative p-2 rounded-full text-slate-600 hover:bg-slate-100 hover:text-sky-600 transition-colors"
      >
        {so_chua_doc > 0 ? (
          <BellRing className="w-5 h-5 text-amber-500 animate-bounce" />
        ) : da_bat ? (
          <BellRing className="w-5 h-5 text-sky-600" />
        ) : (
          <Bell className="w-5 h-5" />
        )}
        {so_chua_doc > 0 ? (
          <span className="absolute -top-0.5 -right-0.5 px-1.5 py-0.2 text-[10px] font-bold text-white bg-rose-500 rounded-full ring-2 ring-white">
            {so_chua_doc}
          </span>
        ) : (
          da_bat && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white" />
          )
        )}
      </button>

      {mo_hop && (
        <div className="fixed right-3 top-16 sm:absolute sm:right-0 sm:top-auto sm:mt-2 w-[min(24rem,calc(100vw-1.5rem))] bg-white rounded-[20px] border border-sky-200 shadow-2xl p-4 z-50 space-y-3 max-h-[80vh] overflow-y-auto">
          <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2.5">
            <div>
              <p className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Phone className="w-4 h-4 text-sky-600" />
                Thông báo qua SĐT / SMS
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Tin nhắn SMS tự động khi bác sĩ dời lịch hẹn hoặc cập nhật.
              </p>
            </div>
            {ds_sms.length > 0 && (
              <button
                type="button"
                onClick={xu_ly_xoa_lich_su}
                title="Xóa lịch sử SMS"
                className="text-slate-400 hover:text-rose-600 p-1 rounded-lg"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center justify-between bg-sky-50/70 border border-sky-100 rounded-xl px-3 py-2 text-xs">
            <div className="flex items-center gap-2 text-slate-700">
              <Phone className="w-3.5 h-3.5 text-sky-600 shrink-0" />
              <span className="font-semibold text-slate-900">
                {nguoi_dung?.phoneNumber || 'Chưa cập nhật SĐT'}
              </span>
            </div>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                da_bat
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-slate-200 text-slate-600'
              }`}
            >
              {da_bat ? 'Đang bật SMS' : 'Đã tắt'}
            </span>
          </div>

          {/* Danh sách tin nhắn SMS */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
              <span>Hộp thư tin nhắn ({ds_sms.length})</span>
              {so_chua_doc > 0 && (
                <button
                  type="button"
                  onClick={xu_ly_danh_dau_da_doc}
                  className="text-sky-600 hover:underline flex items-center gap-1"
                >
                  <CheckCheck className="w-3 h-3" />
                  Đọc tất cả
                </button>
              )}
            </div>

            {ds_sms.length === 0 ? (
              <div className="p-4 bg-slate-50 border border-dashed border-slate-200 rounded-xl text-center text-xs text-slate-500">
                Chưa có tin nhắn SMS nào gửi tới số điện thoại này.
              </div>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {ds_sms.map((tin) => (
                  <div
                    key={tin.id}
                    className={`p-3 rounded-xl border text-xs space-y-1.5 transition-colors ${
                      !tin.da_doc
                        ? 'bg-amber-50/80 border-amber-300 ring-1 ring-amber-200'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 font-bold text-sky-800">
                        <MessageSquare className="w-3.5 h-3.5 text-amber-600" />
                        <span>{tin.tieu_de || 'Thông báo dời lịch'}</span>
                      </div>
                      <span className="text-[10px] text-slate-400">
                        {dinh_dang_ngay_gio(tin.thoi_gian)}
                      </span>
                    </div>
                    <p className="text-slate-800 leading-relaxed font-normal bg-white/70 p-2 rounded-lg border border-slate-100 font-mono text-[11px]">
                      {tin.noi_dung}
                    </p>
                    <div className="flex items-center justify-between text-[10px] text-emerald-700 pt-0.5">
                      <span className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                        Đã gửi tới SĐT {tin.sdt || nguoi_dung?.phoneNumber}
                      </span>
                      {tin.ma_lich_hen && (
                        <span className="font-semibold text-sky-700">#{tin.ma_lich_hen}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Nút bật/tắt nhận thông báo qua SĐT */}
          {nguoi_dung?.phoneNumber ? (
            <button
              type="button"
              onClick={xu_ly_bat_tat}
              className={`w-full py-2 rounded-xl text-xs font-semibold transition-colors ${
                da_bat
                  ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
                  : 'bg-sky-600 text-white hover:bg-sky-700'
              }`}
            >
              {da_bat ? 'Tạm dừng nhận thông báo qua SĐT' : 'Bật nhận thông báo qua SĐT'}
            </button>
          ) : (
            <Link
              to="/benh-nhan/ho-so"
              onClick={() => dat_mo_hop(false)}
              className="block w-full text-center py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700"
            >
              Cập nhật số điện thoại ngay
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
