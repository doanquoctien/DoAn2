import { useCallback, useEffect, useState } from 'react';
import { Download, Filter, Receipt, Wallet, X } from 'lucide-react';
import { hoa_don_api } from '../../services/hoa_don_api';
import { use_thong_bao } from '../../hooks/use_thong_bao';
import { TRANG_THAI_HOA_DON } from '../../constants/hang_so';
import { dinh_dang_gio, dinh_dang_ngay, dinh_dang_ngay_gio } from '../../utils/dinh_dang_ngay';

function dinh_dang_vnd(so_tien) {
  return `${new Intl.NumberFormat('vi-VN').format(Number(so_tien || 0))} đ`;
}

export default function ThuPhiHoaDonPage() {
  const [ds_hoa_don, dat_ds_hoa_don] = useState([]);
  const [dang_tai, dat_dang_tai] = useState(true);
  const [trang_thai_loc, dat_trang_thai_loc] = useState('');
  const [tu_ngay, dat_tu_ngay] = useState('');
  const [den_ngay, dat_den_ngay] = useState('');
  const [tu_khoa, dat_tu_khoa] = useState('');

  const [hd_dang_thu, dat_hd_dang_thu] = useState(null);
  const [phuong_thuc, dat_phuong_thuc] = useState('Cash');
  const [dang_xu_ly, dat_dang_xu_ly] = useState(false);

  const { hien_thong_bao } = use_thong_bao();

  const tai_hoa_don = useCallback(async () => {
    dat_dang_tai(true);
    try {
      const phan_hoi = await hoa_don_api.lay_danh_sach({
        status: trang_thai_loc || undefined,
        fromDate: tu_ngay || undefined,
        toDate: den_ngay || undefined,
      });
      dat_ds_hoa_don(phan_hoi.data || []);
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    } finally {
      dat_dang_tai(false);
    }
  }, [trang_thai_loc, tu_ngay, den_ngay, hien_thong_bao]);

  useEffect(() => {
    tai_hoa_don();
  }, [tai_hoa_don]);

  function mo_modal_thu_phi(hoa_don) {
    dat_hd_dang_thu(hoa_don);
    dat_phuong_thuc('Cash');
  }

  async function xu_ly_thu_phi(su_kien) {
    su_kien.preventDefault();
    if (!hd_dang_thu) return;

    dat_dang_xu_ly(true);
    try {
      const phan_hoi = await hoa_don_api.thu_phi_tai_quay(hd_dang_thu.appointmentId, {
        paymentMethod: phuong_thuc,
        simulateSuccess: true,
      });
      hien_thong_bao(phan_hoi.message || 'Thu phí hóa đơn thành công.');
      dat_hd_dang_thu(null);
      await tai_hoa_don();
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    } finally {
      dat_dang_xu_ly(false);
    }
  }

  async function xu_ly_tai_pdf(hoa_don) {
    try {
      const du_lieu_blob = await hoa_don_api.tai_pdf_blob(hoa_don.appointmentId);
      const url = window.URL.createObjectURL(du_lieu_blob);
      const the_tai = document.createElement('a');
      the_tai.href = url;
      the_tai.download = `HoaDon_${hoa_don.appointmentCode || hoa_don.invoiceId}.pdf`;
      document.body.appendChild(the_tai);
      the_tai.click();
      the_tai.remove();
      window.URL.revokeObjectURL(url);
    } catch (loi) {
      hien_thong_bao(loi.message || 'Không thể tải hóa đơn PDF.', 'error');
    }
  }

  const ds_hien_thi = ds_hoa_don.filter((hd) => {
    if (!tu_khoa.trim()) return true;
    const tk = tu_khoa.trim().toLowerCase();
    return (
      String(hd.appointmentCode || '').toLowerCase().includes(tk) ||
      String(hd.patientName || '').toLowerCase().includes(tk) ||
      String(hd.patientPhone || '').toLowerCase().includes(tk)
    );
  });

  const so_chua_thu = ds_hien_thi.filter((hd) => hd.status === 'Unpaid').length;
  const tong_da_thu = ds_hien_thi
    .filter((hd) => hd.status === 'Paid')
    .reduce((tong, hd) => tong + Number(hd.totalAmount || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-sky-950 flex items-center gap-2">
            <Receipt className="w-6 h-6 text-sky-600" />
            Thu phí tại quầy & Hóa đơn (UC-10)
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Quản lý hóa đơn khám bệnh, thu tiền mặt / VNPay / VietQR và xuất hóa đơn PDF
          </p>
        </div>
        <div className="flex flex-wrap gap-3 text-xs">
          <div className="px-4 py-2 rounded-full bg-amber-50 border border-amber-200 text-amber-800">
            Chờ thu phí: <strong>{so_chua_thu} hóa đơn</strong>
          </div>
          <div className="px-4 py-2 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800">
            Tổng đã thu (đang lọc): <strong>{dinh_dang_vnd(tong_da_thu)}</strong>
          </div>
        </div>
      </div>

      <div className="bg-white border border-sky-200 p-4 shadow-[0_8px_22px_rgba(2,132,199,0.08)] flex flex-wrap items-end gap-3 rounded-[20px]">
        <div className="flex items-center gap-1.5 text-sm font-medium text-sky-950 self-center mr-1">
          <Filter className="w-4 h-4 text-sky-600" />
          Bộ lọc:
        </div>
        <div>
          <label className="block text-xs text-slate-500 mb-1">Trạng thái hóa đơn</label>
          <select
            value={trang_thai_loc}
            onChange={(e) => dat_trang_thai_loc(e.target.value)}
            className="px-3 py-2 rounded-xl border border-sky-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            <option value="">Tất cả</option>
            <option value="Unpaid">Chưa thanh toán</option>
            <option value="Paid">Đã thanh toán</option>
            <option value="Refunded">Đã hoàn tiền</option>
            <option value="Cancelled">Đã hủy</option>
          </select>
        </div>
        <div>
          <label className="block text-xs text-slate-500 mb-1">Từ ngày</label>
          <input
            type="date"
            value={tu_ngay}
            onChange={(e) => dat_tu_ngay(e.target.value)}
            className="px-3 py-2 rounded-xl border border-sky-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-500 mb-1">Đến ngày</label>
          <input
            type="date"
            value={den_ngay}
            onChange={(e) => dat_den_ngay(e.target.value)}
            className="px-3 py-2 rounded-xl border border-sky-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs text-slate-500 mb-1">Tìm mã lịch hẹn / Tên / SĐT</label>
          <input
            type="text"
            value={tu_khoa}
            onChange={(e) => dat_tu_khoa(e.target.value)}
            placeholder="Nhập mã APT, tên hoặc SĐT..."
            className="w-full px-3 py-2 rounded-xl border border-sky-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>
      </div>

      <div className="bg-white border border-sky-200 shadow-[0_8px_22px_rgba(2,132,199,0.08)] overflow-hidden rounded-[20px]">
        <div className="overflow-x-auto">
          {dang_tai ? (
            <div className="p-8 text-center text-sm text-slate-500">Đang tải danh sách hóa đơn...</div>
          ) : ds_hien_thi.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">Không có hóa đơn phù hợp bộ lọc.</div>
          ) : (
            <table className="w-full text-sm text-left">
            <thead className="bg-sky-50/80 text-sky-900 text-xs uppercase border-b border-sky-200">
              <tr>
                <th className="px-4 py-3">Mã lịch hẹn</th>
                <th className="px-4 py-3">Bệnh nhân</th>
                <th className="px-4 py-3">Bác sĩ / Giờ khám</th>
                <th className="px-4 py-3 text-right">Tổng tiền</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3">Giao dịch</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ds_hien_thi.map((hd) => {
                const nhan_tt = TRANG_THAI_HOA_DON[hd.status] || {
                  nhan: hd.status,
                  mau: 'bg-slate-100 text-slate-700 border-slate-200',
                };
                return (
                  <tr key={hd.invoiceId} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{hd.appointmentCode}</p>
                      <p className="text-xs text-slate-500">HĐ #{hd.invoiceId}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{hd.patientName}</p>
                      <p className="text-xs text-slate-500">{hd.patientPhone || 'Không có SĐT'}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <p className="font-medium text-slate-800">{hd.doctorName}</p>
                      <p>
                        {hd.specialtyName} · {dinh_dang_ngay(hd.workDate)} {dinh_dang_gio(hd.startTime)}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-slate-900">
                      {dinh_dang_vnd(hd.totalAmount)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2.5 py-0.5 text-xs font-semibold border bo-goc-huy-hieu ${nhan_tt.mau}`}
                      >
                        {nhan_tt.nhan}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {hd.payments && hd.payments.length > 0 ? (
                        <div className="space-y-0.5">
                          {hd.payments.map((gd) => (
                            <p key={gd.paymentId}>
                              <span className={gd.isSuccess ? 'text-emerald-700 font-medium' : 'text-rose-600'}>
                                {gd.method} ({gd.isSuccess ? 'Thành công' : 'Thất bại'})
                              </span>
                              {' · '}
                              <span className="text-slate-400">{dinh_dang_ngay_gio(gd.paidAt)}</span>
                            </p>
                          ))}
                        </div>
                      ) : (
                        <span className="text-slate-400">Chưa có giao dịch</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        {hd.status === 'Unpaid' && hd.appointmentStatus !== 'Cancelled' && (
                          <button
                            type="button"
                            onClick={() => mo_modal_thu_phi(hd)}
                            className="px-3.5 py-1.5 rounded-full bg-emerald-500 text-white text-xs font-semibold hover:bg-emerald-600 flex items-center gap-1 cursor-pointer"
                          >
                            <Wallet className="w-3.5 h-3.5" />
                            Thu phí
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => xu_ly_tai_pdf(hd)}
                          className="px-3.5 py-1.5 rounded-full border border-sky-200 text-sky-700 text-xs font-medium hover:bg-sky-50 flex items-center gap-1 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          PDF
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          )}
        </div>
      </div>

      {hd_dang_thu && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-sky-950/55 backdrop-blur-xs p-4">
          <form
            onSubmit={xu_ly_thu_phi}
            className="w-full max-w-md bg-white rounded-[24px] border border-sky-200 p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between border-b border-sky-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-sky-950">Thu phí hóa đơn #{hd_dang_thu.invoiceId}</h3>
                <p className="text-xs text-slate-500">
                  {hd_dang_thu.appointmentCode} — {hd_dang_thu.patientName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => dat_hd_dang_thu(null)}
                className="p-1.5 rounded-full text-slate-400 hover:text-sky-700 hover:bg-sky-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-sky-50/70 border border-sky-200 rounded-2xl p-3.5 flex justify-between items-center text-sm">
              <span className="text-slate-600">Số tiền cần thu:</span>
              <span className="text-lg font-extrabold text-emerald-700">{dinh_dang_vnd(hd_dang_thu.totalAmount)}</span>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-semibold text-sky-950">Phương thức thanh toán</label>
              {[
                { gia_tri: 'Cash', nhan: 'Tiền mặt tại quầy' },
                { gia_tri: 'VNPay', nhan: 'Ví / Thẻ VNPay tại quầy' },
                { gia_tri: 'VietQR', nhan: 'Chuyển khoản VietQR' },
              ].map((lua_chon) => (
                <label
                  key={lua_chon.gia_tri}
                  className={`flex items-center gap-2.5 p-3 rounded-2xl border cursor-pointer text-sm transition-colors ${
                    phuong_thuc === lua_chon.gia_tri
                      ? 'border-sky-600 bg-sky-50 text-sky-900 font-semibold'
                      : 'border-sky-200 text-slate-700 hover:bg-sky-50/60'
                  }`}
                >
                  <input
                    type="radio"
                    name="phuong_thuc"
                    value={lua_chon.gia_tri}
                    checked={phuong_thuc === lua_chon.gia_tri}
                    onChange={(e) => dat_phuong_thuc(e.target.value)}
                  />
                  {lua_chon.nhan}
                </label>
              ))}
            </div>

            {phuong_thuc === 'Cash' && (
              <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                Xác nhận đã nhận đủ <strong>{dinh_dang_vnd(hd_dang_thu.totalAmount)}</strong> tiền mặt tại quầy lễ tân trước khi xuất biên lai.
              </div>
            )}

            {phuong_thuc === 'VNPay' && (
              <div className="p-3 rounded-2xl bg-sky-50 border border-sky-200 text-xs text-sky-900 space-y-1">
                <p className="font-semibold">Thanh toán POS / QR VNPay tại quầy</p>
                <p>
                  Cho bệnh nhân quét mã VNPay hoặc quẹt thẻ POS với số tiền <strong>{dinh_dang_vnd(hd_dang_thu.totalAmount)}</strong> (Nội dung: <strong>{hd_dang_thu.appointmentCode}</strong>).
                </p>
              </div>
            )}

            {phuong_thuc === 'VietQR' && (
              <div className="p-3 rounded-2xl bg-white border border-sky-200 flex items-center gap-3 text-xs">
                <svg viewBox="0 0 120 120" className="w-20 h-20 rounded-xl border border-sky-200 p-1 shrink-0 bg-white">
                  <rect x="8" y="8" width="28" height="28" fill="none" stroke="#0f172a" strokeWidth="6" />
                  <rect x="17" y="17" width="10" height="10" fill="#0f172a" />
                  <rect x="84" y="8" width="28" height="28" fill="none" stroke="#0f172a" strokeWidth="6" />
                  <rect x="93" y="17" width="10" height="10" fill="#0f172a" />
                  <rect x="8" y="84" width="28" height="28" fill="none" stroke="#0f172a" strokeWidth="6" />
                  <rect x="17" y="93" width="10" height="10" fill="#0f172a" />
                  <rect x="48" y="20" width="24" height="10" fill="#0284c7" />
                  <rect x="48" y="48" width="24" height="24" fill="#0f172a" />
                  <rect x="84" y="52" width="20" height="14" fill="#0284c7" />
                  <rect x="52" y="88" width="28" height="16" fill="#0f172a" />
                  <rect x="92" y="88" width="16" height="16" fill="#0284c7" />
                </svg>
                <div className="space-y-0.5 text-slate-700">
                  <p className="font-bold text-sky-950">VIETQR · VIETINBANK</p>
                  <p>STK: <strong>110022334455</strong></p>
                  <p>Nội dung CK: <strong>{hd_dang_thu.appointmentCode}</strong></p>
                  <p>Số tiền: <strong className="text-emerald-700">{dinh_dang_vnd(hd_dang_thu.totalAmount)}</strong></p>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => dat_hd_dang_thu(null)}
                className="px-4 py-2 rounded-full border border-sky-200 text-slate-700 text-sm font-medium hover:bg-sky-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={dang_xu_ly}
                className="px-5 py-2 rounded-full bg-emerald-500 text-white text-sm font-semibold hover:bg-emerald-600 disabled:opacity-50 cursor-pointer"
              >
                {dang_xu_ly
                  ? 'Đang xử lý...'
                  : phuong_thuc === 'Cash'
                    ? 'Xác nhận thu tiền mặt'
                    : phuong_thuc === 'VNPay'
                      ? 'Xác nhận đã nhận VNPay'
                      : 'Xác nhận đã nhận VietQR'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
