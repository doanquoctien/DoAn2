import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CalendarClock, FileDown, Printer } from 'lucide-react';
import { lich_hen_api } from '../../services/lich_hen_api';
import { dinh_dang_gio, dinh_dang_ngay, dinh_dang_ngay_gio } from '../../utils/dinh_dang_ngay';
import {
  danh_dau_da_xem_thong_bao_bs,
  dem_thong_bao_chua_xem_bs,
  lay_lich_su_xuat_in,
} from '../../utils/xuat_benh_an';

export default function ChuongThongBaoBacSi() {
  const [mo_hop, dat_mo_hop] = useState(false);
  const [tab, dat_tab] = useState('lich_kham'); // 'lich_kham' | 'lich_su_in'
  const [ds_lich_kham, dat_ds_lich_kham] = useState([]);
  const [ds_lich_su_in, dat_ds_lich_su_in] = useState(() => lay_lich_su_xuat_in());
  const [, dat_dem_cap_nhat] = useState(0);
  const hop_ref = useRef(null);

  useEffect(() => {
    async function tai_lich() {
      try {
        const res = await lich_hen_api.lay_lich_bac_si('');
        const ds_moi = [...(res.data || [])].sort((a, b) => {
          const ngay_a = `${String(a.workDate || '')}_${String(a.startTime || '')}`;
          const ngay_b = `${String(b.workDate || '')}_${String(b.startTime || '')}`;
          if (ngay_b !== ngay_a) return ngay_b.localeCompare(ngay_a);
          return (b.appointmentId || 0) - (a.appointmentId || 0);
        });
        dat_ds_lich_kham(ds_moi);
        if (mo_hop) {
          danh_dau_da_xem_thong_bao_bs(ds_moi, lay_lich_su_xuat_in());
        }
      } catch {
        // Bỏ qua lỗi ngầm trên chuông
      }
    }
    tai_lich();
  }, [mo_hop]);

  useEffect(() => {
    function cap_nhat_lich_su() {
      dat_ds_lich_su_in(lay_lich_su_xuat_in());
      dat_dem_cap_nhat((c) => c + 1);
    }
    window.addEventListener('cap_nhat_thong_bao_bs', cap_nhat_lich_su);
    return () => window.removeEventListener('cap_nhat_thong_bao_bs', cap_nhat_lich_su);
  }, []);

  useEffect(() => {
    function xu_ly_nhan_ngoai(su_kien) {
      if (hop_ref.current && !hop_ref.current.contains(su_kien.target)) {
        dat_mo_hop(false);
      }
    }
    document.addEventListener('mousedown', xu_ly_nhan_ngoai);
    return () => document.removeEventListener('mousedown', xu_ly_nhan_ngoai);
  }, []);

  function xu_ly_bam_chuong() {
    const trang_thai_moi = !mo_hop;
    dat_mo_hop(trang_thai_moi);
    if (trang_thai_moi) {
      danh_dau_da_xem_thong_bao_bs(ds_lich_kham, ds_lich_su_in);
    }
  }

  const so_chua_xem = dem_thong_bao_chua_xem_bs(ds_lich_kham, ds_lich_su_in);

  return (
    <div ref={hop_ref} className="relative">
      <button
        type="button"
        onClick={xu_ly_bam_chuong}
        aria-label="Thông báo bác sĩ"
        title="Thông báo lịch khám & Lịch sử xuất PDF / In bệnh án"
        className="relative p-2 rounded-full text-slate-600 hover:bg-sky-50 hover:text-sky-600 transition-colors"
      >
        <Bell className="w-5 h-5" />
        {so_chua_xem > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
            {so_chua_xem > 99 ? '99+' : so_chua_xem}
          </span>
        )}
      </button>

      {mo_hop && (
        <div className="fixed right-3 top-16 sm:absolute sm:right-0 sm:top-auto sm:mt-2 w-[min(24rem,calc(100vw-1.5rem))] bg-white rounded-[20px] border border-sky-200 shadow-2xl z-50 overflow-hidden">
          <div className="p-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
            <span className="text-sm font-bold text-slate-900">Thông báo của bác sĩ</span>
            <Link
              to="/bac-si/thong-bao"
              onClick={() => dat_mo_hop(false)}
              className="text-xs font-semibold text-sky-600 hover:underline"
            >
              Xem tất cả
            </Link>
          </div>

          <div className="grid grid-cols-2 border-b border-slate-200 text-xs font-semibold">
            <button
              type="button"
              onClick={() => dat_tab('lich_kham')}
              className={`py-2.5 px-2 flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
                tab === 'lich_kham'
                  ? 'border-sky-600 text-sky-600 bg-sky-50/50'
                  : 'border-transparent text-slate-600 hover:bg-slate-50'
              }`}
            >
              <CalendarClock className="w-3.5 h-3.5" />
              Lịch khám ({ds_lich_kham.length})
            </button>
            <button
              type="button"
              onClick={() => dat_tab('lich_su_in')}
              className={`py-2.5 px-2 flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
                tab === 'lich_su_in'
                  ? 'border-sky-600 text-sky-600 bg-sky-50/50'
                  : 'border-transparent text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Printer className="w-3.5 h-3.5" />
              Xuất PDF & In ({ds_lich_su_in.length})
            </button>
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {tab === 'lich_kham' ? (
              ds_lich_kham.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  Không có thông báo lịch khám bệnh nào.
                </div>
              ) : (
                ds_lich_kham.slice(0, 6).map((lh) => (
                  <Link
                    key={lh.appointmentId}
                    to="/bac-si/thong-bao"
                    onClick={() => dat_mo_hop(false)}
                    className="block p-3 hover:bg-slate-50 transition-colors space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-sky-700">
                        {lh.appointmentCode}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {dinh_dang_ngay(lh.workDate)} ({dinh_dang_gio(lh.startTime)})
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-slate-900">
                      Bệnh nhân: {lh.patientName}
                    </p>
                    {lh.symptom && (
                      <p className="text-[11px] text-slate-500 truncate">
                        Triệu chứng: {lh.symptom}
                      </p>
                    )}
                  </Link>
                ))
              )
            ) : ds_lich_su_in.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                Chưa có lịch sử xuất PDF hoặc in bệnh án.
              </div>
            ) : (
              ds_lich_su_in.slice(0, 8).map((item) => (
                <Link
                  key={item.id}
                  to="/bac-si/thong-bao"
                  onClick={() => dat_mo_hop(false)}
                  className="block p-3 hover:bg-slate-50 transition-colors space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-700">
                      {item.loai === 'XUAT_PDF' ? (
                        <>
                          <FileDown className="w-3 h-3" />
                          Xuất PDF
                        </>
                      ) : (
                        <>
                          <Printer className="w-3 h-3" />
                          In bệnh án
                        </>
                      )}
                      <span>• {item.appointmentCode}</span>
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-slate-900">
                    BN: {item.patientName}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {dinh_dang_ngay_gio(item.thoi_gian)}
                  </p>
                </Link>
              ))
            )}
          </div>

          <div className="p-2.5 border-t border-slate-200 bg-slate-50 text-center">
            <Link
              to="/bac-si/thong-bao"
              onClick={() => dat_mo_hop(false)}
              className="block w-full py-1.5 bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700"
            >
              Mở trang Thông báo & Lịch sử
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
