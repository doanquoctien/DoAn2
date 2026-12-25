import { useCallback, useEffect, useRef, useState } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { CheckCircle2, QrCode, RefreshCw, RotateCcw, Users } from 'lucide-react';
import { lich_hen_api } from '../../services/lich_hen_api';
import { use_thong_bao } from '../../hooks/use_thong_bao';
import { TRANG_THAI_HOA_DON } from '../../constants/hang_so';
import { dinh_dang_gio, dinh_dang_ngay, lay_ngay_hom_nay_iso } from '../../utils/dinh_dang_ngay';

export default function TiepDonQrPage() {
  const hom_nay = lay_ngay_hom_nay_iso();
  const [ma_nhap_tay, dat_ma_nhap_tay] = useState('');
  const [ket_qua_check_in, dat_ket_qua_check_in] = useState(null);
  const [dang_xu_ly, dat_dang_xu_ly] = useState(false);
  const [ds_lich_hom_nay, dat_ds_lich_hom_nay] = useState([]);
  const [dang_tai_ds, dat_dang_tai_ds] = useState(false);
  const dang_xu_ly_ref = useRef(false);
  const { hien_thong_bao } = use_thong_bao();

  const tai_danh_sach_hom_nay = useCallback(async () => {
    dat_dang_tai_ds(true);
    try {
      const phan_hoi = await lich_hen_api.lay_tat_ca({ date: hom_nay });
      dat_ds_lich_hom_nay(phan_hoi.data || []);
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    } finally {
      dat_dang_tai_ds(false);
    }
  }, [hom_nay, hien_thong_bao]);

  const thuc_hien_check_in = useCallback(
    async (ma_code) => {
      if (!ma_code || dang_xu_ly_ref.current) return;
      dang_xu_ly_ref.current = true;
      dat_dang_xu_ly(true);
      try {
        const phan_hoi = await lich_hen_api.check_in_qr(String(ma_code).trim());
        dat_ket_qua_check_in(phan_hoi.data);
        hien_thong_bao(phan_hoi.message || 'Tiếp đón check-in QR thành công!');
        dat_ma_nhap_tay('');
        await tai_danh_sach_hom_nay();
      } catch (loi) {
        hien_thong_bao(loi.message, 'error');
      } finally {
        dang_xu_ly_ref.current = false;
        dat_dang_xu_ly(false);
      }
    },
    [hien_thong_bao, tai_danh_sach_hom_nay]
  );

  useEffect(() => {
    tai_danh_sach_hom_nay();
  }, [tai_danh_sach_hom_nay]);

  useEffect(() => {
    const bo_quet = new Html5QrcodeScanner(
      'khu-vuc-quet-qr-le-tan',
      { fps: 10, qrbox: { width: 220, height: 220 } },
      false
    );

    bo_quet.render(
      (noi_dung_qr) => {
        thuc_hien_check_in(noi_dung_qr);
      },
      () => {}
    );

    return () => {
      bo_quet.clear().catch(() => {});
    };
  }, [thuc_hien_check_in]);

  async function xu_ly_hoan_tac(ma_lich_hen) {
    if (!window.confirm('Xác nhận hoàn tác tiếp đón cho lịch hẹn này?')) return;
    dat_dang_xu_ly(true);
    try {
      const phan_hoi = await lich_hen_api.hoan_tac_check_in(ma_lich_hen);
      hien_thong_bao(phan_hoi.message || 'Đã hoàn tác tiếp đón thành công.');
      if (ket_qua_check_in?.appointmentId === ma_lich_hen) {
        dat_ket_qua_check_in(null);
      }
      await tai_danh_sach_hom_nay();
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    } finally {
      dat_dang_xu_ly(false);
    }
  }

  function xu_ly_nhap_tay(su_kien) {
    su_kien.preventDefault();
    thuc_hien_check_in(ma_nhap_tay);
  }

  const ds_cho_check_in = ds_lich_hom_nay.filter((lh) => lh.status === 'Confirmed');
  const ds_da_tiep_don = ds_lich_hom_nay
    .filter((lh) => lh.status === 'CheckedIn')
    .sort((a, b) => (a.queueNumber || 999) - (b.queueNumber || 999));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-sky-950 flex items-center gap-2">
            <QrCode className="w-6 h-6 text-sky-600" />
            Tiếp đón & Quét QR Check-in (UC-09)
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Ngày làm việc: <strong>{dinh_dang_ngay(hom_nay)}</strong> — Lễ tân xác thực QR và cấp STT
          </p>
        </div>
        <button
          type="button"
          onClick={tai_danh_sach_hom_nay}
          disabled={dang_tai_ds}
          className="px-4 py-2 rounded-full border border-sky-200 bg-white text-sky-700 text-sm font-semibold hover:bg-sky-50 flex items-center gap-2 cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${dang_tai_ds ? 'animate-spin' : ''}`} />
          Làm mới
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div className="bg-white border border-sky-200 p-5 shadow-[0_8px_22px_rgba(2,132,199,0.08)] rounded-[20px]">
            <h2 className="font-bold text-sky-950 mb-2">Quét QR qua Camera</h2>
            <p className="text-xs text-slate-500 mb-3">
              Đưa mã QR của bệnh nhân vào khung camera (hoạt động trên HTTPS hoặc localhost).
            </p>
            <div id="khu-vuc-quet-qr-le-tan" className="overflow-hidden border border-sky-100 rounded-2xl" />
          </div>

          <form
            onSubmit={xu_ly_nhap_tay}
            className="bg-white border border-sky-200 p-5 shadow-[0_8px_22px_rgba(2,132,199,0.08)] space-y-3 rounded-[20px]"
          >
            <label className="block text-sm font-bold text-sky-950">
              Hoặc nhập tay Mã lịch hẹn / Chuỗi QR Token:
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={ma_nhap_tay}
                onChange={(e) => dat_ma_nhap_tay(e.target.value)}
                placeholder="Ví dụ: APT-20261210-001"
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              <button
                type="submit"
                disabled={dang_xu_ly}
                className="px-5 py-2.5 rounded-full bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 disabled:opacity-50 shadow-xs cursor-pointer"
              >
                Check-in
              </button>
            </div>
          </form>

          {ket_qua_check_in && (
            <div className="bg-emerald-50 border border-emerald-200 p-5 flex items-start justify-between gap-4 rounded-[20px]">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                <div className="text-sm text-emerald-900 space-y-1">
                  <p className="font-bold text-base">
                    Đã tiếp đón:{' '}
                    {ket_qua_check_in.familyMemberName
                      ? `${ket_qua_check_in.familyMemberName} (${ket_qua_check_in.familyMemberRelationship})`
                      : ket_qua_check_in.patientName}
                  </p>
                  <p>
                    Mã lịch hẹn: <strong>{ket_qua_check_in.appointmentCode}</strong>
                  </p>
                  <p>
                    Bác sĩ: <strong>{ket_qua_check_in.doctorName}</strong> ({dinh_dang_gio(ket_qua_check_in.startTime)})
                  </p>
                  <p>
                    Phòng khám: <strong>{ket_qua_check_in.clinicRoom || 'Đang cập nhật'}</strong>
                  </p>
                </div>
              </div>
              {ket_qua_check_in.queueNumber && (
                <div className="shrink-0 text-center bg-sky-600 text-white px-4 py-2 shadow-sm rounded-2xl">
                  <p className="text-[10px] uppercase tracking-wider font-semibold text-sky-100">Số thứ tự</p>
                  <p className="text-2xl font-extrabold leading-tight">
                    #{String(ket_qua_check_in.queueNumber).padStart(2, '0')}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="bg-white border border-sky-200 p-5 shadow-[0_8px_22px_rgba(2,132,199,0.08)] rounded-[20px]">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold text-sky-950 flex items-center gap-2">
                <Users className="w-5 h-5 text-sky-600" />
                Lịch hẹn chờ tiếp đón hôm nay ({ds_cho_check_in.length})
              </h2>
            </div>

            {ds_cho_check_in.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">
                Không có lịch hẹn Đã xác nhận nào đang chờ tiếp đón.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {ds_cho_check_in.map((lh) => {
                  const nhan_hd = TRANG_THAI_HOA_DON[lh.invoiceStatus] || {
                    nhan: lh.invoiceStatus || 'Chưa rõ',
                    mau: 'bg-slate-100 text-slate-700 border-slate-200',
                  };
                  return (
                    <div
                      key={lh.appointmentId}
                      className="border border-sky-200 p-3 flex items-center justify-between gap-3 bg-sky-50/50 rounded-2xl"
                    >
                      <div className="min-w-0 text-xs space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold text-sky-950">{lh.appointmentCode}</span>
                          <span className={`px-2 py-0.5 text-[11px] font-semibold border rounded-full ${nhan_hd.mau}`}>
                            {nhan_hd.nhan}
                          </span>
                        </div>
                        <p className="font-medium text-slate-800 text-sm truncate">
                          {lh.familyMemberName ? `${lh.familyMemberName} (Đặt hộ)` : lh.patientName}
                        </p>
                        <p className="text-slate-600">
                          {dinh_dang_gio(lh.startTime)} · {lh.doctorName}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={dang_xu_ly}
                        onClick={() => thuc_hien_check_in(lh.qrCodeToken || lh.appointmentCode)}
                        className="shrink-0 px-3.5 py-1.5 rounded-full bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 disabled:opacity-50 cursor-pointer"
                      >
                        Check-in ngay
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-white border border-sky-200 p-5 shadow-[0_8px_22px_rgba(2,132,199,0.08)] rounded-[20px]">
            <h2 className="font-bold text-sky-950 mb-3">
              Hàng đợi đã tiếp đón hôm nay ({ds_da_tiep_don.length})
            </h2>

            {ds_da_tiep_don.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">Chưa có bệnh nhân nào được tiếp đón hôm nay.</p>
            ) : (
              <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                {ds_da_tiep_don.map((lh) => (
                  <div
                    key={lh.appointmentId}
                    className="border border-emerald-200 bg-emerald-50/50 p-3 flex items-center justify-between gap-3 rounded-2xl"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 bg-emerald-600 text-white font-bold text-sm flex items-center justify-center shrink-0 rounded-xl">
                        #{String(lh.queueNumber || 0).padStart(2, '0')}
                      </div>
                      <div className="text-xs space-y-0.5 min-w-0">
                        <p className="font-bold text-sky-950 text-sm truncate">
                          {lh.familyMemberName || lh.patientName}
                        </p>
                        <p className="text-slate-600">
                          {lh.appointmentCode} · {lh.doctorName} · Phòng {lh.clinicRoom || '---'}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={dang_xu_ly}
                      onClick={() => xu_ly_hoan_tac(lh.appointmentId)}
                      className="shrink-0 px-3 py-1.5 rounded-full border border-amber-300 bg-amber-50 text-amber-800 text-xs font-semibold hover:bg-amber-100 disabled:opacity-50 flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Hoàn tác
                    </button>
                  </div>
                ))}
              </div>
            )}
            <p className="text-[11px] text-slate-500 mt-3">
              * Quy tắc BR08: Chỉ được hoàn tác check-in trong vòng thời gian quy định và trước khi Bác sĩ lập bệnh án.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
