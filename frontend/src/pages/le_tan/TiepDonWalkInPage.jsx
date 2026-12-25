import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, Receipt, UserPlus } from 'lucide-react';
import { bac_si_api } from '../../services/bac_si_api';
import { ca_lam_viec_api } from '../../services/ca_lam_viec_api';
import { lich_hen_api } from '../../services/lich_hen_api';
import { use_thong_bao } from '../../hooks/use_thong_bao';
import { dinh_dang_gio, dinh_dang_ngay, lay_ngay_hom_nay_iso } from '../../utils/dinh_dang_ngay';

export default function TiepDonWalkInPage() {
  const hom_nay = lay_ngay_hom_nay_iso();
  const [ds_bac_si, dat_ds_bac_si] = useState([]);
  const [ma_bac_si, dat_ma_bac_si] = useState('');
  const [ds_ca_hom_nay, dat_ds_ca_hom_nay] = useState([]);
  const [ma_khung_gio, dat_ma_khung_gio] = useState('');

  const [ho_ten, dat_ho_ten] = useState('');
  const [so_dien_thoai, dat_so_dien_thoai] = useState('');
  const [email, dat_email] = useState('');
  const [trieu_chung, dat_trieu_chung] = useState('');

  const [dang_tai_ca, dat_dang_tai_ca] = useState(false);
  const [dang_gui, dat_dang_gui] = useState(false);
  const [ket_qua, dat_ket_qua] = useState(null);

  const { hien_thong_bao } = use_thong_bao();

  useEffect(() => {
    bac_si_api
      .lay_danh_sach({ page: 1, pageSize: 100 })
      .then((res) => {
        const items = res.data?.items || [];
        dat_ds_bac_si(items);
        if (items.length > 0) {
          dat_ma_bac_si(String(items[0].doctorId));
        }
      })
      .catch((loi) => hien_thong_bao(loi.message, 'error'));
  }, [hien_thong_bao]);

  useEffect(() => {
    if (!ma_bac_si) {
      dat_ds_ca_hom_nay([]);
      dat_ma_khung_gio('');
      return;
    }

    dat_dang_tai_ca(true);
    ca_lam_viec_api
      .lay_theo_bac_si(ma_bac_si, hom_nay, true)
      .then((res) => {
        const ca_trong = (res.data || []).filter((c) => c.isAvailable);
        dat_ds_ca_hom_nay(ca_trong);
        dat_ma_khung_gio(ca_trong.length > 0 ? String(ca_trong[0].scheduleId) : '');
      })
      .catch((loi) => hien_thong_bao(loi.message, 'error'))
      .finally(() => dat_dang_tai_ca(false));
  }, [ma_bac_si, hom_nay, hien_thong_bao]);

  async function xu_ly_tiep_don(su_kien) {
    su_kien.preventDefault();
    if (!ma_khung_gio) {
      hien_thong_bao('Vui lòng chọn khung giờ khám còn trống hôm nay.', 'error');
      return;
    }

    dat_dang_gui(true);
    try {
      const phan_hoi = await lich_hen_api.tiep_don_walk_in({
        fullName: ho_ten.trim(),
        phoneNumber: so_dien_thoai.trim(),
        email: email.trim() || null,
        scheduleId: Number(ma_khung_gio),
        symptom: trieu_chung.trim() || null,
      });
      dat_ket_qua(phan_hoi.data);
      hien_thong_bao(phan_hoi.message || 'Tiếp đón bệnh nhân vãng lai thành công.');
      dat_ho_ten('');
      dat_so_dien_thoai('');
      dat_email('');
      dat_trieu_chung('');

      const tai_lai = await ca_lam_viec_api.lay_theo_bac_si(ma_bac_si, hom_nay, true);
      const ca_moi = (tai_lai.data || []).filter((c) => c.isAvailable);
      dat_ds_ca_hom_nay(ca_moi);
      dat_ma_khung_gio(ca_moi.length > 0 ? String(ca_moi[0].scheduleId) : '');
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    } finally {
      dat_dang_gui(false);
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-sky-950 flex items-center gap-2">
          <UserPlus className="w-6 h-6 text-sky-600" />
          Tiếp đón bệnh nhân vãng lai (Walk-in)
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Đăng ký nhanh cho bệnh nhân đến trực tiếp không đặt lịch trước trong ngày{' '}
          <strong>{dinh_dang_ngay(hom_nay)}</strong>
        </p>
      </div>

      <form
        onSubmit={xu_ly_tiep_don}
        className="bg-white border border-sky-200 p-6 shadow-[0_8px_22px_rgba(2,132,199,0.08)] space-y-4 rounded-[20px]"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Họ và tên bệnh nhân *</label>
            <input
              type="text"
              required
              value={ho_ten}
              onChange={(e) => dat_ho_ten(e.target.value)}
              placeholder="Nguyễn Văn A"
              className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Số điện thoại *</label>
            <input
              type="tel"
              required
              value={so_dien_thoai}
              onChange={(e) => dat_so_dien_thoai(e.target.value)}
              placeholder="0912345678"
              className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email (tùy chọn)</label>
            <input
              type="email"
              value={email}
              onChange={(e) => dat_email(e.target.value)}
              placeholder="benhnhan@example.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Chọn bác sĩ khám *</label>
            <select
              value={ma_bac_si}
              onChange={(e) => dat_ma_bac_si(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              {ds_bac_si.map((bs) => (
                <option key={bs.doctorId} value={bs.doctorId}>
                  {bs.fullName} — {bs.specialtyName} ({bs.clinicRoom || 'P.Khám'})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-sky-600" />
            Khung giờ trống hôm nay ({dinh_dang_ngay(hom_nay)}) *
          </label>
          {dang_tai_ca ? (
            <p className="text-sm text-slate-500">Đang tải ca làm việc hôm nay...</p>
          ) : ds_ca_hom_nay.length === 0 ? (
            <div className="p-3 bg-amber-50 border border-amber-200 text-xs text-amber-800 rounded-2xl">
              Bác sĩ này hiện không còn ca trống trong ngày hôm nay. Vui lòng chọn bác sĩ khác hoặc liên hệ Admin xếp ca.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {ds_ca_hom_nay.map((ca) => {
                const da_chon = String(ca.scheduleId) === String(ma_khung_gio);
                return (
                  <button
                    key={ca.scheduleId}
                    type="button"
                    onClick={() => dat_ma_khung_gio(String(ca.scheduleId))}
                    className={`p-2.5 border text-left text-xs transition-colors rounded-xl cursor-pointer ${
                      da_chon
                        ? 'bg-emerald-500 border-emerald-500 text-white font-semibold'
                        : 'bg-sky-50/50 border-sky-200 text-sky-950 hover:border-sky-400'
                    }`}
                  >
                    <p>
                      {dinh_dang_gio(ca.startTime)} - {dinh_dang_gio(ca.endTime)}
                    </p>
                    <p className={`text-[11px] mt-0.5 ${da_chon ? 'text-emerald-100' : 'text-slate-500'}`}>
                      Còn {Math.max(0, (ca.maxPatients || 1) - (ca.bookedCount || 0))} chỗ
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Triệu chứng / Lý do khám</label>
          <textarea
            rows={2}
            value={trieu_chung}
            onChange={(e) => dat_trieu_chung(e.target.value)}
            placeholder="Mô tả ngắn triệu chứng khi tiếp đón tại quầy..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>

        <button
          type="submit"
          disabled={dang_gui || !ma_khung_gio}
          className="px-6 py-2.5 rounded-full bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 disabled:opacity-50 shadow-xs cursor-pointer"
        >
          {dang_gui ? 'Đang tiếp đón...' : 'Tạo phiếu tiếp đón & Cấp STT'}
        </button>
      </form>

      {ket_qua && (
        <div className="bg-emerald-50 border border-emerald-200 p-5 flex flex-wrap items-center justify-between gap-4 rounded-[20px]">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
            <div className="text-sm text-emerald-900 space-y-1">
              <p className="font-bold text-base">Đã tiếp đón vãng lai: {ket_qua.patientName}</p>
              <p>
                Mã lịch hẹn: <strong>{ket_qua.appointmentCode}</strong> · STT:{' '}
                <strong className="text-sky-700">#{String(ket_qua.queueNumber || 0).padStart(2, '0')}</strong>
              </p>
              <p>
                Bác sĩ: <strong>{ket_qua.doctorName}</strong> · Phòng:{' '}
                <strong>{ket_qua.clinicRoom || 'Đang cập nhật'}</strong> · Giờ {dinh_dang_gio(ket_qua.startTime)}
              </p>
            </div>
          </div>

          <Link
            to="/le-tan/thu-phi"
            className="px-5 py-2.5 rounded-full bg-emerald-500 text-white text-xs font-semibold hover:bg-emerald-600 flex items-center gap-1.5 shadow-xs"
          >
            <Receipt className="w-4 h-4" />
            Sang thu phí tại quầy
          </Link>
        </div>
      )}
    </div>
  );
}
