import { useEffect, useRef, useState } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { CheckCircle2, QrCode } from 'lucide-react';
import { lich_hen_api } from '../../services/lich_hen_api';
import { use_thong_bao } from '../../hooks/use_thong_bao';
import { dinh_dang_gio, dinh_dang_ngay } from '../../utils/dinh_dang_ngay';

export default function QuetQrCheckInPage() {
  const [ma_nhap_tay, dat_ma_nhap_tay] = useState('');
  const [ket_qua_check_in, dat_ket_qua_check_in] = useState(null);
  const [dang_xu_ly, dat_dang_xu_ly] = useState(false);
  const bo_quet_ref = useRef(null);
  const { hien_thong_bao } = use_thong_bao();

  async function thuc_hien_check_in(ma_code) {
    if (!ma_code || dang_xu_ly) return;
    dat_dang_xu_ly(true);
    try {
      const res = await lich_hen_api.check_in_qr(ma_code.trim());
      dat_ket_qua_check_in(res.data);
      hien_thong_bao('Check-in bệnh nhân thành công!');
      dat_ma_nhap_tay('');
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    } finally {
      dat_dang_xu_ly(false);
    }
  }

  useEffect(() => {
    const bo_quet = new Html5QrcodeScanner(
      'khu-vuc-quet-qr',
      { fps: 10, qrbox: { width: 220, height: 220 } },
      false
    );
    bo_quet_ref.current = bo_quet;

    bo_quet.render(
      (noi_dung_qr) => {
        thuc_hien_check_in(noi_dung_qr);
      },
      () => {}
    );

    return () => {
      bo_quet.clear().catch(() => {});
    };
  }, []);

  function xu_ly_nhap_tay(su_kien) {
    su_kien.preventDefault();
    thuc_hien_check_in(ma_nhap_tay);
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
        <QrCode className="w-6 h-6 text-sky-600" />
        Quét mã QR Check-in
      </h1>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <p className="text-sm text-slate-600 mb-3">
          Đưa mã QR của bệnh nhân vào khung camera (hoạt động trên HTTPS hoặc localhost).
        </p>
        <div id="khu-vuc-quet-qr" className="rounded-xl overflow-hidden" />
      </div>

      <form
        onSubmit={xu_ly_nhap_tay}
        className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3"
      >
        <label className="block text-sm font-medium text-slate-700">
          Hoặc nhập tay mã lịch hẹn / chuỗi QR (dự phòng):
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            required
            value={ma_nhap_tay}
            onChange={(e) => dat_ma_nhap_tay(e.target.value)}
            placeholder="Ví dụ: APT-20261112-001"
            className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
          <button
            type="submit"
            disabled={dang_xu_ly}
            className="px-5 py-2.5 rounded-xl bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 disabled:opacity-50"
          >
            Check-in
          </button>
        </div>
      </form>

      {ket_qua_check_in && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
            <div className="text-sm text-emerald-900 space-y-1">
              <p className="font-bold text-base">
                Đã xác nhận có mặt:{' '}
                {ket_qua_check_in.familyMemberName
                  ? `${ket_qua_check_in.familyMemberName} (${ket_qua_check_in.familyMemberRelationship})`
                  : ket_qua_check_in.patientName}
              </p>
              <p>Mã lịch hẹn: <strong>{ket_qua_check_in.appointmentCode}</strong></p>
              <p>
                Ngày: {dinh_dang_ngay(ket_qua_check_in.workDate)} | Giờ:{' '}
                {dinh_dang_gio(ket_qua_check_in.startTime)} | Phòng:{' '}
                <strong>{ket_qua_check_in.clinicRoom || 'Đang cập nhật'}</strong>
              </p>
            </div>
          </div>
          {ket_qua_check_in.queueNumber && (
            <div className="shrink-0 text-center bg-indigo-600 text-white rounded-xl px-4 py-2 shadow-sm">
              <p className="text-[10px] uppercase tracking-wider font-semibold text-indigo-100">
                Số thứ tự
              </p>
              <p className="text-2xl font-extrabold leading-tight">
                #{String(ket_qua_check_in.queueNumber).padStart(2, '0')}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
