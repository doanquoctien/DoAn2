import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRightLeft,
  CalendarCheck2,
  CalendarPlus,
  CheckCircle2,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { mau_lich_api } from '../../services/mau_lich_api';
import { bac_si_api } from '../../services/bac_si_api';
import { lich_hen_api } from '../../services/lich_hen_api';
import { ca_lam_viec_api } from '../../services/ca_lam_viec_api';
import { use_thong_bao } from '../../hooks/use_thong_bao';
import { dinh_dang_gio, dinh_dang_ngay, lay_ngay_hom_nay_iso } from '../../utils/dinh_dang_ngay';
import TrangThaiBadge from '../../components/chung/TrangThaiBadge';
import KhungTaiTrang from '../../components/chung/KhungTaiTrang';

const CAC_THU_TRONG_TUAN = [
  { v: 1, l: 'T2' },
  { v: 2, l: 'T3' },
  { v: 3, l: 'T4' },
  { v: 4, l: 'T5' },
  { v: 5, l: 'T6' },
  { v: 6, l: 'T7' },
  { v: 0, l: 'CN' },
];

function cong_ngay_iso(ngay_iso, so_ngay) {
  const [nam, thang, ngay] = String(ngay_iso).split('-').map(Number);
  const d = new Date(nam, (thang || 1) - 1, ngay || 1);
  d.setDate(d.getDate() + so_ngay);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function DuyetLichVaDieuPhoiPage() {
  const hom_nay = lay_ngay_hom_nay_iso();
  const [tab_hien_tai, dat_tab_hien_tai] = useState('xep_lich');
  const [dang_tai, dat_dang_tai] = useState(true);

  const [ds_bac_si, dat_ds_bac_si] = useState([]);
  const [ds_mau_lich, dat_ds_mau_lich] = useState([]);
  const [ds_lich_hen, dat_ds_lich_hen] = useState([]);

  // Tab 1: Admin xếp lịch định kỳ hàng loạt & tùy chỉnh & xem/gỡ ca bác sĩ
  const [bs_dinh_ky_id, dat_bs_dinh_ky_id] = useState('');
  const [dk_tu_ngay, dat_dk_tu_ngay] = useState(hom_nay);
  const [dk_den_ngay, dat_dk_den_ngay] = useState(() => cong_ngay_iso(hom_nay, 14));
  const [dk_cac_thu, dat_dk_cac_thu] = useState([1, 2, 3, 4, 5]);
  const [dk_ca_sang, dat_dk_ca_sang] = useState(true);
  const [dk_ca_chieu, dat_dk_ca_chieu] = useState(true);
  const [dang_tao_hang_loat, dat_dang_tao_hang_loat] = useState(false);

  const [bs_xep_id, dat_bs_xep_id] = useState('');
  const [thu_xep, dat_thu_xep] = useState(2);
  const [gio_bat_dau_xep, dat_gio_bat_dau_xep] = useState('08:00');
  const [gio_ket_thuc_xep, dat_gio_ket_thuc_xep] = useState('11:30');
  const [tu_ngay_xep, dat_tu_ngay_xep] = useState(hom_nay);
  const [den_ngay_xep, dat_den_ngay_xep] = useState(() => cong_ngay_iso(hom_nay, 7));
  const [ghi_chu_xep, dat_ghi_chu_xep] = useState('');
  const [dang_xep_truc_tiep, dat_dang_xep_truc_tiep] = useState(false);

  // Xem & quản lý ca hiện có theo ngày
  const [bs_xem_ca_id, dat_bs_xem_ca_id] = useState('');
  const [ngay_xem_ca, dat_ngay_xem_ca] = useState(hom_nay);
  const [ds_ca_ngay, dat_ds_ca_ngay] = useState([]);
  const [dang_tai_ca_ngay, dat_dang_tai_ca_ngay] = useState(false);

  // Tab 2: Duyệt đơn xin nghỉ của Bác sĩ
  const [chi_cho_duyet, dat_chi_cho_duyet] = useState(true);
  const [tu_ngay_duyet, dat_tu_ngay_duyet] = useState(hom_nay);
  const [den_ngay_duyet, dat_den_ngay_duyet] = useState(() => cong_ngay_iso(hom_nay, 14));
  const [dang_duyet_id, dat_dang_duyet_id] = useState(null);

  // Tab 3: Điều phối lịch hẹn cùng chuyên khoa
  const [chi_hien_de_xuat, dat_chi_hien_de_xuat] = useState(true);
  const [lh_dieu_phoi, dat_lh_dieu_phoi] = useState(null);
  const [dp_bac_si_id, dat_dp_bac_si_id] = useState('');
  const [dp_ngay, dat_dp_ngay] = useState(hom_nay);
  const [dp_slots, dat_dp_slots] = useState([]);
  const [dp_slot_chon, dat_dp_slot_chon] = useState('');
  const [dang_tai_slot, dat_dang_tai_slot] = useState(false);
  const [dang_chuyen_ca, dat_dang_chuyen_ca] = useState(false);

  const { hien_thong_bao } = use_thong_bao();

  const tai_ca_bac_si_theo_ngay = useCallback(async (ma_bs, ngay) => {
    if (!ma_bs || !ngay) {
      dat_ds_ca_ngay([]);
      return;
    }
    dat_dang_tai_ca_ngay(true);
    try {
      const res = await ca_lam_viec_api.lay_theo_bac_si(ma_bs, ngay);
      dat_ds_ca_ngay(res.data || []);
    } catch {
      dat_ds_ca_ngay([]);
    } finally {
      dat_dang_tai_ca_ngay(false);
    }
  }, []);

  const tai_du_lieu = useCallback(async () => {
    dat_dang_tai(true);
    try {
      const [res_mau, res_bs, res_lh] = await Promise.all([
        mau_lich_api.lay_tat_ca(chi_cho_duyet),
        bac_si_api.lay_danh_sach({ page: 1, pageSize: 100 }),
        lich_hen_api.lay_tat_ca({}),
      ]);
      dat_ds_mau_lich(res_mau.data || []);
      const items_bs = res_bs.data?.items || [];
      dat_ds_bac_si(items_bs);
      if (items_bs.length > 0) {
        const id_dau = String(items_bs[0].doctorId);
        dat_bs_dinh_ky_id((cu) => cu || id_dau);
        dat_bs_xep_id((cu) => cu || id_dau);
        dat_bs_xem_ca_id((cu) => cu || id_dau);
      }
      dat_ds_lich_hen(res_lh.data || []);
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    } finally {
      dat_dang_tai(false);
    }
  }, [chi_cho_duyet, hien_thong_bao]);

  useEffect(() => {
    tai_du_lieu();
  }, [tai_du_lieu]);

  useEffect(() => {
    if (bs_xem_ca_id && ngay_xem_ca) {
      tai_ca_bac_si_theo_ngay(bs_xem_ca_id, ngay_xem_ca);
    }
  }, [bs_xem_ca_id, ngay_xem_ca, tai_ca_bac_si_theo_ngay]);

  function bat_tat_thu(thu) {
    dat_dk_cac_thu((cu) => (cu.includes(thu) ? cu.filter((x) => x !== thu) : [...cu, thu]));
  }

  async function xu_ly_xep_lich_hang_loat(su_kien) {
    su_kien.preventDefault();
    if (!bs_dinh_ky_id) return;
    if (dk_cac_thu.length === 0) {
      hien_thong_bao('Vui lòng chọn ít nhất một thứ trong tuần.', 'warning');
      return;
    }
    if (!dk_ca_sang && !dk_ca_chieu) {
      hien_thong_bao('Vui lòng chọn Ca sáng hoặc Ca chiều.', 'warning');
      return;
    }

    dat_dang_tao_hang_loat(true);
    try {
      const res = await ca_lam_viec_api.tao_lich_dinh_ky(
        {
          fromDate: dk_tu_ngay,
          toDate: dk_den_ngay,
          daysOfWeek: dk_cac_thu,
          includeMorning: dk_ca_sang,
          includeAfternoon: dk_ca_chieu,
          slotMinutes: 30,
        },
        Number(bs_dinh_ky_id)
      );
      hien_thong_bao(res.message || 'Đã xếp lịch làm việc định kỳ cho bác sĩ!');
      await tai_ca_bac_si_theo_ngay(bs_xem_ca_id, ngay_xem_ca);
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    } finally {
      dat_dang_tao_hang_loat(false);
    }
  }

  function dinh_dang_hms(val) {
    return String(val).length === 5 ? `${val}:00` : val;
  }

  async function xu_ly_tao_truc_tiep(su_kien) {
    su_kien.preventDefault();
    if (!bs_xep_id) return;
    dat_dang_xep_truc_tiep(true);
    try {
      const res = await mau_lich_api.quan_tri_tao_truc_tiep({
        doctorId: Number(bs_xep_id),
        dayOfWeekNumber: Number(thu_xep),
        startTime: dinh_dang_hms(gio_bat_dau_xep),
        endTime: dinh_dang_hms(gio_ket_thuc_xep),
        fromDate: tu_ngay_xep,
        toDate: den_ngay_xep,
        notes: ghi_chu_xep.trim() || null,
      });
      hien_thong_bao(res.message || 'Đã xếp lịch tùy chỉnh cho bác sĩ!');
      dat_ghi_chu_xep('');
      await tai_ca_bac_si_theo_ngay(bs_xem_ca_id, ngay_xem_ca);
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    } finally {
      dat_dang_xep_truc_tiep(false);
    }
  }

  async function xu_ly_xoa_ca(ma_khung_gio) {
    if (!window.confirm('Xác nhận xóa ca trống này khỏi lịch làm việc của bác sĩ?')) return;
    try {
      await ca_lam_viec_api.xoa(ma_khung_gio);
      hien_thong_bao('Đã xóa khung giờ làm việc.');
      await tai_ca_bac_si_theo_ngay(bs_xem_ca_id, ngay_xem_ca);
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    }
  }

  async function xu_ly_duyet_xin_nghi(ma_mau) {
    dat_dang_duyet_id(ma_mau);
    try {
      const res = await mau_lich_api.duyet_va_sinh_ca(ma_mau, {
        fromDate: tu_ngay_duyet,
        toDate: den_ngay_duyet,
      });
      hien_thong_bao(res.message || 'Đã duyệt đơn xin nghỉ và gỡ các ca trống liên quan.');
      await Promise.all([tai_du_lieu(), tai_ca_bac_si_theo_ngay(bs_xem_ca_id, ngay_xem_ca)]);
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    } finally {
      dat_dang_duyet_id(null);
    }
  }

  const tai_ca_trong_dieu_phoi = useCallback(async (ma_bs, ngay, ma_ca_cu) => {
    if (!ma_bs || !ngay) {
      dat_dp_slots([]);
      dat_dp_slot_chon('');
      return;
    }
    dat_dang_tai_slot(true);
    try {
      const res = await ca_lam_viec_api.lay_theo_bac_si(ma_bs, ngay, true);
      const ds = (res.data || []).filter((s) => s.isAvailable && s.scheduleId !== ma_ca_cu);
      dat_dp_slots(ds);
      dat_dp_slot_chon(ds.length > 0 ? String(ds[0].scheduleId) : '');
    } catch {
      dat_dp_slots([]);
      dat_dp_slot_chon('');
    } finally {
      dat_dang_tai_slot(false);
    }
  }, []);

  function mo_modal_dieu_phoi(lh) {
    const bs_cung_khoa = ds_bac_si.filter((bs) => bs.specialtyName === lh.specialtyName);
    const bs_mac_dinh = bs_cung_khoa.find((bs) => bs.doctorId !== lh.doctorId) || bs_cung_khoa[0];
    const id_bs = bs_mac_dinh ? String(bs_mac_dinh.doctorId) : String(lh.doctorId);
    const ngay_mac_dinh = String(lh.workDate).slice(0, 10) >= hom_nay ? String(lh.workDate).slice(0, 10) : hom_nay;

    dat_lh_dieu_phoi(lh);
    dat_dp_bac_si_id(id_bs);
    dat_dp_ngay(ngay_mac_dinh);
    tai_ca_trong_dieu_phoi(id_bs, ngay_mac_dinh, lh.scheduleId);
  }

  async function xu_ly_xac_nhan_chuyen_ca(su_kien) {
    su_kien.preventDefault();
    if (!lh_dieu_phoi || !dp_slot_chon) return;
    dat_dang_chuyen_ca(true);
    try {
      const res = await lich_hen_api.chuyen_ca(lh_dieu_phoi.appointmentId, Number(dp_slot_chon));
      hien_thong_bao(res.message || 'Điều phối chuyển ca thành công!');
      dat_lh_dieu_phoi(null);
      await tai_du_lieu();
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    } finally {
      dat_dang_chuyen_ca(false);
    }
  }

  const ds_don_xin_nghi = ds_mau_lich.filter((m) => m.requestType === 'XinNghi');
  const ds_dieu_phoi_loc = ds_lich_hen.filter((lh) => {
    const hop_trang_thai = lh.status === 'Pending' || lh.status === 'Confirmed';
    if (!hop_trang_thai) return false;
    return chi_hien_de_xuat ? Boolean(lh.hasRescheduleProposal) : true;
  });

  const bs_cung_chuyen_khoa = lh_dieu_phoi
    ? ds_bac_si.filter((bs) => bs.specialtyName === lh_dieu_phoi.specialtyName)
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-sky-950 flex items-center gap-2">
            <CalendarCheck2 className="w-6 h-6 text-sky-600" />
            Xếp lịch làm việc & Điều phối
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Quản trị viên xếp ca làm việc cho bác sĩ, phê duyệt đơn xin nghỉ và điều phối lịch hẹn cùng chuyên khoa
          </p>
        </div>
        <button
          type="button"
          onClick={tai_du_lieu}
          className="px-4 py-2 rounded-full border border-sky-200 bg-white text-sky-700 text-xs font-semibold hover:bg-sky-50 flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          Làm mới
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => dat_tab_hien_tai('xep_lich')}
          className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
            tab_hien_tai === 'xep_lich'
              ? 'bg-emerald-500 border-emerald-500 text-white shadow-xs'
              : 'bg-white border-sky-200 text-slate-600 hover:bg-sky-50 hover:text-sky-900'
          }`}
        >
          Xếp lịch làm việc bác sĩ
        </button>
        <button
          type="button"
          onClick={() => dat_tab_hien_tai('xin_nghi')}
          className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
            tab_hien_tai === 'xin_nghi'
              ? 'bg-emerald-500 border-emerald-500 text-white shadow-xs'
              : 'bg-white border-sky-200 text-slate-600 hover:bg-sky-50 hover:text-sky-900'
          }`}
        >
          Duyệt đơn xin nghỉ ({ds_don_xin_nghi.filter((m) => !m.isActive).length} chờ duyệt)
        </button>
        <button
          type="button"
          onClick={() => dat_tab_hien_tai('dieu_phoi')}
          className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
            tab_hien_tai === 'dieu_phoi'
              ? 'bg-emerald-500 border-emerald-500 text-white shadow-xs'
              : 'bg-white border-sky-200 text-slate-600 hover:bg-sky-50 hover:text-sky-900'
          }`}
        >
          Điều phối đề xuất dời/hủy (
          {ds_lich_hen.filter((x) => x.hasRescheduleProposal && (x.status === 'Confirmed' || x.status === 'Pending')).length}
          )
        </button>
      </div>

      {dang_tai ? (
        <KhungTaiTrang />
      ) : tab_hien_tai === 'xep_lich' ? (
        <div className="space-y-6">
          <form
            onSubmit={xu_ly_xep_lich_hang_loat}
            className="bg-white border border-sky-200 rounded-[20px] p-5 shadow-[0_8px_22px_rgba(2,132,199,0.08)] space-y-4"
          >
            <h2 className="font-bold text-sky-950 flex items-center gap-2 text-base">
              <CalendarPlus className="w-5 h-5 text-sky-600" />
              Xếp lịch định kỳ theo tuần cho Bác sĩ
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block text-slate-600 font-semibold mb-1">Chọn Bác sĩ *</label>
                <select
                  value={bs_dinh_ky_id}
                  onChange={(e) => dat_bs_dinh_ky_id(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-sky-200 bg-white"
                >
                  {ds_bac_si.map((bs) => (
                    <option key={bs.doctorId} value={bs.doctorId}>
                      {bs.fullName} ({bs.specialtyName})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-slate-600 font-semibold mb-1">Từ ngày *</label>
                <input
                  type="date"
                  required
                  min={hom_nay}
                  value={dk_tu_ngay}
                  onChange={(e) => dat_dk_tu_ngay(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-sky-200"
                />
              </div>
              <div>
                <label className="block text-slate-600 font-semibold mb-1">Đến ngày *</label>
                <input
                  type="date"
                  required
                  min={dk_tu_ngay || hom_nay}
                  value={dk_den_ngay}
                  onChange={(e) => dat_dk_den_ngay(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-sky-200"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">Các thứ làm việc *</label>
                <div className="flex flex-wrap gap-1.5">
                  {CAC_THU_TRONG_TUAN.map((thu) => {
                    const chon = dk_cac_thu.includes(thu.v);
                    return (
                      <button
                        key={thu.v}
                        type="button"
                        onClick={() => bat_tat_thu(thu.v)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-bold border cursor-pointer transition-colors ${
                          chon
                            ? 'bg-sky-600 text-white border-sky-600'
                            : 'bg-white text-slate-700 border-sky-200 hover:bg-sky-50'
                        }`}
                      >
                        {thu.l}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5 text-xs">
                <label className="block font-semibold text-slate-700">Buổi trực *</label>
                <div className="flex items-center gap-4">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={dk_ca_sang}
                      onChange={(e) => dat_dk_ca_sang(e.target.checked)}
                    />
                    Ca sáng (08:00 – 11:30)
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={dk_ca_chieu}
                      onChange={(e) => dat_dk_ca_chieu(e.target.checked)}
                    />
                    Ca chiều (13:00 – 17:00)
                  </label>
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={dang_tao_hang_loat || !bs_dinh_ky_id}
                className="px-5 py-2 rounded-full bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 disabled:opacity-50 shadow-xs cursor-pointer"
              >
                {dang_tao_hang_loat ? 'Đang sinh ca...' : 'Tạo lịch làm việc định kỳ'}
              </button>
            </div>
          </form>

          <form
            onSubmit={xu_ly_tao_truc_tiep}
            className="bg-white border border-sky-200 rounded-[20px] p-5 shadow-[0_8px_22px_rgba(2,132,199,0.08)] space-y-4"
          >
            <h2 className="font-bold text-sky-950 flex items-center gap-2 text-base">
              <Plus className="w-5 h-5 text-emerald-600" />
              Xếp khung giờ tùy chỉnh cho Bác sĩ
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block text-slate-600 font-semibold mb-1">Bác sĩ *</label>
                <select
                  value={bs_xep_id}
                  onChange={(e) => dat_bs_xep_id(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-sky-200 bg-white"
                >
                  {ds_bac_si.map((bs) => (
                    <option key={bs.doctorId} value={bs.doctorId}>
                      {bs.fullName} ({bs.specialtyName})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-slate-600 font-semibold mb-1">Thứ trong tuần *</label>
                <select
                  value={thu_xep}
                  onChange={(e) => dat_thu_xep(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-sky-200 bg-white"
                >
                  <option value={2}>Thứ 2</option>
                  <option value={3}>Thứ 3</option>
                  <option value={4}>Thứ 4</option>
                  <option value={5}>Thứ 5</option>
                  <option value={6}>Thứ 6</option>
                  <option value={7}>Thứ 7</option>
                  <option value={8}>Chủ nhật</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-600 font-semibold mb-1">Từ giờ – Đến giờ *</label>
                <div className="flex gap-1.5">
                  <input
                    type="time"
                    value={gio_bat_dau_xep}
                    onChange={(e) => dat_gio_bat_dau_xep(e.target.value)}
                    className="w-full px-2 py-2 rounded-xl border border-sky-200"
                  />
                  <input
                    type="time"
                    value={gio_ket_thuc_xep}
                    onChange={(e) => dat_gio_ket_thuc_xep(e.target.value)}
                    className="w-full px-2 py-2 rounded-xl border border-sky-200"
                  />
                </div>
              </div>
              <div>
                <label className="block text-slate-600 font-semibold mb-1">Khoảng ngày áp dụng *</label>
                <div className="flex gap-1.5">
                  <input
                    type="date"
                    value={tu_ngay_xep}
                    onChange={(e) => dat_tu_ngay_xep(e.target.value)}
                    className="w-full px-2 py-2 rounded-xl border border-sky-200"
                  />
                  <input
                    type="date"
                    value={den_ngay_xep}
                    onChange={(e) => dat_den_ngay_xep(e.target.value)}
                    className="w-full px-2 py-2 rounded-xl border border-sky-200"
                  />
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <input
                type="text"
                value={ghi_chu_xep}
                onChange={(e) => dat_ghi_chu_xep(e.target.value)}
                placeholder="Ghi chú lịch trực tiếp (tùy chọn)..."
                className="flex-1 min-w-[220px] px-3 py-2 rounded-xl border border-sky-200 text-xs"
              />
              <button
                type="submit"
                disabled={dang_xep_truc_tiep || !bs_xep_id}
                className="px-5 py-2 rounded-full bg-emerald-500 text-white text-xs font-semibold hover:bg-emerald-600 disabled:opacity-50 shadow-xs cursor-pointer"
              >
                {dang_xep_truc_tiep ? 'Đang xếp lịch...' : 'Xếp lịch & Sinh ca ngay'}
              </button>
            </div>
          </form>

          <div className="bg-white border border-sky-200 rounded-[20px] p-5 shadow-[0_8px_22px_rgba(2,132,199,0.08)] space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-bold text-sky-950 text-base">Tra cứu & Gỡ ca trống của Bác sĩ</h2>
                <p className="text-xs text-slate-500">
                  Admin có thể kiểm tra danh sách khung giờ hiện có của bác sĩ theo ngày và xóa các ca trống khi điều phối lại lịch
                </p>
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                <select
                  value={bs_xem_ca_id}
                  onChange={(e) => dat_bs_xem_ca_id(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-sky-200 bg-white"
                >
                  {ds_bac_si.map((bs) => (
                    <option key={bs.doctorId} value={bs.doctorId}>
                      {bs.fullName}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={ngay_xem_ca}
                  onChange={(e) => dat_ngay_xem_ca(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-sky-200"
                />
              </div>
            </div>

            {dang_tai_ca_ngay ? (
              <p className="text-xs text-slate-500 py-4 text-center">Đang tải ca làm việc...</p>
            ) : ds_ca_ngay.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center bg-sky-50/60 border border-sky-100 rounded-2xl">
                Bác sĩ chưa có ca làm việc nào vào ngày {dinh_dang_ngay(ngay_xem_ca)}.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2 text-xs">
                {ds_ca_ngay.map((ca) => (
                  <div
                    key={ca.scheduleId}
                    className={`p-2.5 rounded-xl border flex items-center justify-between gap-1 ${
                      ca.isAvailable ? 'bg-white border-sky-200' : 'bg-sky-50 border-sky-300 text-sky-900'
                    }`}
                  >
                    <div>
                      <p className="font-semibold">
                        {dinh_dang_gio(ca.startTime)}–{dinh_dang_gio(ca.endTime)}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {ca.isAvailable ? 'Trống' : 'Đã đặt'}
                      </p>
                    </div>
                    {ca.isAvailable && (
                      <button
                        type="button"
                        onClick={() => xu_ly_xoa_ca(ca.scheduleId)}
                        title="Xóa ca trống này"
                        className="p-1 text-rose-500 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : tab_hien_tai === 'xin_nghi' ? (
        <div className="space-y-6">
          <div className="bg-white border border-sky-200 rounded-[20px] p-4 shadow-[0_8px_22px_rgba(2,132,199,0.08)] flex flex-wrap items-end justify-between gap-4">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-sky-950">
              <input
                type="checkbox"
                checked={chi_cho_duyet}
                onChange={(e) => dat_chi_cho_duyet(e.target.checked)}
              />
              Chỉ hiển thị đơn xin nghỉ đang chờ duyệt
            </label>
            <div className="flex flex-wrap items-end gap-3 text-xs">
              <div>
                <label className="block text-slate-500 mb-1">Áp dụng nghỉ từ ngày</label>
                <input
                  type="date"
                  value={tu_ngay_duyet}
                  onChange={(e) => dat_tu_ngay_duyet(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-sky-200"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Đến ngày</label>
                <input
                  type="date"
                  value={den_ngay_duyet}
                  onChange={(e) => dat_den_ngay_duyet(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-sky-200"
                />
              </div>
            </div>
          </div>

          <div className="bg-white border border-sky-200 rounded-[20px] shadow-[0_8px_22px_rgba(2,132,199,0.08)] overflow-hidden">
            <div className="overflow-x-auto">
              {ds_don_xin_nghi.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-500">Không có đơn xin nghỉ nào của bác sĩ.</p>
              ) : (
                <table className="w-full text-sm text-left">
                <thead className="bg-sky-50/80 text-sky-900 text-xs uppercase border-b border-sky-200">
                  <tr>
                    <th className="px-4 py-3">Bác sĩ / Khoa</th>
                    <th className="px-4 py-3">Thứ / Giờ xin nghỉ</th>
                    <th className="px-4 py-3">Lý do xin nghỉ</th>
                    <th className="px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ds_don_xin_nghi.map((m) => (
                    <tr key={m.templateId}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{m.doctorName}</p>
                        <p className="text-xs text-slate-500">{m.specialtyName}</p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <strong>{m.dayOfWeekNumber === 8 ? 'Chủ nhật' : `Thứ ${m.dayOfWeekNumber}`}</strong>
                        {' · '}
                        {dinh_dang_gio(m.startTime)} – {dinh_dang_gio(m.endTime)}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">{m.notes || '—'}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2.5 py-0.5 text-xs font-semibold border ${
                            m.isActive
                              ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
                              : 'bg-amber-100 text-amber-800 border-amber-200'
                          }`}
                        >
                          {m.isActive ? 'Đã duyệt nghỉ' : 'Chờ duyệt'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {!m.isActive && (
                          <button
                            type="button"
                            disabled={dang_duyet_id === m.templateId}
                            onClick={() => xu_ly_duyet_xin_nghi(m.templateId)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-500 text-white text-xs font-semibold hover:bg-emerald-600 disabled:opacity-50 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {dang_duyet_id === m.templateId ? 'Đang duyệt...' : 'Duyệt & Gỡ ca trống'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-white border border-sky-200 rounded-[20px] p-4 shadow-[0_8px_22px_rgba(2,132,199,0.08)] flex items-center justify-between">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-sky-950">
              <input
                type="checkbox"
                checked={chi_hien_de_xuat}
                onChange={(e) => dat_chi_hien_de_xuat(e.target.checked)}
              />
              Chỉ hiển thị lịch hẹn có đề xuất dời/hủy từ Bác sĩ
            </label>
          </div>

          <div className="bg-white border border-sky-200 rounded-[20px] shadow-[0_8px_22px_rgba(2,132,199,0.08)] overflow-hidden">
            <div className="overflow-x-auto">
              {ds_dieu_phoi_loc.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-500">Không có lịch hẹn cần điều phối.</p>
              ) : (
                <table className="w-full text-sm text-left">
                <thead className="bg-sky-50/80 text-sky-900 text-xs uppercase border-b border-sky-200">
                  <tr>
                    <th className="px-4 py-3">Mã hẹn</th>
                    <th className="px-4 py-3">Bệnh nhân</th>
                    <th className="px-4 py-3">Bác sĩ & Khoa</th>
                    <th className="px-4 py-3">Lịch hiện tại</th>
                    <th className="px-4 py-3">Đề xuất dời/hủy</th>
                    <th className="px-4 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ds_dieu_phoi_loc.map((lh) => (
                    <tr key={lh.appointmentId}>
                      <td className="px-4 py-3 font-mono font-bold text-sky-700">
                        <p>{lh.appointmentCode}</p>
                        <TrangThaiBadge trang_thai={lh.status} />
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{lh.patientName}</p>
                        <p className="text-xs text-slate-500">{lh.patientPhone}</p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-semibold text-slate-800">{lh.doctorName}</p>
                        <p className="text-slate-500">{lh.specialtyName}</p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {dinh_dang_ngay(lh.workDate)} ({dinh_dang_gio(lh.startTime)})
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {lh.hasRescheduleProposal ? (
                          <span className="inline-block px-2 py-1 bg-amber-50 border border-amber-200 text-amber-800 font-medium">
                            {lh.proposalReason || 'Bác sĩ đề xuất chuyển ca'}
                          </span>
                        ) : (
                          <span className="text-slate-400">Không có</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => mo_modal_dieu_phoi(lh)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-amber-500 text-white text-xs font-semibold hover:bg-amber-600 cursor-pointer"
                        >
                          <ArrowRightLeft className="w-3.5 h-3.5" />
                          Điều phối cùng khoa
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              )}
            </div>
          </div>
        </div>
      )}

      {lh_dieu_phoi && (
        <div className="fixed inset-0 z-50 bg-sky-950/55 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={xu_ly_xac_nhan_chuyen_ca}
            className="w-full max-w-md bg-white rounded-[24px] border border-sky-200 p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between border-b border-sky-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-sky-950">Điều phối chuyển ca ({lh_dieu_phoi.appointmentCode})</h3>
                <p className="text-xs text-slate-500">
                  Chỉ chuyển sang bác sĩ thuộc chuyên khoa: <strong>{lh_dieu_phoi.specialtyName}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => dat_lh_dieu_phoi(null)}
                className="p-1.5 rounded-full text-slate-400 hover:text-sky-700 hover:bg-sky-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Chọn bác sĩ tiếp nhận (cùng chuyên khoa)</label>
              <select
                value={dp_bac_si_id}
                onChange={(e) => {
                  const id_moi = e.target.value;
                  dat_dp_bac_si_id(id_moi);
                  tai_ca_trong_dieu_phoi(id_moi, dp_ngay, lh_dieu_phoi.scheduleId);
                }}
                className="w-full px-3 py-2 rounded-xl border border-sky-200 text-sm bg-white"
              >
                {bs_cung_chuyen_khoa.map((bs) => (
                  <option key={bs.doctorId} value={bs.doctorId}>
                    {bs.fullName} — {bs.clinicRoom}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Ngày khám mới</label>
              <input
                type="date"
                min={hom_nay}
                value={dp_ngay}
                onChange={(e) => {
                  const ngay_moi = e.target.value;
                  dat_dp_ngay(ngay_moi);
                  tai_ca_trong_dieu_phoi(dp_bac_si_id, ngay_moi, lh_dieu_phoi.scheduleId);
                }}
                className="w-full px-3 py-2 rounded-xl border border-sky-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Khung giờ trống</label>
              {dang_tai_slot ? (
                <p className="text-xs text-slate-500">Đang tải ca trống...</p>
              ) : dp_slots.length === 0 ? (
                <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
                  Không có ca trống phù hợp trong ngày này.
                </p>
              ) : (
                <select
                  value={dp_slot_chon}
                  onChange={(e) => dat_dp_slot_chon(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-sky-200 text-sm bg-white"
                >
                  {dp_slots.map((s) => (
                    <option key={s.scheduleId} value={s.scheduleId}>
                      {dinh_dang_gio(s.startTime)} – {dinh_dang_gio(s.endTime)}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => dat_lh_dieu_phoi(null)}
                className="px-4 py-2 rounded-full border border-sky-200 text-slate-700 text-xs font-semibold hover:bg-sky-50 cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="submit"
                disabled={dang_chuyen_ca || !dp_slot_chon}
                className="px-5 py-2 rounded-full bg-amber-500 text-white text-xs font-semibold hover:bg-amber-600 disabled:opacity-50 cursor-pointer"
              >
                {dang_chuyen_ca ? 'Đang chuyển ca...' : 'Xác nhận chuyển ca'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
