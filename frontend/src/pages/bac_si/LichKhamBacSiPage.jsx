import { useEffect, useState, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Calendar,
  CalendarClock,
  ArrowUpDown,
  ClipboardEdit,
  History,
  ListOrdered,
  Radio,
  Users,
  X,
} from 'lucide-react';
import { lich_hen_api } from '../../services/lich_hen_api';
import { benh_an_api } from '../../services/benh_an_api';
import { ket_noi_realtime } from '../../services/realtime_client';
import { use_thong_bao } from '../../hooks/use_thong_bao';
import { dinh_dang_gio, dinh_dang_ngay, lay_ngay_hom_nay_iso } from '../../utils/dinh_dang_ngay';
import { trich_xuat_lich_su_bac_si } from '../../utils/du_lieu_y_khoa_mau';
import GoiYTuKhoaTextarea from '../../components/bac_si/GoiYTuKhoaTextarea';
import TrangThaiBadge from '../../components/chung/TrangThaiBadge';
import KhungTaiTrang from '../../components/chung/KhungTaiTrang';
import ModalNhatKyLichHen from '../../components/chung/ModalNhatKyLichHen';

export default function LichKhamBacSiPage() {
  const ngay_hom_nay = lay_ngay_hom_nay_iso();
  const vi_tri = useLocation();
  const dieu_huong = useNavigate();
  const ma_lich_hen_chon = vi_tri.state?.ma_lich_hen || null;

  const [danh_sach, dat_danh_sach] = useState([]);
  const [dang_tai, dat_dang_tai] = useState(true);
  const [ngay_loc, dat_ngay_loc] = useState(ngay_hom_nay);
  const [loc_tat_ca, dat_loc_tat_ca] = useState(false);
  const [kieu_sap_xep, dat_kieu_sap_xep] = useState('gan_nhat'); // 'gan_nhat' | 'tang_dan'
  const [hang_doi_hom_nay, dat_hang_doi_hom_nay] = useState(null);
  const [ket_noi_truc_tiep, dat_ket_noi_truc_tiep] = useState(false);
  const [lich_hen_nhat_ky, dat_lich_hen_nhat_ky] = useState(null);

  // State đề xuất dời/hủy lịch (UC-07b - gửi Admin điều phối)
  const [lich_hen_de_xuat, dat_lich_hen_de_xuat] = useState(null);
  const [ly_do_de_xuat, dat_ly_do_de_xuat] = useState('');
  const [dang_gui_de_xuat, dat_dang_gui_de_xuat] = useState(false);

  // State khám và ghi bệnh án
  const [lich_hen_kham, dat_lich_hen_kham] = useState(null);
  const [chan_doan, dat_chan_doan] = useState('');
  const [don_thuoc, dat_don_thuoc] = useState('');
  const [ghi_chu, dat_ghi_chu] = useState('');
  const [ngay_tai_kham, dat_ngay_tai_kham] = useState('');
  const [gio_tai_kham, dat_gio_tai_kham] = useState('');
  const [ma_khung_tai_kham, dat_ma_khung_tai_kham] = useState(null);
  const [dang_luu, dat_dang_luu] = useState(false);
  const [moc_thoi_gian, dat_moc_thoi_gian] = useState(() => Date.now());
  const [lich_su_bac_si, dat_lich_su_bac_si] = useState({
    chan_doan: [],
    don_thuoc: [],
    dong_thuoc: []
  });

  const { hien_thong_bao } = use_thong_bao();

  async function tai_lich_su_bac_si() {
    try {
      const res = await benh_an_api.lay_cua_bac_si();
      const du_lieu_tong_hop = trich_xuat_lich_su_bac_si(res.data || []);
      dat_lich_su_bac_si(du_lieu_tong_hop);
    } catch {
      // Bỏ qua lỗi nếu chưa có bệnh án
    }
  }

  useEffect(() => {
    tai_lich_su_bac_si();
  }, []);

  useEffect(() => {
    const bo_dem = setInterval(() => dat_moc_thoi_gian(Date.now()), 1000);
    return () => clearInterval(bo_dem);
  }, []);

  useEffect(() => {
    const du_lieu_tra_ve = vi_tri.state?.hoan_tat_chon_tai_kham;
    if (du_lieu_tra_ve && du_lieu_tra_ve.lich_hen_kham) {
      dat_lich_hen_kham(du_lieu_tra_ve.lich_hen_kham);
      dat_chan_doan(du_lieu_tra_ve.chan_doan || '');
      dat_don_thuoc(du_lieu_tra_ve.don_thuoc || '');
      dat_ghi_chu(du_lieu_tra_ve.ghi_chu || '');
      dat_ngay_tai_kham(du_lieu_tra_ve.ngay_tai_kham || '');
      dat_gio_tai_kham(du_lieu_tra_ve.gio_tai_kham || '');
      dat_ma_khung_tai_kham(du_lieu_tra_ve.ma_khung_tai_kham || null);
    }
  }, [vi_tri.state]);

  async function tai_lich_kham(ngay = ngay_loc, tat_ca = loc_tat_ca, an_loading = false) {
    if (!an_loading) dat_dang_tai(true);
    try {
      const param_ngay = tat_ca ? '' : ngay;
      const [res, res_hd] = await Promise.all([
        lich_hen_api.lay_lich_bac_si(param_ngay),
        lich_hen_api.lay_hang_doi({ date: ngay_hom_nay }).catch(() => ({ data: null })),
      ]);
      dat_danh_sach(res.data || []);
      dat_hang_doi_hom_nay(res_hd.data || null);
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    } finally {
      if (!an_loading) dat_dang_tai(false);
    }
  }

  useEffect(() => {
    tai_lich_kham(ngay_loc, loc_tat_ca);
  }, [ngay_loc, loc_tat_ca]);

  useEffect(() => {
    return ket_noi_realtime({
      on_trang_thai: dat_ket_noi_truc_tiep,
      on_lich_hen_moi: (su_kien) => {
        if (su_kien?.message) hien_thong_bao(su_kien.message, 'info');
        tai_lich_kham(ngay_loc, loc_tat_ca, true);
      },
      on_lich_hen_cap_nhat: () => {
        tai_lich_kham(ngay_loc, loc_tat_ca, true);
      },
      on_hang_doi: () => {
        tai_lich_kham(ngay_loc, loc_tat_ca, true);
      },
    });
  }, [ngay_loc, loc_tat_ca]);

  function lay_moc_thoi_gian(ngay_lam, gio_bat_dau) {
    if (!ngay_lam) return 0;
    const chuoi_ngay = String(ngay_lam).split('T')[0];
    const chuoi_gio = String(gio_bat_dau || '00:00').slice(0, 5);
    const [nam, thang, ngay] = chuoi_ngay.split('-').map(Number);
    const [gio, phut] = chuoi_gio.split(':').map(Number);
    return new Date(nam, (thang || 1) - 1, ngay || 1, gio || 0, phut || 0, 0).getTime();
  }

  function tinh_so_gio_con_lai(ngay_lam, gio_bat_dau) {
    const tg = lay_moc_thoi_gian(ngay_lam, gio_bat_dau);
    if (!tg) return -999;
    return (tg - moc_thoi_gian) / (1000 * 60 * 60);
  }

  const danh_sach_sap_xep = useMemo(() => {
    return [...danh_sach].sort((a, b) => {
      const tg_a = lay_moc_thoi_gian(a.workDate, a.startTime);
      const tg_b = lay_moc_thoi_gian(b.workDate, b.startTime);
      if (kieu_sap_xep === 'gan_nhat') {
        // Sắp xếp theo thời gian gần nhất (mới nhất lên trước)
        if (tg_b !== tg_a) return tg_b - tg_a;
        return (b.appointmentId || 0) - (a.appointmentId || 0);
      } else {
        if (tg_a !== tg_b) return tg_a - tg_b;
        return (a.appointmentId || 0) - (b.appointmentId || 0);
      }
    });
  }, [danh_sach, kieu_sap_xep]);

  function mo_modal_de_xuat(lh) {
    const so_gio = tinh_so_gio_con_lai(lh.workDate, lh.startTime);
    if (so_gio < 12) {
      hien_thong_bao('Chỉ có thể gửi đề xuất dời/hủy trước giờ khám ít nhất 12 tiếng (BR04).', 'warning');
      return;
    }
    dat_lich_hen_de_xuat(lh);
    dat_ly_do_de_xuat('');
  }

  async function xu_ly_gui_de_xuat(su_kien) {
    su_kien.preventDefault();
    if (!lich_hen_de_xuat) return;
    dat_dang_gui_de_xuat(true);
    try {
      const res = await lich_hen_api.de_xuat_doi_huy(
        lich_hen_de_xuat.appointmentId,
        ly_do_de_xuat.trim()
      );
      hien_thong_bao(res.message || 'Đã gửi đề xuất dời/hủy tới Quản trị viên.');
      dat_lich_hen_de_xuat(null);
      dat_ly_do_de_xuat('');
      await tai_lich_kham(ngay_loc, loc_tat_ca, true);
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    } finally {
      dat_dang_gui_de_xuat(false);
    }
  }

  function xu_ly_chuyen_qua_ca_lam_viec_chon_tai_kham() {
    if (!lich_hen_kham) return;
    dieu_huong('/bac-si/ca-lam-viec', {
      state: {
        chon_lich_tai_kham: {
          lich_hen_kham,
          chan_doan,
          don_thuoc,
          ghi_chu,
          ngay_tai_kham,
          gio_tai_kham,
          ma_khung_tai_kham,
        },
      },
    });
  }

  async function xu_ly_luu_benh_an(su_kien) {
    su_kien.preventDefault();
    if (!lich_hen_kham) return;
    dat_dang_luu(true);
    try {
      const ghi_chu_day_du =
        gio_tai_kham && ngay_tai_kham
          ? `${ghi_chu.trim() ? `${ghi_chu.trim()} | ` : ''}Hẹn tái khám khung giờ: ${gio_tai_kham}`
          : ghi_chu.trim() || null;

      await benh_an_api.tao_benh_an({
        appointmentId: lich_hen_kham.appointmentId,
        diagnosis: chan_doan.trim(),
        prescription: don_thuoc.trim() || null,
        notes: ghi_chu_day_du,
        followUpDate: ngay_tai_kham || null,
        followUpScheduleId: ma_khung_tai_kham || null,
      });
      hien_thong_bao('Đã lưu bệnh án và hoàn thành ca khám!');
      dat_lich_hen_kham(null);
      dat_chan_doan('');
      dat_don_thuoc('');
      dat_ghi_chu('');
      dat_ngay_tai_kham('');
      dat_gio_tai_kham('');
      dat_ma_khung_tai_kham(null);
      tai_lich_kham();
      tai_lich_su_bac_si();
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    } finally {
      dat_dang_luu(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Tiêu đề & Thanh công cụ lọc, sắp xếp */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-5 rounded-[20px] border border-sky-200 shadow-[0_8px_22px_rgba(2,132,199,0.08)]">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-extrabold text-sky-950">Lịch khám bệnh nhân</h1>
            {ket_noi_truc_tiep && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-semibold">
                <Radio className="w-3 h-3 animate-pulse" />
                Thời gian thực
              </span>
            )}
          </div>
          <p className="text-xs text-slate-600 mt-1 flex items-center gap-1.5">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500"></span>
            Quy định dời lịch: Chỉ cho phép đề xuất dời/hủy trước thời gian khám ít nhất 12 giờ.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Nút lọc ngày */}
          <div className="flex items-center rounded-full border border-sky-200 p-1 bg-sky-50/70 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                dat_loc_tat_ca(false);
                dat_ngay_loc(ngay_hom_nay);
              }}
              className={`px-3.5 py-1.5 rounded-full transition-colors cursor-pointer ${
                !loc_tat_ca && ngay_loc === ngay_hom_nay
                  ? 'bg-emerald-500 text-white shadow-xs font-bold'
                  : 'text-slate-600 hover:text-sky-900'
              }`}
            >
              Hôm nay
            </button>
            <button
              type="button"
              onClick={() => dat_loc_tat_ca(true)}
              className={`px-3.5 py-1.5 rounded-full transition-colors cursor-pointer ${
                loc_tat_ca
                  ? 'bg-emerald-500 text-white shadow-xs font-bold'
                  : 'text-slate-600 hover:text-sky-900'
              }`}
            >
              Tất cả ngày
            </button>
          </div>

          {/* Chọn ngày tùy chỉnh */}
          {!loc_tat_ca && (
            <div className="flex items-center gap-1.5 bg-white border border-sky-200 rounded-xl px-3 py-1.5 text-xs">
              <Calendar className="w-3.5 h-3.5 text-sky-500" />
              <input
                type="date"
                value={ngay_loc}
                onChange={(e) => {
                  dat_loc_tat_ca(false);
                  dat_ngay_loc(e.target.value);
                }}
                className="text-xs font-semibold text-sky-950 outline-none cursor-pointer bg-transparent"
              />
            </div>
          )}

          {/* Nút sắp xếp theo thời gian gần nhất */}
          <button
            type="button"
            onClick={() => dat_kieu_sap_xep((prev) => (prev === 'gan_nhat' ? 'tang_dan' : 'gan_nhat'))}
            title={kieu_sap_xep === 'gan_nhat' ? 'Đang sắp xếp: Thời gian gần nhất (Mới nhất)' : 'Đang sắp xếp: Theo thứ tự giờ ca khám'}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100 text-xs font-semibold transition-colors cursor-pointer"
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            <span>Sắp xếp: {kieu_sap_xep === 'gan_nhat' ? 'Thời gian gần nhất' : 'Theo thứ tự giờ'}</span>
          </button>
        </div>
      </div>

      {/* BẢNG HÀNG ĐỢI KHÁM HÔM NAY (THEO SỐ THỨ TỰ CHECK-IN) */}
      {hang_doi_hom_nay && (hang_doi_hom_nay.waitingCount > 0 || hang_doi_hom_nay.completedCount > 0) && (
        <div className="bg-indigo-50/80 border border-indigo-200 rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-indigo-950 flex items-center gap-2">
              <ListOrdered className="w-4 h-4 text-indigo-600" />
              Hàng đợi khám hôm nay ({hang_doi_hom_nay.clinicRoom || 'Phòng khám'})
            </h2>
            <div className="flex items-center gap-3 text-xs font-semibold">
              <span className="text-indigo-700">Đang chờ: {hang_doi_hom_nay.waitingCount}</span>
              <span className="text-emerald-700">Đã khám xong: {hang_doi_hom_nay.completedCount}</span>
            </div>
          </div>

          {hang_doi_hom_nay.currentServing ? (
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-indigo-200 rounded-xl p-3">
              <div className="flex items-center gap-3">
                <span className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white font-extrabold text-sm">
                  STT #{String(hang_doi_hom_nay.currentServing.queueNumber).padStart(2, '0')}
                </span>
                <div className="text-sm">
                  <p className="font-bold text-slate-900">
                    Đang gọi khám: {hang_doi_hom_nay.currentServing.patientDisplayName}
                  </p>
                  <p className="text-xs text-slate-500">
                    {hang_doi_hom_nay.currentServing.appointmentCode} · Khung{' '}
                    {dinh_dang_gio(hang_doi_hom_nay.currentServing.startTime)}–
                    {dinh_dang_gio(hang_doi_hom_nay.currentServing.endTime)}
                  </p>
                </div>
              </div>
              {(() => {
                const lh_dang_goi = danh_sach.find(
                  (x) => x.appointmentId === hang_doi_hom_nay.currentServing.appointmentId
                );
                if (!lh_dang_goi) return null;
                return (
                  <button
                    type="button"
                    onClick={() => dat_lich_hen_kham(lh_dang_goi)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 cursor-pointer"
                  >
                    <ClipboardEdit className="w-3.5 h-3.5" />
                    Khám & Lưu bệnh án
                  </button>
                );
              })()}
            </div>
          ) : (
            <p className="text-xs text-indigo-800">Hiện chưa có bệnh nhân nào đang chờ trong hàng đợi.</p>
          )}

          {hang_doi_hom_nay.waitingList?.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-indigo-900">Tiếp theo:</span>
              {hang_doi_hom_nay.waitingList.map((item) => (
                <span
                  key={item.appointmentId}
                  className="px-2.5 py-1 rounded-lg bg-white border border-indigo-200 text-indigo-900 font-medium"
                >
                  <strong>#{String(item.queueNumber).padStart(2, '0')}</strong> {item.patientDisplayName}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {dang_tai ? (
        <KhungTaiTrang />
      ) : danh_sach_sap_xep.length === 0 ? (
        <div className="bg-white rounded-[20px] border border-sky-200 p-10 text-center text-slate-500 shadow-[0_8px_22px_rgba(2,132,199,0.08)]">
          {loc_tat_ca
            ? 'Chưa có lịch hẹn nào của bệnh nhân.'
            : `Không có lịch hẹn nào trong ngày ${dinh_dang_ngay(ngay_loc)}.`}
        </div>
      ) : (
        <div className="space-y-3">
          {danh_sach_sap_xep.map((lh) => {
            const duoc_chon_tu_ca = ma_lich_hen_chon === lh.appointmentId;
            const so_gio_con_lai = tinh_so_gio_con_lai(lh.workDate, lh.startTime);
            const co_the_doi_lich = so_gio_con_lai >= 12;

            return (
              <div
                key={lh.appointmentId}
                className={`rounded-[20px] border p-5 shadow-[0_8px_22px_rgba(2,132,199,0.08)] flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all ${
                  duoc_chon_tu_ca
                    ? 'bg-sky-50/70 border-sky-500 ring-2 ring-sky-500'
                    : 'bg-white border-sky-200 hover:border-sky-400'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-sky-700">{lh.appointmentCode}</span>
                    <TrangThaiBadge trang_thai={lh.status} />
                    {lh.queueNumber && lh.status === 'CheckedIn' && (
                      <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-xs font-extrabold">
                        STT #{String(lh.queueNumber).padStart(2, '0')}
                      </span>
                    )}
                    {lh.familyMemberName && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-50 border border-purple-200 text-purple-800 text-xs font-semibold">
                        <Users className="w-3 h-3" />
                        Khám cho: {lh.familyMemberName} ({lh.familyMemberRelationship})
                      </span>
                    )}
                  </div>
                  <p className="font-semibold text-slate-900">
                    Bệnh nhân: {lh.patientName} ({lh.patientPhone || lh.patientEmail})
                  </p>
                  <p className="text-sm text-slate-600 flex flex-wrap items-center gap-2">
                    <span>
                      {dinh_dang_ngay(lh.workDate)} | {dinh_dang_gio(lh.startTime)} - {dinh_dang_gio(lh.endTime)}
                    </span>
                    {lh.status === 'Confirmed' && (
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          co_the_doi_lich
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : so_gio_con_lai > 0
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {so_gio_con_lai > 0
                          ? `Cách giờ khám: ~${Math.floor(so_gio_con_lai)}h${Math.round((so_gio_con_lai % 1) * 60)}p`
                          : 'Đã đến giờ / quá giờ'}
                      </span>
                    )}
                  </p>
                  {lh.symptom &&
                    (lh.symptom.toLowerCase().includes('tái khám') ? (
                      <p className="text-sm text-amber-700 font-medium">
                        Ghi chú: Tái khám ({lh.symptom})
                      </p>
                    ) : (
                      <p className="text-sm text-slate-500">Triệu chứng: {lh.symptom}</p>
                    ))}
                {lh.hasRescheduleProposal && (
                  <p className="text-xs text-amber-700 font-semibold mt-1">
                    Đã gửi đề xuất dời/hủy chờ Admin điều phối: {lh.proposalReason || 'Chưa ghi rõ lý do'}
                  </p>
                )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Đề xuất dời/hủy (UC-07b) - trước >= 12 giờ (BR04), gửi Admin điều phối */}
                  {lh.status === 'Confirmed' && !lh.hasRescheduleProposal && (
                    <button
                      type="button"
                      disabled={!co_the_doi_lich}
                      onClick={() => co_the_doi_lich && mo_modal_de_xuat(lh)}
                      title={
                        co_the_doi_lich
                          ? `Còn khoảng ${Math.floor(so_gio_con_lai)} giờ trước giờ khám (Đủ điều kiện BR04 >= 12h)`
                          : so_gio_con_lai < 0
                            ? 'Ca khám đã diễn ra trong quá khứ'
                            : `Còn ${Math.floor(so_gio_con_lai)}h. Quy định BR04: Chỉ đề xuất trước giờ khám ít nhất 12 giờ.`
                      }
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold transition-all ${
                        co_the_doi_lich
                          ? 'bg-amber-500 hover:bg-amber-600 text-white shadow-sm cursor-pointer'
                          : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed opacity-60'
                      }`}
                    >
                      <CalendarClock className="w-4 h-4" />
                      <span>Đề xuất dời/hủy</span>
                    </button>
                  )}

                  {lh.status === 'Confirmed' && lh.hasRescheduleProposal && (
                    <span className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
                      Đã đề xuất dời/hủy
                    </span>
                  )}

                  {lh.status === 'CheckedIn' && !lh.hasMedicalRecord && (
                    <button
                      type="button"
                      onClick={() => dat_lich_hen_kham(lh)}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 shadow-sm cursor-pointer"
                    >
                      <ClipboardEdit className="w-4 h-4" />
                      Khám & Lưu bệnh án
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => dat_lich_hen_nhat_ky(lh)}
                    title="Xem nhật ký lịch hẹn"
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-medium hover:bg-slate-50 cursor-pointer"
                  >
                    <History className="w-3.5 h-3.5" />
                    Nhật ký
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Đề xuất dời/hủy (UC-07b) */}
      {lich_hen_de_xuat && (
        <div className="fixed inset-0 z-50 bg-sky-950/55 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={xu_ly_gui_de_xuat}
            className="bg-white rounded-[24px] border border-sky-200 max-w-md w-full p-6 relative space-y-4 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => dat_lich_hen_de_xuat(null)}
              className="absolute top-4 right-4 p-1 rounded-full text-slate-400 hover:text-sky-700 hover:bg-sky-50 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-amber-600">
              <CalendarClock className="w-5 h-5" />
              <h3 className="text-lg font-bold text-sky-950">Đề xuất dời/hủy lịch (UC-07b)</h3>
            </div>
            <p className="text-xs text-slate-600">
              Lịch hẹn <strong className="font-mono text-sky-700">{lich_hen_de_xuat.appointmentCode}</strong> của bệnh nhân{' '}
              <strong>{lich_hen_de_xuat.patientName}</strong> ({dinh_dang_ngay(lich_hen_de_xuat.workDate)}{' '}
              {dinh_dang_gio(lich_hen_de_xuat.startTime)}) sẽ được gửi tới <strong>Quản trị viên</strong> để điều phối sang bác sĩ khác cùng chuyên khoa.
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Lý do đề xuất dời/hủy *</label>
              <textarea
                rows={3}
                required
                value={ly_do_de_xuat}
                onChange={(e) => dat_ly_do_de_xuat(e.target.value)}
                placeholder="Ví dụ: Có lịch hội chẩn / công tác đột xuất (trước >= 12h)..."
                className="w-full px-3 py-2 rounded-xl border border-sky-200 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => dat_lich_hen_de_xuat(null)}
                className="px-4 py-2 rounded-full border border-sky-200 text-slate-700 text-xs font-semibold hover:bg-sky-50 cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="submit"
                disabled={dang_gui_de_xuat}
                className="px-5 py-2 rounded-full bg-amber-500 text-white text-xs font-semibold hover:bg-amber-600 disabled:opacity-50 cursor-pointer"
              >
                {dang_gui_de_xuat ? 'Đang gửi...' : 'Gửi đề xuất tới Admin'}
              </button>
            </div>
          </form>
        </div>
      )}

      {lich_hen_kham && (
        <div className="fixed inset-0 z-50 bg-sky-950/55 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={xu_ly_luu_benh_an}
            className="bg-white rounded-[24px] border border-sky-200 max-w-xl w-full p-6 relative space-y-4 max-h-[92vh] overflow-y-auto shadow-2xl"
          >
            <button
              type="button"
              onClick={() => dat_lich_hen_kham(null)}
              className="absolute top-4 right-4 p-1 rounded-full text-slate-400 hover:text-sky-700 hover:bg-sky-50"
            >
              <X className="w-5 h-5" />
            </button>
            <div>
              <h3 className="text-lg font-bold text-sky-950">
                Ghi bệnh án – {lich_hen_kham.patientName}
              </h3>
              {lich_hen_kham.symptom && (
                <p className="text-xs text-slate-500 mt-1">
                  Triệu chứng ban đầu: <span className="font-medium text-slate-700">{lich_hen_kham.symptom}</span>
                </p>
              )}
            </div>

            <GoiYTuKhoaTextarea
              loai="chan_doan"
              label="Chẩn đoán"
              required
              rows={2}
              value={chan_doan}
              onChange={dat_chan_doan}
              lichSuBacSi={lich_su_bac_si}
              placeholder="Nhập hoặc gõ từ khóa để chọn nhanh chẩn đoán..."
            />

            <GoiYTuKhoaTextarea
              loai="don_thuoc"
              label="Đơn thuốc"
              rows={3}
              value={don_thuoc}
              onChange={dat_don_thuoc}
              chanDoanHienTai={chan_doan}
              lichSuBacSi={lich_su_bac_si}
              placeholder="Nhập đơn thuốc (VD: gõ tên thuốc hoặc toa mẫu, nhấn Phím cách)..."
            />

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Ghi chú / Lời dặn</label>
              <input
                type="text"
                value={ghi_chu}
                onChange={(e) => dat_ghi_chu(e.target.value)}
                placeholder="VD: Kiêng nước lạnh, tái khám đúng hẹn..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-sm font-medium text-slate-700">Ngày tái khám</label>
                {ngay_tai_kham && (
                  <button
                    type="button"
                    onClick={() => {
                      dat_ngay_tai_kham('');
                      dat_gio_tai_kham('');
                      dat_ma_khung_tai_kham(null);
                    }}
                    className="text-xs font-semibold text-rose-600 hover:underline"
                  >
                    Bỏ chọn
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={xu_ly_chuyen_qua_ca_lam_viec_chon_tai_kham}
                className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 bg-white hover:border-sky-500 hover:bg-sky-50/40 text-sm flex items-center justify-between transition-colors text-left"
              >
                <span className={ngay_tai_kham ? 'font-semibold text-sky-950' : 'text-slate-400'}>
                  {ngay_tai_kham
                    ? `${dinh_dang_ngay(ngay_tai_kham)}${gio_tai_kham ? ` | Khung giờ: ${gio_tai_kham}` : ''}`
                    : 'Nhấn để chuyển qua Ca làm việc chọn ngày và giờ tái khám...'}
                </span>
                <Calendar className="w-4 h-4 text-sky-600 shrink-0" />
              </button>
            </div>
            <button
              type="submit"
              disabled={dang_luu}
              className="w-full py-2.5 rounded-full bg-emerald-500 text-white font-semibold text-sm hover:bg-emerald-600 disabled:opacity-50 shadow-xs cursor-pointer"
            >
              {dang_luu ? 'Đang lưu...' : 'Hoàn thành & Lưu bệnh án'}
            </button>
          </form>
        </div>
      )}

      <ModalNhatKyLichHen
        lich_hen={lich_hen_nhat_ky}
        khi_dong={() => dat_lich_hen_nhat_ky(null)}
      />
    </div>
  );
}
