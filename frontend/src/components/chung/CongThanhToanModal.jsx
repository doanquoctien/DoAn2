import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, CreditCard, QrCode, ShieldCheck, X } from 'lucide-react';

const NGAN_HANG_VNPAY = [
  'Ví điện tử VNPay',
  'Vietcombank',
  'VietinBank',
  'BIDV',
  'Techcombank',
  'MB Bank',
];

function dinh_dang_dem_nguoc(tong_giay) {
  const phut = Math.floor(Math.max(0, tong_giay) / 60);
  const giay = Math.max(0, tong_giay) % 60;
  return `${String(phut).padStart(2, '0')}:${String(giay).padStart(2, '0')}`;
}

export default function CongThanhToanModal({
  mo,
  phuong_thuc = 'VNPay',
  so_tien = 0,
  mo_ta = '',
  cho_phep_chon_kenh = false,
  dang_xu_ly = false,
  on_dong,
  on_xac_nhan,
}) {
  const [kenh_chon, dat_kenh_chon] = useState(phuong_thuc === 'VietQR' ? 'VietQR' : 'VNPay');
  const [ngan_hang_chon, dat_ngan_hang_chon] = useState(NGAN_HANG_VNPAY[0]);
  const [giay_con_lai, dat_giay_con_lai] = useState(900);

  useEffect(() => {
    if (!mo) return undefined;
    dat_kenh_chon(phuong_thuc === 'VietQR' ? 'VietQR' : 'VNPay');
    dat_ngan_hang_chon(NGAN_HANG_VNPAY[0]);
    dat_giay_con_lai(900);

    const bo_dem = setInterval(() => {
      dat_giay_con_lai((cu) => (cu > 0 ? cu - 1 : 0));
    }, 1000);
    return () => clearInterval(bo_dem);
  }, [mo, phuong_thuc]);

  if (!mo) return null;

  const dinh_dang_tien = `${new Intl.NumberFormat('vi-VN').format(Number(so_tien || 0))} đ`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-sky-950/55 backdrop-blur-xs p-4">
      <div className="w-full max-w-md bg-white rounded-[24px] border border-sky-200 shadow-[0_20px_50px_rgba(2,132,199,0.22)] p-6 space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-sky-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
              {kenh_chon === 'VietQR' ? <QrCode className="w-5 h-5" /> : <CreditCard className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="text-lg font-bold text-sky-950">
                {kenh_chon === 'VietQR' ? 'Chuyển khoản VietQR 24/7' : 'Cổng thanh toán VNPay'}
              </h3>
              <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                Giao dịch được bảo mật & xác nhận tự động
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={on_dong}
            disabled={dang_xu_ly}
            className="p-1.5 rounded-full text-slate-400 hover:text-sky-700 hover:bg-sky-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {cho_phep_chon_kenh && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => dat_kenh_chon('VNPay')}
              className={`py-2 px-3 rounded-full text-sm font-semibold border cursor-pointer transition-colors ${
                kenh_chon === 'VNPay'
                  ? 'bg-sky-600 border-sky-600 text-white shadow-xs'
                  : 'border-sky-200 text-slate-600 hover:bg-sky-50'
              }`}
            >
              Ví / Thẻ VNPay
            </button>
            <button
              type="button"
              onClick={() => dat_kenh_chon('VietQR')}
              className={`py-2 px-3 rounded-full text-sm font-semibold border cursor-pointer transition-colors ${
                kenh_chon === 'VietQR'
                  ? 'bg-sky-600 border-sky-600 text-white shadow-xs'
                  : 'border-sky-200 text-slate-600 hover:bg-sky-50'
              }`}
            >
              Chuyển khoản VietQR
            </button>
          </div>
        )}

        <div className="bg-sky-50/70 border border-sky-200 rounded-2xl p-4 space-y-2 text-sm">
          <div className="flex justify-between items-center gap-2">
            <span className="text-slate-600">Dịch vụ:</span>
            <span className="font-semibold text-sky-950 text-right">{mo_ta || 'Thanh toán phí khám bệnh'}</span>
          </div>
          <div className="flex justify-between items-center gap-2">
            <span className="text-slate-600">Số tiền thanh toán:</span>
            <span className="text-lg font-extrabold text-sky-700">{dinh_dang_tien}</span>
          </div>
          <div className="flex justify-between items-center gap-2 text-xs pt-1.5 border-t border-sky-200/80">
            <span className="text-slate-500 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-amber-600" />
              Thời gian giữ phiên thanh toán:
            </span>
            <span className={`font-mono font-bold ${giay_con_lai < 120 ? 'text-rose-600' : 'text-amber-700'}`}>
              {dinh_dang_dem_nguoc(giay_con_lai)}
            </span>
          </div>
        </div>

        {kenh_chon === 'VietQR' ? (
          <div className="flex flex-col items-center bg-white border border-sky-200 rounded-2xl p-4 text-center space-y-2">
            <svg viewBox="0 0 120 120" className="w-36 h-36 rounded-xl border border-sky-200 p-2 bg-white">
              <rect x="8" y="8" width="28" height="28" fill="none" stroke="#0f172a" strokeWidth="6" />
              <rect x="17" y="17" width="10" height="10" fill="#0f172a" />
              <rect x="84" y="8" width="28" height="28" fill="none" stroke="#0f172a" strokeWidth="6" />
              <rect x="93" y="17" width="10" height="10" fill="#0f172a" />
              <rect x="8" y="84" width="28" height="28" fill="none" stroke="#0f172a" strokeWidth="6" />
              <rect x="17" y="93" width="10" height="10" fill="#0f172a" />
              <rect x="46" y="12" width="8" height="8" fill="#0284c7" />
              <rect x="62" y="12" width="8" height="8" fill="#0f172a" />
              <rect x="46" y="28" width="16" height="8" fill="#0f172a" />
              <rect x="12" y="46" width="8" height="16" fill="#0f172a" />
              <rect x="28" y="54" width="18" height="8" fill="#0284c7" />
              <rect x="54" y="46" width="14" height="14" fill="#0284c7" />
              <rect x="76" y="50" width="8" height="18" fill="#0f172a" />
              <rect x="94" y="48" width="14" height="8" fill="#0f172a" />
              <rect x="48" y="72" width="10" height="10" fill="#0f172a" />
              <rect x="66" y="72" width="18" height="8" fill="#0284c7" />
              <rect x="48" y="92" width="18" height="12" fill="#0f172a" />
              <rect x="76" y="90" width="12" height="18" fill="#0f172a" />
              <rect x="96" y="84" width="12" height="12" fill="#0284c7" />
              <rect x="96" y="102" width="12" height="8" fill="#0f172a" />
            </svg>
            <div className="text-xs text-slate-700 space-y-0.5">
              <p className="font-bold text-sky-950">NGÂN HÀNG VIETINBANK · STK: 110022334455</p>
              <p>Chủ tài khoản: PHÒNG KHÁM ĐA KHOA CLINICBOOKING</p>
              <p className="text-slate-500">Mở ứng dụng ngân hàng quét mã VietQR để hoàn tất thanh toán</p>
            </div>
          </div>
        ) : (
          <div className="bg-sky-50/70 border border-sky-200 rounded-2xl p-4 space-y-2.5 text-xs text-slate-800">
            <label className="block font-semibold text-sky-950">Chọn nguồn tiền / Ngân hàng thanh toán:</label>
            <select
              value={ngan_hang_chon}
              onChange={(e) => dat_ngan_hang_chon(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-sky-200 bg-white text-sm text-sky-950 focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              {NGAN_HANG_VNPAY.map((nh) => (
                <option key={nh} value={nh}>
                  {nh}
                </option>
              ))}
            </select>
            <p className="text-slate-600">
              Hệ thống sẽ xác thực giao dịch qua <strong>{ngan_hang_chon}</strong> và cấp mã QR lịch hẹn ngay sau khi hoàn tất.
            </p>
          </div>
        )}

        {giay_con_lai === 0 && (
          <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
            Phiên thanh toán đã hết hạn. Vui lòng đóng cửa sổ và thử lại.
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            disabled={dang_xu_ly}
            onClick={on_dong}
            className="px-5 py-2.5 rounded-full border border-sky-200 bg-white text-slate-700 text-sm font-semibold hover:bg-sky-50 cursor-pointer transition-colors"
          >
            Quay lại
          </button>
          <button
            type="button"
            disabled={dang_xu_ly || giay_con_lai === 0}
            onClick={() =>
              on_xac_nhan({
                paymentMethod: kenh_chon,
                simulateSuccess: true,
                simulateTimeout: false,
              })
            }
            className="flex-1 py-2.5 px-5 rounded-full bg-emerald-500 text-white text-sm font-semibold hover:bg-emerald-600 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer shadow-xs transition-colors"
          >
            <CheckCircle2 className="w-4 h-4" />
            {dang_xu_ly ? 'Đang xác nhận giao dịch...' : 'Xác nhận đã thanh toán'}
          </button>
        </div>
      </div>
    </div>
  );
}
