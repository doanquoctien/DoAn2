import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarCheck,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Phone,
  Search,
  Stethoscope,
  User,
  X,
} from 'lucide-react';
import { ca_lam_viec_api } from '../../services/ca_lam_viec_api';
import { bac_si_api } from '../../services/bac_si_api';
import { lich_hen_api } from '../../services/lich_hen_api';
import { mau_lich_api } from '../../services/mau_lich_api';
import { ket_noi_realtime } from '../../services/realtime_client';
import { use_xac_thuc } from '../../hooks/use_xac_thuc';
import { use_thong_bao } from '../../hooks/use_thong_bao';
import { dinh_dang_gio, dinh_dang_ngay, lay_ngay_hom_nay_iso } from '../../utils/dinh_dang_ngay';
import KhungTaiTrang from '../../components/chung/KhungTaiTrang';
import TrangThaiBadge from '../../components/chung/TrangThaiBadge';

const NHAN_THU = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

function chuyen_chuoi_iso(d) {
  const nam = d.getFullYear();
  const thang = String(d.getMonth() + 1).padStart(2, '0');
  const ngay = String(d.getDate()).padStart(2, '0');
  return `${nam}-${thang}-${ngay}`;
}

function lay_ngay_dau_tuan(chuoi_ngay) {
  const phan = String(chuoi_ngay).split('-').map(Number);
  const d = new Date(phan[0], phan[1] - 1, phan[2]);
  const thu = d.getDay(); // 0 (CN) -> 6 (T7)
  const lech_thu_hai = thu === 0 ? -6 : 1 - thu;
  d.setDate(d.getDate() + lech_thu_hai);
  return d;
}

function tao_danh_sach_7_ngay_tuan(ngay_bat_ky_iso) {
  const thu_hai = lay_ngay_dau_tuan(ngay_bat_ky_iso);
  const ds = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(thu_hai);
    d.setDate(thu_hai.getDate() + i);
    ds.push({
      iso: chuyen_chuoi_iso(d),
      nhan_thu: NHAN_THU[i],
      ngay: d.getDate(),
      thang: d.getMonth() + 1,
      nam: d.getFullYear(),
    });
  }
  return ds;
}

function lay_nhan_thu_tu_iso(chuoi_ngay) {
  const phan = String(chuoi_ngay).slice(0, 10).split('-').map(Number);
  if (phan.length !== 3) return '';
  const d = new Date(phan[0], phan[1] - 1, phan[2]);
  const thu = d.getDay();
  return thu === 0 ? 'CN' : NHAN_THU[thu - 1];
}

function doi_gio_sang_phut(chuoi_gio) {
  if (!chuoi_gio) return 0;
  const [g, p] = String(chuoi_gio).split(':').map(Number);
  return (g || 0) * 60 + (p || 0);
}

function kiem_tra_slot_da_qua(slot) {
  if (!slot) return true;
  const ngay_slot = String(slot.workDate).slice(0, 10);
  const hien_tai = new Date();
  const hom_nay = chuyen_chuoi_iso(hien_tai);

  if (ngay_slot < hom_nay) return true;
  if (ngay_slot > hom_nay) return false;

  const phut_hien_tai = hien_tai.getHours() * 60 + hien_tai.getMinutes();
  const phut_bat_dau_slot = doi_gio_sang_phut(slot.startTime);
  return phut_bat_dau_slot <= phut_hien_tai;
}

function lay_mau_o_theo_trang_thai(trang_thai) {
  switch (trang_thai) {
    case 'Pending':
      return 'bg-amber-50 border-amber-300 border-l-4 border-l-amber-500 text-amber-950 hover:bg-amber-100/80';
    case 'Confirmed':
      return 'bg-sky-50 border-sky-300 border-l-4 border-l-sky-600 text-sky-950 hover:bg-sky-100/80';
    case 'CheckedIn':
    case 'Completed':
      return 'bg-emerald-50 border-emerald-300 border-l-4 border-l-emerald-600 text-emerald-950 hover:bg-emerald-100/80';
    case 'NoShow':
      return 'bg-slate-100 border-slate-300 border-l-4 border-l-slate-500 text-slate-800 hover:bg-slate-200/80';
    default:
      return 'bg-sky-50 border-sky-300 border-l-4 border-l-sky-600 text-sky-950 hover:bg-sky-100/80';
  }
}

function render_ly_do_co_lien_ket_benh_an(ly_do) {
  if (!ly_do) return 'Chưa cung cấp';
  const cac_phan = String(ly_do).split(/(APT-\d{8}-\d+)/g);
  return cac_phan.map((phan, chi_so) => {
    if (/^APT-\d{8}-\d+$/.test(phan)) {
      return (
        <Link
          key={`${phan}_${chi_so}`}
          to={`/bac-si/benh-an?ma=${encodeURIComponent(phan)}`}
          className="inline-flex items-center gap-0.5 font-mono font-bold text-sky-700 underline hover:text-sky-900"
          title={`Mở hồ sơ bệnh án ${phan}`}
        >
          {phan}
          <ExternalLink className="w-3 h-3 inline shrink-0" />
        </Link>
      );
    }
    return <span key={chi_so}>{phan}</span>;
  });
}

export default function QuanLyCaLamViecPage() {
  const { nguoi_dung } = use_xac_thuc();
  const { hien_thong_bao } = use_thong_bao();
  const dieu_huong = useNavigate();
  const vi_tri = useLocation();
  const hom_nay_iso = lay_ngay_hom_nay_iso();
  const du_lieu_chon_tai_kham = vi_tri.state?.chon_lich_tai_kham || null;

  const [ngay_lam, dat_ngay_lam] = useState(
    () => du_lieu_chon_tai_kham?.ngay_tai_kham || hom_nay_iso
  );
  const [tat_ca_khung_gio, dat_tat_ca_khung_gio] = useState([]);
  const [ds_lich_hen, dat_ds_lich_hen] = useState([]);
  const [thong_tin_bs, dat_thong_tin_bs] = useState(null);
  const [slot_dang_xem, dat_slot_dang_xem] = useState(null);
  const [slot_cho_xac_nhan_tai_kham, dat_slot_cho_xac_nhan_tai_kham] = useState(null);
  const [ds_mau_lich, dat_ds_mau_lich] = useState([]);
  const [tu_khoa_tim, dat_tu_khoa_tim] = useState('');
  const [mo_goi_y_tim, dat_mo_goi_y_tim] = useState(false);
  const [dang_tai, dat_dang_tai] = useState(true);
  const hop_tim_ref = useRef(null);

  // Đăng ký xin nghỉ chờ Quản trị viên duyệt
  const [mo_modal_dinh_ky, dat_mo_modal_dinh_ky] = useState(false);
  const [dk_thu_trong_tuan, dat_dk_thu_trong_tuan] = useState(2);
  const [dk_gio_bat_dau, dat_dk_gio_bat_dau] = useState('08:00');
  const [dk_gio_ket_thuc, dat_dk_gio_ket_thuc] = useState('11:30');
  const [dk_ghi_chu, dat_dk_ghi_chu] = useState('');
  const [dang_tao_dinh_ky, dat_dang_tao_dinh_ky] = useState(false);

  const dang_o_che_do_chon_o_trong = Boolean(du_lieu_chon_tai_kham);
  const cac_ngay_trong_tuan = useMemo(() => tao_danh_sach_7_ngay_tuan(ngay_lam), [ngay_lam]);

  async function tai_du_lieu_lich(an_loading = false) {
    if (!nguoi_dung?.doctorId) return;
    if (!an_loading) dat_dang_tai(true);
    try {
      const [res_khung_gio, res_bs, res_lich_hen, res_mau] = await Promise.all([
        ca_lam_viec_api.lay_theo_bac_si(nguoi_dung.doctorId),
        bac_si_api.lay_chi_tiet(nguoi_dung.doctorId),
        lich_hen_api.lay_lich_bac_si(''),
        mau_lich_api.lay_cua_bac_si().catch(() => ({ data: [] })),
      ]);
      dat_tat_ca_khung_gio(res_khung_gio.data || []);
      dat_thong_tin_bs(res_bs.data || null);
      dat_ds_lich_hen(res_lich_hen.data || []);
      dat_ds_mau_lich(res_mau.data || []);
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    } finally {
      if (!an_loading) dat_dang_tai(false);
    }
  }

  useEffect(() => {
    tai_du_lieu_lich();
  }, [nguoi_dung?.doctorId]);

  useEffect(() => {
    if (!nguoi_dung?.doctorId) return undefined;
    return ket_noi_realtime({
      ma_bac_si: nguoi_dung.doctorId,
      on_khung_gio: (su_kien) => {
        if (Number(su_kien?.doctorId) === Number(nguoi_dung.doctorId)) {
          tai_du_lieu_lich(true);
        }
      },
      on_lich_hen_moi: () => tai_du_lieu_lich(true),
      on_lich_hen_cap_nhat: () => tai_du_lieu_lich(true),
    });
  }, [nguoi_dung?.doctorId]);

  function dinh_dang_gio_hms(gia_tri) {
    if (!gia_tri) return '08:00:00';
    return gia_tri.length === 5 ? `${gia_tri}:00` : gia_tri;
  }

  async function xu_ly_dang_ky_mau_lich(su_kien) {
    su_kien.preventDefault();
    if (dk_gio_ket_thuc <= dk_gio_bat_dau) {
      hien_thong_bao('Giờ kết thúc phải lớn hơn giờ bắt đầu.', 'warning');
      return;
    }
    if (!dk_ghi_chu.trim()) {
      hien_thong_bao('Vui lòng nhập lý do xin nghỉ để Quản trị viên xem xét.', 'warning');
      return;
    }
    dat_dang_tao_dinh_ky(true);
    try {
      const res = await mau_lich_api.dang_ky_mau({
        requestType: 'XinNghi',
        dayOfWeekNumber: Number(dk_thu_trong_tuan),
        startTime: dinh_dang_gio_hms(dk_gio_bat_dau),
        endTime: dinh_dang_gio_hms(dk_gio_ket_thuc),
        notes: dk_ghi_chu.trim(),
      });
      hien_thong_bao(res?.message || 'Đã gửi đơn xin nghỉ chờ Quản trị viên duyệt!');
      dat_mo_modal_dinh_ky(false);
      dat_dk_ghi_chu('');
      await tai_du_lieu_lich(true);
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    } finally {
      dat_dang_tao_dinh_ky(false);
    }
  }

  useEffect(() => {
    function xu_ly_nhan_ngoai(su_kien) {
      if (hop_tim_ref.current && !hop_tim_ref.current.contains(su_kien.target)) {
        dat_mo_goi_y_tim(false);
      }
    }
    document.addEventListener('mousedown', xu_ly_nhan_ngoai);
    return () => document.removeEventListener('mousedown', xu_ly_nhan_ngoai);
  }, []);

  useEffect(() => {
    async function bo_sung_khung_gio_tuan_moi() {
      if (!nguoi_dung?.doctorId || dang_tai) return;
      const cac_ngay_da_co = new Set(
        tat_ca_khung_gio.map((kg) => String(kg.workDate).slice(0, 10))
      );
      const cac_ngay_can_tai = cac_ngay_trong_tuan.filter(
        (n) => n.iso >= hom_nay_iso && !cac_ngay_da_co.has(n.iso)
      );
      if (cac_ngay_can_tai.length === 0) return;
      try {
        await Promise.all(
          cac_ngay_can_tai.map((n) => ca_lam_viec_api.lay_theo_bac_si(nguoi_dung.doctorId, n.iso))
        );
        const res_moi = await ca_lam_viec_api.lay_theo_bac_si(nguoi_dung.doctorId);
        dat_tat_ca_khung_gio(res_moi.data || []);
      } catch {
        // Bỏ qua lỗi ngầm
      }
    }
    bo_sung_khung_gio_tuan_moi();
  }, [cac_ngay_trong_tuan, nguoi_dung?.doctorId, dang_tai]);

  function chuyen_tuan(so_ngay_lech) {
    const phan = String(ngay_lam).split('-').map(Number);
    const d = new Date(phan[0], phan[1] - 1, phan[2]);
    d.setDate(d.getDate() + so_ngay_lech);
    dat_ngay_lam(chuyen_chuoi_iso(d));
  }

  function tim_lich_hen_cua_slot(slot) {
    return ds_lich_hen.find(
      (lh) =>
        lh.status !== 'Cancelled' &&
        String(lh.workDate).slice(0, 10) === String(slot.workDate).slice(0, 10) &&
        dinh_dang_gio(lh.startTime) === dinh_dang_gio(slot.startTime)
    );
  }

  function xu_ly_chon_slot_tai_kham(slot) {
    if (!du_lieu_chon_tai_kham) return;
    const ngay_str = String(slot.workDate).slice(0, 10);
    const gio_str = `${dinh_dang_gio(slot.startTime)} - ${dinh_dang_gio(slot.endTime)}`;
    hien_thong_bao(`Đã chọn lịch tái khám: ${dinh_dang_ngay(ngay_str)} (${gio_str})`);
    dat_slot_cho_xac_nhan_tai_kham(null);
    dieu_huong('/bac-si', {
      state: {
        hoan_tat_chon_tai_kham: {
          ...du_lieu_chon_tai_kham,
          ngay_tai_kham: ngay_str,
          gio_tai_kham: gio_str,
          ma_khung_tai_kham: slot.scheduleId,
        },
      },
    });
  }

  function xu_ly_quay_lai_ghi_benh_an() {
    if (!du_lieu_chon_tai_kham) return;
    dieu_huong('/bac-si', {
      state: {
        hoan_tat_chon_tai_kham: du_lieu_chon_tai_kham,
      },
    });
  }

  function xu_ly_nhay_toi_lich_hen(lh) {
    const ngay_iso = String(lh.workDate).slice(0, 10);
    dat_ngay_lam(ngay_iso);
    dat_mo_goi_y_tim(false);
    dat_tu_khoa_tim('');
    const slot_khop = tat_ca_khung_gio.find(
      (kg) =>
        String(kg.workDate).slice(0, 10) === ngay_iso &&
        dinh_dang_gio(kg.startTime) === dinh_dang_gio(lh.startTime)
    );
    dat_slot_dang_xem({
      slot: slot_khop || {
        scheduleId: lh.scheduleId,
        workDate: lh.workDate,
        startTime: lh.startTime,
        endTime: lh.endTime,
        isAvailable: false,
      },
      lich_hen: lh,
      nhan_thu: lay_nhan_thu_tu_iso(ngay_iso),
    });
  }

  const ket_qua_tim_nhanh = useMemo(() => {
    const khoa = tu_khoa_tim.trim().toLowerCase();
    if (!khoa) return [];
    return ds_lich_hen
      .filter(
        (lh) =>
          lh.status !== 'Cancelled' &&
          (lh.patientName?.toLowerCase().includes(khoa) ||
            lh.appointmentCode?.toLowerCase().includes(khoa) ||
            lh.patientPhone?.toLowerCase().includes(khoa) ||
            lh.symptom?.toLowerCase().includes(khoa))
      )
      .sort((a, b) => {
        const ka = `${String(a.workDate)}_${String(a.startTime)}`;
        const kb = `${String(b.workDate)}_${String(b.startTime)}`;
        return kb.localeCompare(ka);
      })
      .slice(0, 8);
  }, [tu_khoa_tim, ds_lich_hen]);

  // Bản đồ tra cứu nhanh slot theo "yyyy-MM-dd|HH:mm" và thống kê số lượt đặt theo ngày/tuần
  const {
    ban_do_slot,
    gio_ca_sang,
    gio_ca_chieu,
    dem_luot_theo_ngay,
    tong_luot_trong_tuan,
  } = useMemo(() => {
    const tap_ngay_tuan = new Set(cac_ngay_trong_tuan.map((n) => n.iso));
    const map_slot = new Map();
    const tap_gio = new Set();
    const dem_ngay = {};
    let tong_tuan = 0;

    for (const ngay_item of cac_ngay_trong_tuan) {
      dem_ngay[ngay_item.iso] = 0;
    }

    for (const kg of tat_ca_khung_gio) {
      const ngay_iso = String(kg.workDate).slice(0, 10);
      if (!tap_ngay_tuan.has(ngay_iso)) continue;
      const gio_hhmm = dinh_dang_gio(kg.startTime);
      tap_gio.add(gio_hhmm);
      map_slot.set(`${ngay_iso}|${gio_hhmm}`, kg);
      if (!kg.isAvailable) {
        dem_ngay[ngay_iso] = (dem_ngay[ngay_iso] || 0) + 1;
        tong_tuan += 1;
      }
    }

    const ds_gio_sap_xep = Array.from(tap_gio).sort(
      (a, b) => doi_gio_sang_phut(a) - doi_gio_sang_phut(b)
    );
    const sang = ds_gio_sap_xep.filter((g) => doi_gio_sang_phut(g) < 12 * 60);
    const chieu = ds_gio_sap_xep.filter((g) => doi_gio_sang_phut(g) >= 12 * 60);

    return {
      ban_do_slot: map_slot,
      gio_ca_sang: sang,
      gio_ca_chieu: chieu,
      dem_luot_theo_ngay: dem_ngay,
      tong_luot_trong_tuan: tong_tuan,
    };
  }, [tat_ca_khung_gio, cac_ngay_trong_tuan]);

  const phong_kham = thong_tin_bs?.clinicRoom || 'Đang cập nhật';
  const ten_chuyen_khoa = thong_tin_bs?.specialtyName || '';

  function render_hang_khung_gio(gio_hhmm) {
    return (
      <tr key={gio_hhmm} className="border-b border-slate-200 last:border-b-0">
        <td className="w-14 py-1.5 px-1 text-center text-[11px] font-bold text-slate-600 bg-slate-50/70 border-r border-slate-200 align-middle whitespace-nowrap">
          {gio_hhmm}
        </td>

        {cac_ngay_trong_tuan.map((ngay_item) => {
          const slot = ban_do_slot.get(`${ngay_item.iso}|${gio_hhmm}`);

          // Trạng thái 3: Ngày đó không có khung giờ này (không làm việc)
          if (!slot) {
            return (
              <td
                key={ngay_item.iso}
                className="p-0.5 border-r last:border-r-0 border-slate-200 bg-slate-100/80 h-14 align-middle"
              />
            );
          }

          const da_qua = kiem_tra_slot_da_qua(slot);
          const da_dat = !slot.isAvailable;
          const lh_dat = da_dat ? tim_lich_hen_cua_slot(slot) : null;

          // Trạng thái 1: Đã có bệnh nhân
          if (da_dat) {
            const bi_khoa_chon = dang_o_che_do_chon_o_trong;
            const mau_o = lay_mau_o_theo_trang_thai(lh_dat?.status);
            const muc_dich_kham = lh_dat?.symptom?.trim() || 'Khám bệnh';

            return (
              <td
                key={ngay_item.iso}
                className="p-0.5 border-r last:border-r-0 border-slate-200 bg-white h-14 align-stretch"
              >
                <button
                  type="button"
                  disabled={bi_khoa_chon}
                  onClick={() =>
                    dat_slot_dang_xem({
                      slot,
                      lich_hen: lh_dat,
                      nhan_thu: ngay_item.nhan_thu,
                    })
                  }
                  title={
                    bi_khoa_chon
                      ? 'Khung giờ đã có bệnh nhân đặt'
                      : `${lh_dat?.patientName || 'Đã đặt'} – ${muc_dich_kham}`
                  }
                  className={`w-full h-full min-h-[48px] px-1.5 py-1 border text-left transition-colors flex flex-col justify-center ${mau_o} ${
                    da_qua ? 'opacity-55' : ''
                  } ${bi_khoa_chon ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
                >
                  <span className="text-xs font-bold leading-tight truncate block">
                    {lh_dat?.patientName || 'Đã đặt lịch'}
                  </span>
                  <span className="text-[11px] opacity-80 leading-tight truncate block mt-0.5">
                    {muc_dich_kham}
                  </span>
                </button>
              </td>
            );
          }

          // Trạng thái 2: Còn trống
          if (dang_o_che_do_chon_o_trong) {
            if (da_qua) {
              return (
                <td
                  key={ngay_item.iso}
                  className="p-0.5 border-r last:border-r-0 border-slate-200 bg-white h-14 align-stretch"
                >
                  <button
                    type="button"
                    disabled
                    title="Khung giờ đã qua"
                    className="w-full h-full min-h-[48px] px-1.5 py-1 border border-slate-200 bg-slate-50 text-slate-400 text-[11px] cursor-not-allowed opacity-60 flex items-center justify-center"
                  >
                    Đã qua
                  </button>
                </td>
              );
            }

            return (
              <td
                key={ngay_item.iso}
                className="p-0.5 border-r last:border-r-0 border-slate-200 bg-white h-14 align-stretch"
              >
                <button
                  type="button"
                  onClick={() => {
                    if (du_lieu_chon_tai_kham) {
                      dat_slot_cho_xac_nhan_tai_kham({
                        slot,
                        nhan_thu: ngay_item.nhan_thu,
                      });
                    }
                  }}
                  className="w-full h-full min-h-[48px] px-1.5 py-1 border border-dashed text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center border-sky-400 bg-white text-sky-700 hover:bg-sky-50 hover:border-sky-600"
                >
                  + Trống
                </button>
              </td>
            );
          }

          // Chế độ xem bình thường - ô trống: nền trắng, không tương tác
          return (
            <td
              key={ngay_item.iso}
              className="p-0.5 border-r last:border-r-0 border-slate-200 bg-white h-14 align-stretch"
            >
              <button
                type="button"
                disabled
                tabIndex={-1}
                aria-label={`Trống ${ngay_item.nhan_thu} ${gio_hhmm}`}
                className={`w-full h-full min-h-[48px] bg-white cursor-default ${
                  da_qua ? 'opacity-45 bg-slate-50/50' : ''
                }`}
              />
            </td>
          );
        })}
      </tr>
    );
  }

  function render_nhom_slot_di_dong(tieu_de_ca, ds_gio, nhan_thu_chon) {
    const ds_co_slot = ds_gio
      .map((gio_hhmm) => ({ gio_hhmm, slot: ban_do_slot.get(`${ngay_lam}|${gio_hhmm}`) }))
      .filter((muc) => Boolean(muc.slot));

    if (ds_co_slot.length === 0) return null;

    return (
      <div className="space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-sky-900 bg-sky-50 px-3 py-1.5 rounded-xl border border-sky-100">
          {tieu_de_ca}
        </p>
        <div className="space-y-2">
          {ds_co_slot.map(({ gio_hhmm, slot }) => {
            const da_qua = kiem_tra_slot_da_qua(slot);
            const da_dat = !slot.isAvailable;
            const lh_dat = da_dat ? tim_lich_hen_cua_slot(slot) : null;
            const khoang_gio = `${gio_hhmm} – ${dinh_dang_gio(slot.endTime)}`;

            if (da_dat) {
              const bi_khoa_chon = dang_o_che_do_chon_o_trong;
              const mau_o = lay_mau_o_theo_trang_thai(lh_dat?.status);
              const muc_dich_kham = lh_dat?.symptom?.trim() || 'Khám bệnh';
              return (
                <button
                  key={slot.scheduleId}
                  type="button"
                  disabled={bi_khoa_chon}
                  onClick={() =>
                    dat_slot_dang_xem({
                      slot,
                      lich_hen: lh_dat,
                      nhan_thu: nhan_thu_chon,
                    })
                  }
                  className={`w-full p-3 rounded-2xl border text-left flex items-center justify-between gap-3 transition-colors ${mau_o} ${
                    da_qua ? 'opacity-60' : ''
                  } ${bi_khoa_chon ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold">{khoang_gio}</span>
                      {lh_dat?.status && <TrangThaiBadge trang_thai={lh_dat.status} />}
                    </div>
                    <p className="text-sm font-bold truncate mt-1">
                      {lh_dat?.patientName || 'Đã đặt lịch'}
                    </p>
                    <p className="text-xs opacity-80 truncate">{muc_dich_kham}</p>
                  </div>
                </button>
              );
            }

            if (dang_o_che_do_chon_o_trong) {
              return (
                <div
                  key={slot.scheduleId}
                  className="p-3 rounded-2xl border border-sky-200 bg-white flex items-center justify-between gap-3"
                >
                  <span className="text-xs font-bold text-sky-950">{khoang_gio}</span>
                  {da_qua ? (
                    <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-400 text-xs font-medium">
                      Đã qua
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        dat_slot_cho_xac_nhan_tai_kham({
                          slot,
                          nhan_thu: nhan_thu_chon,
                        })
                      }
                      className="px-3.5 py-1.5 rounded-full bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 cursor-pointer"
                    >
                      + Chọn tái khám
                    </button>
                  )}
                </div>
              );
            }

            return (
              <div
                key={slot.scheduleId}
                className={`p-3 rounded-2xl border border-sky-100 bg-white flex items-center justify-between gap-3 ${
                  da_qua ? 'opacity-50' : ''
                }`}
              >
                <span className="text-xs font-semibold text-slate-700">{khoang_gio}</span>
                <span className="px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 text-[11px] font-medium">
                  Còn trống
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Banner chế độ chọn lịch tái khám (khi chuyển từ Ghi bệnh án) */}
      {du_lieu_chon_tai_kham && (
        <div className="bg-sky-50 border border-sky-300 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <CalendarCheck className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-sky-900">
                Chọn ngày và thời gian tái khám cho bệnh nhân:{' '}
                <span className="underline">
                  {du_lieu_chon_tai_kham.lich_hen_kham?.patientName}
                </span>
              </p>
              <p className="text-xs text-sky-700 mt-0.5">
                Hãy chọn ngày/tuần mong muốn, sau đó <strong>bấm vào một ô trống để chọn</strong> khung giờ tái khám.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={xu_ly_quay_lai_ghi_benh_an}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-sky-600 bg-white text-sky-700 text-xs font-bold hover:bg-sky-100 shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Quay lại Ghi bệnh án
          </button>
        </div>
      )}

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-sky-950">Ca làm việc & Đăng ký xin nghỉ</h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Lịch làm việc do Quản trị viên xếp và điều phối. Bác sĩ xem ca trực và gửi đơn xin nghỉ khi cần.
            {ten_chuyen_khoa && (
              <>
                {' · Chuyên khoa: '}
                <strong className="text-sky-950">{ten_chuyen_khoa}</strong>
                {' · Phòng: '}
                <strong className="text-sky-950">{phong_kham}</strong>
              </>
            )}
          </p>
        </div>

        {/* Tìm nhanh lịch khám + Chọn ngày & Điều hướng tuần */}
        <div className="flex flex-wrap items-center gap-2">
          <div ref={hop_tim_ref} className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-sky-500 absolute left-3 top-2.5" />
            <input
              type="text"
              value={tu_khoa_tim}
              onFocus={() => dat_mo_goi_y_tim(true)}
              onChange={(e) => {
                dat_tu_khoa_tim(e.target.value);
                dat_mo_goi_y_tim(true);
              }}
              placeholder="Tìm nhanh bệnh nhân, mã hẹn..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-sky-200 text-xs bg-white text-sky-950 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />

            {mo_goi_y_tim && tu_khoa_tim.trim() && (
              <div className="absolute left-0 right-0 mt-1 bg-white rounded-2xl border border-sky-200 shadow-lg z-30 max-h-72 overflow-y-auto divide-y divide-sky-100">
                {ket_qua_tim_nhanh.length === 0 ? (
                  <div className="p-3 text-xs text-slate-500 text-center">
                    Không tìm thấy lịch hẹn phù hợp.
                  </div>
                ) : (
                  ket_qua_tim_nhanh.map((lh) => (
                    <button
                      key={lh.appointmentId}
                      type="button"
                      onClick={() => xu_ly_nhay_toi_lich_hen(lh)}
                      className="w-full p-2.5 text-left hover:bg-sky-50 transition-colors cursor-pointer space-y-0.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-sky-950 truncate">
                          {lh.patientName}
                        </span>
                        <TrangThaiBadge trang_thai={lh.status} />
                      </div>
                      <p className="text-[11px] text-slate-600">
                        {dinh_dang_ngay(lh.workDate)} · {dinh_dang_gio(lh.startTime)} –{' '}
                        {dinh_dang_gio(lh.endTime)} ·{' '}
                        <span className="font-mono text-sky-700">{lh.appointmentCode}</span>
                      </p>
                      {lh.symptom && (
                        <p className="text-[11px] text-slate-500 truncate">{lh.symptom}</p>
                      )}
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <input
            type="date"
            value={ngay_lam}
            onChange={(e) => e.target.value && dat_ngay_lam(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-sky-200 text-xs font-medium bg-white text-sky-950"
          />
          <button
            type="button"
            onClick={() => chuyen_tuan(-7)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-sky-200 bg-white text-xs font-semibold text-sky-700 hover:bg-sky-50 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            Tuần trước
          </button>
          <button
            type="button"
            onClick={() => dat_ngay_lam(hom_nay_iso)}
            className="px-3.5 py-1.5 rounded-full border border-sky-200 bg-sky-50 text-xs font-bold text-sky-700 hover:bg-sky-100 cursor-pointer"
          >
            Hôm nay
          </button>
          <button
            type="button"
            onClick={() => chuyen_tuan(7)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-sky-200 bg-white text-xs font-semibold text-sky-700 hover:bg-sky-50 cursor-pointer"
          >
            Tuần sau
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => dat_mo_modal_dinh_ky(true)}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-emerald-500 text-white text-xs font-semibold hover:bg-emerald-600 shadow-xs cursor-pointer"
          >
            <CalendarRange className="w-3.5 h-3.5" />
            Đăng ký xin nghỉ
          </button>
        </div>
      </div>

      {/* Thanh chú thích màu (Legend) & Tổng số lượt hẹn tuần */}
      <div className="bg-white rounded-[20px] border border-sky-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs shadow-[0_6px_18px_rgba(2,132,199,0.06)]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5 text-slate-700">
            <span className="w-3.5 h-3.5 bg-sky-50 border border-sky-300 border-l-4 border-l-sky-600 inline-block" />
            Đã xác nhận
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-700">
            <span className="w-3.5 h-3.5 bg-amber-50 border border-amber-300 border-l-4 border-l-amber-500 inline-block" />
            Chờ xác nhận
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-700">
            <span className="w-3.5 h-3.5 bg-emerald-50 border border-emerald-300 border-l-4 border-l-emerald-600 inline-block" />
            Đã khám
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-700">
            <span className="w-3.5 h-3.5 bg-white border border-slate-300 inline-block" />
            Trống
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-500">
            <span className="w-3.5 h-3.5 bg-slate-100 border border-slate-200 inline-block" />
            Không làm việc
          </span>
        </div>

        <div className="font-semibold text-slate-700">
          Tổng lượt hẹn trong tuần:{' '}
          <span className="text-sky-700 font-bold">{tong_luot_trong_tuan} lượt</span>
        </div>
      </div>

      {/* BẢNG LỊCH TUẦN THEO TỪNG KHUNG 30 PHÚT */}
      {dang_tai ? (
        <KhungTaiTrang />
      ) : gio_ca_sang.length === 0 && gio_ca_chieu.length === 0 ? (
        <div className="bg-white rounded-[20px] border border-sky-200 p-10 text-center text-sm text-slate-500 shadow-[0_8px_22px_rgba(2,132,199,0.08)]">
          Chưa có khung giờ làm việc nào trong tuần này.
        </div>
      ) : (
        <>
          {/* Giao diện xem theo ngày gọn gàng cho thiết bị di động */}
          <div className="md:hidden space-y-3">
            <div className="grid grid-cols-7 gap-1 bg-white p-1.5 rounded-2xl border border-sky-200 shadow-[0_6px_18px_rgba(2,132,199,0.06)]">
              {cac_ngay_trong_tuan.map((ngay_item) => {
                const la_hom_nay = ngay_item.iso === hom_nay_iso;
                const dang_chon = ngay_item.iso === ngay_lam;
                const so_luot_ngay = dem_luot_theo_ngay[ngay_item.iso] || 0;
                return (
                  <button
                    key={ngay_item.iso}
                    type="button"
                    onClick={() => dat_ngay_lam(ngay_item.iso)}
                    className={`py-2 px-0.5 rounded-xl flex flex-col items-center justify-center transition-colors cursor-pointer ${
                      dang_chon
                        ? 'bg-emerald-500 text-white shadow-xs'
                        : la_hom_nay
                          ? 'bg-amber-50 text-sky-900 border border-amber-200'
                          : 'text-slate-600 hover:bg-sky-50'
                    }`}
                  >
                    <span className="text-[10px] font-semibold">{ngay_item.nhan_thu}</span>
                    <span className="text-xs font-extrabold mt-0.5">{ngay_item.ngay}</span>
                    <span
                      className={`mt-1 text-[9px] font-bold px-1 rounded-full ${
                        dang_chon
                          ? 'bg-white/25 text-white'
                          : so_luot_ngay > 0
                            ? 'bg-sky-100 text-sky-800'
                            : 'text-slate-400'
                      }`}
                    >
                      {so_luot_ngay}
                    </span>
                  </button>
                );
              })}
            </div>

            {(() => {
              const nhan_thu_chon = lay_nhan_thu_tu_iso(ngay_lam);
              const co_ca_sang = gio_ca_sang.some((g) => ban_do_slot.has(`${ngay_lam}|${g}`));
              const co_ca_chieu = gio_ca_chieu.some((g) => ban_do_slot.has(`${ngay_lam}|${g}`));
              if (!co_ca_sang && !co_ca_chieu) {
                return (
                  <div className="bg-white rounded-[20px] border border-sky-200 p-8 text-center text-sm text-slate-500 shadow-[0_8px_22px_rgba(2,132,199,0.08)]">
                    Không có ca làm việc vào ngày {dinh_dang_ngay(ngay_lam)}.
                  </div>
                );
              }
              return (
                <div className="bg-white rounded-[20px] border border-sky-200 p-3.5 space-y-4 shadow-[0_8px_22px_rgba(2,132,199,0.08)]">
                  {render_nhom_slot_di_dong('Ca sáng', gio_ca_sang, nhan_thu_chon)}
                  {co_ca_sang && co_ca_chieu && (
                    <div className="py-2 px-3 rounded-xl bg-amber-50 border border-amber-200 text-center text-xs font-bold text-amber-800">
                      Nghỉ trưa 11:30 – 13:00
                    </div>
                  )}
                  {render_nhom_slot_di_dong('Ca chiều', gio_ca_chieu, nhan_thu_chon)}
                </div>
              );
            })()}
          </div>

          {/* Bảng lịch tuần đầy đủ cho máy tính bảng / desktop */}
          <div className="hidden md:block bg-white rounded-[20px] border border-sky-200 shadow-[0_8px_22px_rgba(2,132,199,0.08)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1060px] table-fixed border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70">
                <th className="w-14 py-2 px-1 text-center border-r border-slate-200 text-[11px] font-bold text-slate-700">
                  Giờ
                </th>
                {cac_ngay_trong_tuan.map((ngay_item) => {
                  const la_hom_nay = ngay_item.iso === hom_nay_iso;
                  const dang_chon = ngay_item.iso === ngay_lam;
                  const so_luot_ngay = dem_luot_theo_ngay[ngay_item.iso] || 0;

                  return (
                    <th
                      key={ngay_item.iso}
                      className={`p-0 border-r last:border-r-0 border-slate-200 ${
                        la_hom_nay
                          ? 'bg-[#fef3c7]'
                          : dang_chon
                            ? 'bg-sky-50'
                            : 'bg-white'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => dat_ngay_lam(ngay_item.iso)}
                        className="w-full py-2.5 px-2 text-center flex flex-col items-center justify-center hover:bg-black/[0.02] transition-colors cursor-pointer"
                      >
                        <span
                          className={`text-xs font-semibold ${
                            la_hom_nay
                              ? 'text-blue-700'
                              : dang_chon
                                ? 'text-sky-700'
                                : 'text-slate-600'
                          }`}
                        >
                          {ngay_item.nhan_thu}
                        </span>
                        <span
                          className={`text-sm font-extrabold mt-0.5 ${
                            la_hom_nay
                              ? 'text-blue-800'
                              : dang_chon
                                ? 'text-sky-800'
                                : 'text-slate-900'
                          }`}
                        >
                          {ngay_item.ngay} Th{ngay_item.thang}
                        </span>
                        <span
                          className={`mt-1 px-1.5 py-0.5 text-[10px] font-semibold border ${
                            so_luot_ngay > 0
                              ? 'bg-sky-100 text-sky-800 border-sky-200'
                              : 'bg-slate-100 text-slate-500 border-slate-200'
                          }`}
                        >
                          {so_luot_ngay} lượt đặt
                        </span>
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody>
              {/* NHÓM CA SÁNG */}
              {gio_ca_sang.length > 0 && (
                <>
                  <tr className="bg-slate-100/80 border-b border-slate-200">
                    <td
                      colSpan={8}
                      className="py-1.5 px-3 text-xs font-bold uppercase tracking-wider text-slate-700"
                    >
                      Ca sáng
                    </td>
                  </tr>
                  {gio_ca_sang.map((gio_hhmm) => render_hang_khung_gio(gio_hhmm))}
                </>
              )}

              {/* DÒNG NGHỈ TRƯA */}
              {gio_ca_sang.length > 0 && gio_ca_chieu.length > 0 && (
                <tr className="bg-amber-50/80 border-y border-amber-200">
                  <td
                    colSpan={8}
                    className="py-2 px-3 text-center text-xs font-bold text-amber-800"
                  >
                    Nghỉ trưa 11:30 – 13:00
                  </td>
                </tr>
              )}

              {/* NHÓM CA CHIỀU */}
              {gio_ca_chieu.length > 0 && (
                <>
                  <tr className="bg-slate-100/80 border-b border-slate-200">
                    <td
                      colSpan={8}
                      className="py-1.5 px-3 text-xs font-bold uppercase tracking-wider text-slate-700"
                    >
                      Ca chiều
                    </td>
                  </tr>
                  {gio_ca_chieu.map((gio_hhmm) => render_hang_khung_gio(gio_hhmm))}
                </>
              )}
            </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Danh sách Đơn xin nghỉ đã gửi Quản trị viên duyệt */}
      <div className="bg-white rounded-[20px] border border-sky-200 p-5 shadow-[0_8px_22px_rgba(2,132,199,0.08)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-100 pb-2">
          <h2 className="text-sm font-bold text-sky-950">
            Đơn xin nghỉ đã gửi (Chờ Quản trị viên duyệt & gỡ ca trống)
          </h2>
          <span className="text-xs text-slate-500">
            Tổng: {ds_mau_lich.filter((m) => m.requestType === 'XinNghi').length} đơn
          </span>
        </div>
        {ds_mau_lich.filter((m) => m.requestType === 'XinNghi').length === 0 ? (
          <p className="text-xs text-slate-500">
            Bạn chưa gửi đơn xin nghỉ nào. Bấm nút "Đăng ký xin nghỉ" khi có lịch bận hoặc công tác cần Quản trị viên điều phối.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2">Thứ</th>
                  <th className="px-3 py-2">Khung giờ xin nghỉ</th>
                  <th className="px-3 py-2">Lý do xin nghỉ</th>
                  <th className="px-3 py-2">Trạng thái duyệt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ds_mau_lich
                  .filter((m) => m.requestType === 'XinNghi')
                  .map((m) => (
                    <tr key={m.templateId}>
                      <td className="px-3 py-2 font-semibold text-slate-800">
                        {m.dayOfWeekNumber === 8 ? 'Chủ nhật' : `Thứ ${m.dayOfWeekNumber}`}
                      </td>
                      <td className="px-3 py-2">
                        {dinh_dang_gio(m.startTime)} – {dinh_dang_gio(m.endTime)}
                      </td>
                      <td className="px-3 py-2 text-slate-600">{m.notes || '—'}</td>
                      <td className="px-3 py-2">
                        <span
                          className={`px-2 py-0.5 text-[11px] font-semibold border ${
                            m.isActive
                              ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
                              : 'bg-amber-100 text-amber-800 border-amber-200'
                          }`}
                        >
                          {m.isActive ? 'Admin đã duyệt nghỉ' : 'Chờ Admin duyệt'}
                        </span>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL CHI TIẾT LỊCH HẸN (CHẾ ĐỘ XEM BÌNH THƯỜNG) */}
      {slot_dang_xem && (
        <div
          onClick={() => dat_slot_dang_xem(null)}
          className="fixed inset-0 z-50 bg-sky-950/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-[24px] border border-sky-200 shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-bold text-slate-900">Chi tiết lịch hẹn khám</h3>
                  {slot_dang_xem.lich_hen?.status && (
                    <TrangThaiBadge trang_thai={slot_dang_xem.lich_hen.status} />
                  )}
                </div>
                {slot_dang_xem.lich_hen?.appointmentCode && (
                  <p className="text-xs font-mono font-bold text-sky-700">
                    Mã lịch hẹn:{' '}
                    {slot_dang_xem.lich_hen.hasMedicalRecord ? (
                      <Link
                        to={`/bac-si/benh-an?ma=${encodeURIComponent(slot_dang_xem.lich_hen.appointmentCode)}`}
                        className="inline-flex items-center gap-0.5 underline hover:text-sky-900"
                        title="Mở hồ sơ bệnh án của lịch hẹn này"
                      >
                        {slot_dang_xem.lich_hen.appointmentCode}
                        <ExternalLink className="w-3 h-3 inline shrink-0" />
                      </Link>
                    ) : (
                      slot_dang_xem.lich_hen.appointmentCode
                    )}
                  </p>
                )}
              </div>
              <button
                type="button"
                aria-label="Đóng"
                onClick={() => dat_slot_dang_xem(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-2.5">
                <User className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-slate-500">Bệnh nhân</p>
                  <p className="font-bold text-slate-900">
                    {slot_dang_xem.lich_hen?.patientName || 'Chưa cung cấp'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-slate-500">Thời gian khám</p>
                  <p className="font-semibold text-slate-900">
                    {dinh_dang_gio(slot_dang_xem.slot.startTime)} –{' '}
                    {dinh_dang_gio(slot_dang_xem.slot.endTime)} · {slot_dang_xem.nhan_thu}, ngày{' '}
                    {dinh_dang_ngay(slot_dang_xem.slot.workDate)}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-slate-500">Số điện thoại</p>
                  <p className="font-medium text-slate-900">
                    {slot_dang_xem.lich_hen?.patientPhone || 'Chưa cung cấp'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Stethoscope className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-slate-500">Mục đích / Lý do khám</p>
                  <p className="text-slate-900">
                    {render_ly_do_co_lien_ket_benh_an(slot_dang_xem.lich_hen?.symptom)}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => dat_slot_dang_xem(null)}
                className="px-4 py-2 border border-slate-300 bg-slate-100 text-slate-800 text-xs font-semibold hover:bg-slate-200 cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL XÁC NHẬN CHỌN KHUNG GIỜ TÁI KHÁM (KHI ĐI TỪ GHI BỆNH ÁN) */}
      {slot_cho_xac_nhan_tai_kham && du_lieu_chon_tai_kham && (
        <div
          onClick={() => dat_slot_cho_xac_nhan_tai_kham(null)}
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-300 shadow-2xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-lg font-bold text-slate-900">Xác nhận lịch tái khám</h3>
              <button
                type="button"
                aria-label="Đóng"
                onClick={() => dat_slot_cho_xac_nhan_tai_kham(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="bg-slate-50 border border-slate-200 p-3 space-y-1.5">
                <p>
                  <span className="text-slate-500">Bệnh nhân:</span>{' '}
                  <strong className="text-slate-900">
                    {du_lieu_chon_tai_kham.lich_hen_kham?.patientName}
                  </strong>
                </p>
                <p>
                  <span className="text-slate-500">Khung giờ chọn:</span>{' '}
                  <strong className="text-sky-700">
                    {dinh_dang_gio(slot_cho_xac_nhan_tai_kham.slot.startTime)} –{' '}
                    {dinh_dang_gio(slot_cho_xac_nhan_tai_kham.slot.endTime)}
                  </strong>
                </p>
                <p>
                  <span className="text-slate-500">Ngày khám:</span>{' '}
                  <strong className="text-slate-900">
                    {slot_cho_xac_nhan_tai_kham.nhan_thu}, ngày{' '}
                    {dinh_dang_ngay(slot_cho_xac_nhan_tai_kham.slot.workDate)}
                  </strong>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => dat_slot_cho_xac_nhan_tai_kham(null)}
                className="px-3.5 py-2 border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
              >
                Chọn khung khác
              </button>
              <button
                type="button"
                onClick={() => xu_ly_chon_slot_tai_kham(slot_cho_xac_nhan_tai_kham.slot)}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 cursor-pointer"
              >
                <CalendarCheck className="w-3.5 h-3.5" />
                Xác nhận tái khám
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL ĐĂNG KÝ XIN NGHỈ (CHỜ QUẢN TRỊ VIÊN DUYỆT) */}
      {mo_modal_dinh_ky && (
        <div
          onClick={() => !dang_tao_dinh_ky && dat_mo_modal_dinh_ky(false)}
          className="fixed inset-0 z-50 bg-sky-950/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={xu_ly_dang_ky_mau_lich}
            className="bg-white rounded-[24px] border border-sky-200 shadow-2xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-sky-100 pb-3">
              <h3 className="text-base font-bold text-sky-950 flex items-center gap-2">
                <CalendarRange className="w-5 h-5 text-sky-600" />
                Đăng ký xin nghỉ
              </h3>
              <button
                type="button"
                onClick={() => dat_mo_modal_dinh_ky(false)}
                className="p-1 rounded-full text-slate-400 hover:text-sky-700 hover:bg-sky-50 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Thứ trong tuần cần nghỉ *</label>
              <select
                value={dk_thu_trong_tuan}
                onChange={(e) => dat_dk_thu_trong_tuan(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-sky-200 text-xs bg-white"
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
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Chọn nhanh buổi nghỉ</label>
              <div className="grid grid-cols-3 gap-2 text-xs">
                {[
                  { nhan: 'Ca sáng', bd: '08:00', kt: '11:30' },
                  { nhan: 'Ca chiều', bd: '13:00', kt: '17:00' },
                  { nhan: 'Cả ngày', bd: '08:00', kt: '17:00' },
                ].map((buoi) => (
                  <button
                    key={buoi.nhan}
                    type="button"
                    onClick={() => {
                      dat_dk_gio_bat_dau(buoi.bd);
                      dat_dk_gio_ket_thuc(buoi.kt);
                    }}
                    className={`py-1.5 px-2 rounded-full border font-medium cursor-pointer transition-colors ${
                      dk_gio_bat_dau === buoi.bd && dk_gio_ket_thuc === buoi.kt
                        ? 'bg-sky-600 border-sky-600 text-white'
                        : 'border-sky-200 text-slate-700 hover:bg-sky-50'
                    }`}
                  >
                    {buoi.nhan}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Từ giờ *</label>
                <input
                  type="time"
                  required
                  value={dk_gio_bat_dau}
                  onChange={(e) => dat_dk_gio_bat_dau(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-sky-200 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Đến giờ *</label>
                <input
                  type="time"
                  required
                  value={dk_gio_ket_thuc}
                  onChange={(e) => dat_dk_gio_ket_thuc(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-sky-200 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Lý do xin nghỉ *</label>
              <textarea
                rows={2}
                required
                value={dk_ghi_chu}
                onChange={(e) => dat_dk_ghi_chu(e.target.value)}
                placeholder="Ví dụ: Tham dự hội thảo chuyên khoa, nghỉ phép cá nhân..."
                className="w-full px-3 py-2 rounded-xl border border-sky-200 text-xs"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Đơn xin nghỉ sẽ gửi Quản trị viên phê duyệt và điều phối lịch làm việc.
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-sky-100">
              <button
                type="button"
                onClick={() => dat_mo_modal_dinh_ky(false)}
                className="px-4 py-2 rounded-full border border-sky-200 text-slate-700 text-xs font-semibold hover:bg-sky-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={dang_tao_dinh_ky}
                className="px-5 py-2 rounded-full bg-emerald-500 text-white text-xs font-semibold hover:bg-emerald-600 disabled:opacity-50 cursor-pointer"
              >
                {dang_tao_dinh_ky ? 'Đang gửi...' : 'Gửi đơn xin nghỉ'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
