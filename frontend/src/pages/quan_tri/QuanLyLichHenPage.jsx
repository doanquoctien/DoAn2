import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  History,
  Radio,
  Search,
  Users,
  X,
} from 'lucide-react';
import { lich_hen_api } from '../../services/lich_hen_api';
import { bac_si_api } from '../../services/bac_si_api';
import { ca_lam_viec_api } from '../../services/ca_lam_viec_api';
import { ket_noi_realtime } from '../../services/realtime_client';
import { use_thong_bao } from '../../hooks/use_thong_bao';
import { TRANG_THAI_HOA_DON } from '../../constants/hang_so';
import { dinh_dang_gio, dinh_dang_ngay, lay_ngay_hom_nay_iso } from '../../utils/dinh_dang_ngay';
import { dinh_dang_tien_vnd } from '../../utils/dinh_dang_tien';
import TrangThaiBadge from '../../components/chung/TrangThaiBadge';
import KhungTaiTrang from '../../components/chung/KhungTaiTrang';
import ModalNhatKyLichHen from '../../components/chung/ModalNhatKyLichHen';

function chuyen_gio_sang_phut(chuoi_gio) {
  if (!chuoi_gio) return 0;
  const [g, p] = String(chuoi_gio).split(':').map(Number);
  return (g || 0) * 60 + (p || 0);
}

export default function QuanLyLichHenPage() {
  const hom_nay_iso = lay_ngay_hom_nay_iso();
  const [danh_sach, dat_danh_sach] = useState([]);
  const [ds_bac_si, dat_ds_bac_si] = useState([]);
  const [tu_khoa, dat_tu_khoa] = useState('');
  const [ngay_loc, dat_ngay_loc] = useState('');
  const [trang_thai, dat_trang_thai] = useState('');
  const [bac_si_loc, dat_bac_si_loc] = useState('');
  const [ket_noi_truc_tiep, dat_ket_noi_truc_tiep] = useState(false);
  const [dang_tai, dat_dang_tai] = useState(true);

  // Modal điều phối chuyển ca (UC-18)
  const [lh_dieu_phoi, dat_lh_dieu_phoi] = useState(null);
  const [dp_bac_si_id, dat_dp_bac_si_id] = useState('');
  const [dp_ngay, dat_dp_ngay] = useState('');
  const [dp_slots, dat_dp_slots] = useState([]);
  const [dp_slot_chon, dat_dp_slot_chon] = useState(null);
  const [dang_tai_slot, dat_dang_tai_slot] = useState(false);
  const [dang_dieu_phoi, dat_dang_dieu_phoi] = useState(false);

  // Modal nhật ký vòng đời
  const [lh_nhat_ky, dat_lh_nhat_ky] = useState(null);

  const { hien_thong_bao } = use_thong_bao();

  const tai_lich_hen = useCallback(
    async (an_loading = false) => {
      if (!an_loading) dat_dang_tai(true);
      try {
        const res = await lich_hen_api.lay_tat_ca({
          date: ngay_loc || undefined,
          status: trang_thai || undefined,
        });
        dat_danh_sach(res.data || []);
      } catch (loi) {
        hien_thong_bao(loi.message, 'error');
      } finally {
        if (!an_loading) dat_dang_tai(false);
      }
    },
    [ngay_loc, trang_thai, hien_thong_bao]
  );

  useEffect(() => {
    bac_si_api
      .lay_danh_sach({ page: 1, pageSize: 100 })
      .then((res) => dat_ds_bac_si(res.data?.items || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    tai_lich_hen();
  }, [tai_lich_hen]);

  useEffect(() => {
    return ket_noi_realtime({
      on_trang_thai: dat_ket_noi_truc_tiep,
      on_lich_hen_moi: () => tai_lich_hen(true),
      on_lich_hen_cap_nhat: () => tai_lich_hen(true),
    });
  }, [tai_lich_hen]);

  const danh_sach_loc = useMemo(() => {
    return danh_sach.filter((lh) => {
      if (bac_si_loc && String(lh.doctorId) !== bac_si_loc) return false;
      if (!tu_khoa.trim()) return true;
      const kw = tu_khoa.trim().toLowerCase();
      return (
        lh.appointmentCode?.toLowerCase().includes(kw) ||
        lh.patientName?.toLowerCase().includes(kw) ||
        lh.familyMemberName?.toLowerCase().includes(kw) ||
        lh.doctorName?.toLowerCase().includes(kw) ||
        lh.specialtyName?.toLowerCase().includes(kw)
      );
    });
  }, [danh_sach, bac_si_loc, tu_khoa]);

  async function tai_khung_gio_dieu_phoi(ma_bs, ngay, lich_hen_goc) {
    if (!ma_bs || !ngay) {
      dat_dp_slots([]);
      return;
    }
    dat_dang_tai_slot(true);
    try {
      const res = await ca_lam_viec_api.lay_theo_bac_si(ma_bs, ngay, true);
      const hien_tai = new Date();
      const phut_hien_tai = hien_tai.getHours() * 60 + hien_tai.getMinutes();
      const ngay_cu = String(lich_hen_goc.workDate).slice(0, 10);
      const phut_cu = chuyen_gio_sang_phut(lich_hen_goc.startTime);
      const cung_bac_si = Number(ma_bs) === Number(lich_hen_goc.doctorId);

      const ds = (res.data || []).filter((s) => {
        if (!s.isAvailable) return false;
        const ngay_slot = String(s.workDate).slice(0, 10);
        const phut_slot = chuyen_gio_sang_phut(s.startTime);

        if (ngay_slot < hom_nay_iso) return false;
        if (ngay_slot === hom_nay_iso && phut_slot <= phut_hien_tai) return false;

        if (ngay_slot < ngay_cu) return false;
        if (ngay_slot === ngay_cu) {
          if (cung_bac_si && phut_slot <= phut_cu) return false;
          if (!cung_bac_si && phut_slot < phut_cu) return false;
        }
        return true;
      });

      dat_dp_slots(ds);
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
      dat_dp_slots([]);
    } finally {
      dat_dang_tai_slot(false);
    }
  }

  function mo_modal_dieu_phoi(lh) {
    const ngay_cu = String(lh.workDate).slice(0, 10);
    const ngay_mac_dinh = ngay_cu >= hom_nay_iso ? ngay_cu : hom_nay_iso;
    dat_lh_dieu_phoi(lh);
    dat_dp_bac_si_id(String(lh.doctorId));
    dat_dp_ngay(ngay_mac_dinh);
    dat_dp_slot_chon(null);
    tai_khung_gio_dieu_phoi(lh.doctorId, ngay_mac_dinh, lh);
  }

  async function xu_ly_xac_nhan_dieu_phoi() {
    if (!lh_dieu_phoi || !dp_slot_chon) return;
    dat_dang_dieu_phoi(true);
    try {
      const res = await lich_hen_api.chuyen_ca(lh_dieu_phoi.appointmentId, dp_slot_chon.scheduleId);
      hien_thong_bao(res?.message || 'Điều phối chuyển ca thành công!');
      dat_lh_dieu_phoi(null);
      dat_dp_slot_chon(null);
      await tai_lich_hen(true);
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    } finally {
      dat_dang_dieu_phoi(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-sky-950">Quản lý & Điều phối lịch hẹn</h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Hỗ trợ điều phối chuyển ca liên bác sĩ (miễn giới hạn 12 giờ) và tra cứu nhật ký vòng đời lịch hẹn
          </p>
        </div>
        {ket_noi_truc_tiep && (
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            Cập nhật thời gian thực
          </span>
        )}
      </div>

      <div className="bg-white p-4 rounded-[20px] border border-sky-200 shadow-[0_8px_22px_rgba(2,132,199,0.08)] grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-sky-500 absolute left-3 top-2.5" />
          <input
            type="text"
            value={tu_khoa}
            onChange={(e) => dat_tu_khoa(e.target.value)}
            placeholder="Tìm mã hẹn, bệnh nhân, bác sĩ..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-sky-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>
        <input
          type="date"
          value={ngay_loc}
          onChange={(e) => dat_ngay_loc(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-sky-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
        />
        <select
          value={bac_si_loc}
          onChange={(e) => dat_bac_si_loc(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-sky-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
        >
          <option value="">Tất cả bác sĩ</option>
          {ds_bac_si.map((bs) => (
            <option key={bs.doctorId} value={bs.doctorId}>
              {bs.fullName} ({bs.specialtyName})
            </option>
          ))}
        </select>
        <select
          value={trang_thai}
          onChange={(e) => dat_trang_thai(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-sky-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="Pending">Chờ xác nhận</option>
          <option value="Confirmed">Đã xác nhận</option>
          <option value="CheckedIn">Đã check-in</option>
          <option value="Completed">Đã khám</option>
          <option value="Cancelled">Đã hủy</option>
          <option value="NoShow">Vắng mặt (NoShow)</option>
          <option value="Expired">Quá hạn (Expired)</option>
        </select>
      </div>

      {dang_tai ? (
        <KhungTaiTrang />
      ) : (
        <div className="bg-white rounded-[20px] border border-sky-200 overflow-hidden shadow-[0_8px_22px_rgba(2,132,199,0.08)]">
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm text-left">
            <thead className="bg-sky-50/80 text-sky-900 border-b border-sky-200 whitespace-nowrap">
              <tr>
                <th className="px-3 py-3">Mã hẹn</th>
                <th className="px-3 py-3">Bệnh nhân</th>
                <th className="px-3 py-3">Bác sĩ</th>
                <th className="px-3 py-3">Thời gian</th>
                <th className="px-3 py-3">Phí</th>
                <th className="px-3 py-3">Trạng thái</th>
                <th className="px-3 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {danh_sach_loc.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    Không có lịch hẹn nào phù hợp với bộ lọc.
                  </td>
                </tr>
              ) : (
                danh_sach_loc.map((lh) => {
                  const co_the_dieu_phoi =
                    lh.status === 'Pending' || lh.status === 'Confirmed';

                  return (
                    <tr key={lh.appointmentId} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2.5 font-mono font-semibold text-sky-700 whitespace-nowrap">
                        <div>{lh.appointmentCode}</div>
                        {lh.queueNumber && lh.status === 'CheckedIn' && (
                          <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800 text-[10px] font-bold">
                            STT #{String(lh.queueNumber).padStart(2, '0')}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        <p className="font-medium text-slate-900 whitespace-nowrap">{lh.patientName}</p>
                        {lh.familyMemberName && (
                          <p className="text-[11px] text-purple-700 inline-flex items-center gap-1 mt-0.5 whitespace-nowrap">
                            <Users className="w-3 h-3" />
                            Khám hộ: {lh.familyMemberName} ({lh.familyMemberRelationship})
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        <p className="font-medium text-slate-800 whitespace-nowrap">{lh.doctorName}</p>
                        <p className="text-[11px] text-slate-500 whitespace-nowrap">{lh.specialtyName}</p>
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {dinh_dang_ngay(lh.workDate)} ({dinh_dang_gio(lh.startTime)})
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {dinh_dang_tien_vnd(lh.fee)}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <div className="space-y-1">
                          <TrangThaiBadge trang_thai={lh.status} />
                          {lh.invoiceStatus && TRANG_THAI_HOA_DON[lh.invoiceStatus] && (
                            <div>
                              <span
                                className={`inline-block px-2 py-0.5 text-[10px] font-semibold border bo-goc-huy-hieu ${
                                  TRANG_THAI_HOA_DON[lh.invoiceStatus].mau
                                }`}
                              >
                                HĐ: {TRANG_THAI_HOA_DON[lh.invoiceStatus].nhan}
                              </span>
                            </div>
                          )}
                          {lh.hasRescheduleProposal && (
                            <div>
                              <span className="inline-block px-2 py-0.5 text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-300 bo-goc-huy-hieu">
                                Có đề xuất BS
                              </span>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {co_the_dieu_phoi && (
                            <button
                              type="button"
                              onClick={() => mo_modal_dieu_phoi(lh)}
                              title="Điều phối / Chuyển ca liên bác sĩ"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold hover:bg-amber-100 cursor-pointer"
                            >
                              <ArrowRightLeft className="w-3.5 h-3.5" />
                              Điều phối
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => dat_lh_nhat_ky(lh)}
                            title="Xem nhật ký lịch hẹn"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-600 text-xs font-medium hover:bg-slate-100 cursor-pointer"
                          >
                            <History className="w-3.5 h-3.5" />
                            Nhật ký
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
          </div>
        </div>
      )}

      {/* Modal Điều phối / Chuyển ca liên bác sĩ (UC-18) */}
      {lh_dieu_phoi && (
        <div className="fixed inset-0 z-50 bg-sky-950/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-[24px] border border-sky-200 max-w-lg w-full p-6 relative space-y-4 max-h-[90vh] overflow-y-auto shadow-2xl">
            <button
              type="button"
              onClick={() => dat_lh_dieu_phoi(null)}
              className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-sky-700 hover:bg-sky-50 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <h3 className="text-lg font-bold text-sky-950 flex items-center gap-2">
                <ArrowRightLeft className="w-5 h-5 text-amber-600" />
                Điều phối chuyển ca lịch hẹn
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Chỉ điều phối sang bác sĩ cùng chuyên khoa <strong>{lh_dieu_phoi.specialtyName}</strong> (UC-15a)
              </p>
            </div>

            {lh_dieu_phoi.hasRescheduleProposal && (
              <div className="bg-amber-100/70 border border-amber-300 rounded-xl p-2.5 text-xs text-amber-900">
                <strong>Đề xuất từ Bác sĩ (UC-07b):</strong> {lh_dieu_phoi.proposalReason || 'Cần đổi bác sĩ cùng khoa'}
              </div>
            )}

            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs space-y-1">
              <p>
                <strong>Mã hẹn:</strong>{' '}
                <span className="font-mono text-sky-800">{lh_dieu_phoi.appointmentCode}</span> ·{' '}
                <strong>Bệnh nhân:</strong> {lh_dieu_phoi.patientName}
              </p>
              <p>
                <strong>Lịch hiện tại:</strong> {lh_dieu_phoi.doctorName} —{' '}
                {dinh_dang_ngay(lh_dieu_phoi.workDate)} ({dinh_dang_gio(lh_dieu_phoi.startTime)}–
                {dinh_dang_gio(lh_dieu_phoi.endTime)})
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Chọn bác sĩ tiếp nhận *
                </label>
                <select
                  value={dp_bac_si_id}
                  onChange={(e) => {
                    const id_moi = e.target.value;
                    dat_dp_bac_si_id(id_moi);
                    dat_dp_slot_chon(null);
                    tai_khung_gio_dieu_phoi(id_moi, dp_ngay, lh_dieu_phoi);
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                >
                  {ds_bac_si
                    .filter((bs) => bs.specialtyName === lh_dieu_phoi.specialtyName)
                    .map((bs) => (
                      <option key={bs.doctorId} value={bs.doctorId}>
                        {bs.fullName} — {bs.specialtyName}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Chọn ngày khám mới *
                </label>
                <input
                  type="date"
                  min={
                    String(lh_dieu_phoi.workDate).slice(0, 10) >= hom_nay_iso
                      ? String(lh_dieu_phoi.workDate).slice(0, 10)
                      : hom_nay_iso
                  }
                  value={dp_ngay}
                  onChange={(e) => {
                    const ngay_moi = e.target.value;
                    dat_dp_ngay(ngay_moi);
                    dat_dp_slot_chon(null);
                    tai_khung_gio_dieu_phoi(dp_bac_si_id, ngay_moi, lh_dieu_phoi);
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Chọn khung giờ trống ({dp_slots.length} khung khả dụng) *
              </label>
              {dang_tai_slot ? (
                <p className="text-xs text-slate-500 text-center py-5">Đang tải ca trống...</p>
              ) : dp_slots.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-4 bg-slate-50 rounded-xl border border-slate-200">
                  Không còn khung giờ trống phù hợp trong ngày {dinh_dang_ngay(dp_ngay)}.
                </p>
              ) : (
                <div className="grid grid-cols-3 gap-2 max-h-48 overflow-y-auto p-1">
                  {dp_slots.map((s) => {
                    const chon = dp_slot_chon?.scheduleId === s.scheduleId;
                    return (
                      <button
                        key={s.scheduleId}
                        type="button"
                        onClick={() => dat_dp_slot_chon(s)}
                        className={`px-2.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                          chon
                            ? 'bg-amber-500 text-white border-amber-600'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-amber-400'
                        }`}
                      >
                        {dinh_dang_gio(s.startTime)}–{dinh_dang_gio(s.endTime)}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-sky-100">
              <button
                type="button"
                onClick={() => dat_lh_dieu_phoi(null)}
                className="px-4 py-2 rounded-full border border-sky-200 text-slate-700 text-xs font-semibold hover:bg-sky-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={dang_dieu_phoi || !dp_slot_chon}
                onClick={xu_ly_xac_nhan_dieu_phoi}
                className="px-5 py-2 rounded-full bg-amber-500 text-white text-xs font-semibold hover:bg-amber-600 disabled:opacity-50 cursor-pointer"
              >
                {dang_dieu_phoi ? 'Đang chuyển ca...' : 'Xác nhận điều phối'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Nhật ký vòng đời */}
      <ModalNhatKyLichHen
        lich_hen={lh_nhat_ky}
        khi_dong={() => dat_lh_nhat_ky(null)}
      />
    </div>
  );
}
