import { useEffect, useState } from 'react';
import {
  Bell,
  CalendarClock,
  FileDown,
  FileText,
  Printer,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { lich_hen_api } from '../../services/lich_hen_api';
import { benh_an_api } from '../../services/benh_an_api';
import { use_thong_bao } from '../../hooks/use_thong_bao';
import {
  dinh_dang_gio,
  dinh_dang_ngay,
  dinh_dang_ngay_gio,
} from '../../utils/dinh_dang_ngay';
import {
  danh_dau_da_xem_thong_bao_bs,
  in_benh_an,
  lay_lich_su_xuat_in,
  xoa_mot_lich_su_xuat_in,
  xoa_tat_ca_lich_su_xuat_in,
  xuat_pdf_benh_an,
} from '../../utils/xuat_benh_an';
import TrangThaiBadge from '../../components/chung/TrangThaiBadge';
import KhungTaiTrang from '../../components/chung/KhungTaiTrang';

export default function ThongBaoBacSiPage() {
  const [tab_hien_tai, dat_tab_hien_tai] = useState('tat_ca'); // 'tat_ca' | 'lich_kham' | 'lich_su_in'
  const [ds_lich_kham, dat_ds_lich_kham] = useState([]);
  const [ds_benh_an, dat_ds_benh_an] = useState([]);
  const [ds_lich_su_in, dat_ds_lich_su_in] = useState(() => lay_lich_su_xuat_in());
  const [ca_kham_chi_tiet, dat_ca_kham_chi_tiet] = useState(null);
  const [dang_tai, dat_dang_tai] = useState(true);
  const { hien_thong_bao } = use_thong_bao();

  useEffect(() => {
    async function tai_du_lieu() {
      dat_dang_tai(true);
      try {
        const [res_lich, res_benh_an] = await Promise.all([
          lich_hen_api.lay_lich_bac_si(''),
          benh_an_api.lay_cua_bac_si(),
        ]);
        const ds_lich_moi = [...(res_lich.data || [])].sort((a, b) => {
          const ngay_a = `${String(a.workDate || '')}_${String(a.startTime || '')}`;
          const ngay_b = `${String(b.workDate || '')}_${String(b.startTime || '')}`;
          if (ngay_b !== ngay_a) return ngay_b.localeCompare(ngay_a);
          return (b.appointmentId || 0) - (a.appointmentId || 0);
        });
        dat_ds_lich_kham(ds_lich_moi);
        dat_ds_benh_an(res_benh_an.data || []);
        danh_dau_da_xem_thong_bao_bs(ds_lich_moi, lay_lich_su_xuat_in());
      } catch (loi) {
        hien_thong_bao(loi.message, 'error');
      } finally {
        dat_dang_tai(false);
      }
    }
    tai_du_lieu();
  }, [hien_thong_bao]);

  useEffect(() => {
    function cap_nhat_lich_su() {
      dat_ds_lich_su_in(lay_lich_su_xuat_in());
    }
    window.addEventListener('cap_nhat_thong_bao_bs', cap_nhat_lich_su);
    return () => window.removeEventListener('cap_nhat_thong_bao_bs', cap_nhat_lich_su);
  }, []);

  function lay_mo_ta_thong_bao_lich(trang_thai) {
    if (trang_thai === 'Confirmed') return 'Lịch khám mới đã xác nhận';
    if (trang_thai === 'CheckedIn') return 'Bệnh nhân đã được xác nhận Đã khám';
    if (trang_thai === 'Completed') return 'Đã khám và lưu bệnh án';
    if (trang_thai === 'Cancelled') return 'Lịch hẹn khám đã bị hủy';
    return 'Thông báo lịch khám bệnh';
  }

  function tim_benh_an_theo_lich(lh) {
    if (!lh) return null;
    return (
      ds_benh_an.find(
        (ba) =>
          ba.appointmentId === lh.appointmentId ||
          (ba.appointmentCode && ba.appointmentCode === lh.appointmentCode)
      ) || null
    );
  }

  function xu_ly_xoa_tat_ca_lich_su() {
    xoa_tat_ca_lich_su_xuat_in();
    hien_thong_bao('Đã xóa toàn bộ lịch sử xuất PDF và in bệnh án.');
  }

  const benh_an_chi_tiet = ca_kham_chi_tiet ? tim_benh_an_theo_lich(ca_kham_chi_tiet) : null;

  if (dang_tai) return <KhungTaiTrang />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-sky-950 flex items-center gap-2.5">
            <Bell className="w-6 h-6 text-sky-600" />
            Thông báo của bác sĩ
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Theo dõi thông báo lịch khám bệnh và lịch sử xuất PDF / in hồ sơ bệnh án
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => dat_tab_hien_tai('tat_ca')}
            className={`px-4 py-2 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
              tab_hien_tai === 'tat_ca'
                ? 'bg-emerald-500 text-white border-emerald-500 shadow-xs'
                : 'bg-white text-slate-700 border-sky-200 hover:bg-sky-50'
            }`}
          >
            Tất cả ({ds_lich_kham.length + ds_lich_su_in.length})
          </button>
          <button
            type="button"
            onClick={() => dat_tab_hien_tai('lich_kham')}
            className={`px-4 py-2 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
              tab_hien_tai === 'lich_kham'
                ? 'bg-emerald-500 text-white border-emerald-500 shadow-xs'
                : 'bg-white text-slate-700 border-sky-200 hover:bg-sky-50'
            }`}
          >
            Thông báo lịch khám ({ds_lich_kham.length})
          </button>
          <button
            type="button"
            onClick={() => dat_tab_hien_tai('lich_su_in')}
            className={`px-4 py-2 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
              tab_hien_tai === 'lich_su_in'
                ? 'bg-emerald-500 text-white border-emerald-500 shadow-xs'
                : 'bg-white text-slate-700 border-sky-200 hover:bg-sky-50'
            }`}
          >
            Lịch sử xuất PDF & In bệnh án ({ds_lich_su_in.length})
          </button>
        </div>
      </div>

      {/* PHẦN 1: THÔNG BÁO LỊCH KHÁM BỆNH */}
      {(tab_hien_tai === 'tat_ca' || tab_hien_tai === 'lich_kham') && (
        <div className="bg-white rounded-[20px] border border-sky-200 p-5 shadow-[0_8px_22px_rgba(2,132,199,0.08)] space-y-4">
          <div className="flex items-center justify-between border-b border-sky-100 pb-3">
            <h2 className="text-base font-bold text-sky-950 flex items-center gap-2">
              <CalendarClock className="w-5 h-5 text-sky-600" />
              Thông báo lịch khám bệnh ({ds_lich_kham.length})
            </h2>
          </div>

          {ds_lich_kham.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500">
              Hiện chưa có thông báo lịch khám bệnh nào.
            </div>
          ) : (
            <div className="divide-y divide-sky-100">
              {ds_lich_kham.map((lh) => (
                <div
                  key={lh.appointmentId}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-sky-700 bg-sky-50 px-2.5 py-0.5 rounded-full border border-sky-200">
                        {lh.appointmentCode}
                      </span>
                      <span className="text-sm font-bold text-sky-950">
                        {lay_mo_ta_thong_bao_lich(lh.status)}
                      </span>
                      <TrangThaiBadge trang_thai={lh.status} />
                    </div>
                    <p className="text-sm text-slate-700 flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-sky-500" />
                      Bệnh nhân: <strong>{lh.patientName}</strong>{' '}
                      {lh.patientPhone ? `(${lh.patientPhone})` : ''}
                    </p>
                    <p className="text-xs text-slate-500">
                      Ngày khám: <strong className="text-slate-700">{dinh_dang_ngay(lh.workDate)}</strong> | Khung giờ:{' '}
                      <strong className="text-slate-700">
                        {dinh_dang_gio(lh.startTime)} - {dinh_dang_gio(lh.endTime)}
                      </strong>
                      {lh.symptom ? ` | Triệu chứng: ${lh.symptom}` : ''}
                    </p>
                  </div>

                  <div className="shrink-0">
                    <button
                      type="button"
                      onClick={() => dat_ca_kham_chi_tiet(lh)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-sky-200 bg-white text-xs font-semibold text-sky-700 hover:bg-sky-50 transition-colors cursor-pointer"
                    >
                      Chi tiết ca khám
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* PHẦN 2: LỊCH SỬ XUẤT PDF VÀ IN BỆNH ÁN */}
      {(tab_hien_tai === 'tat_ca' || tab_hien_tai === 'lich_su_in') && (
        <div className="bg-white rounded-[20px] border border-sky-200 p-5 shadow-[0_8px_22px_rgba(2,132,199,0.08)] space-y-4">
          <div className="flex items-center justify-between border-b border-sky-100 pb-3">
            <h2 className="text-base font-bold text-sky-950 flex items-center gap-2">
              <Printer className="w-5 h-5 text-sky-600" />
              Lịch sử xuất PDF và in bệnh án ({ds_lich_su_in.length})
            </h2>
            {ds_lich_su_in.length > 0 && (
              <button
                type="button"
                onClick={xu_ly_xoa_tat_ca_lich_su}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-rose-200 bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Xóa tất cả lịch sử
              </button>
            )}
          </div>

          {ds_lich_su_in.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500">
              Chưa có lịch sử xuất PDF hoặc in bệnh án nào. Khi bác sĩ bấm &ldquo;In bệnh án&rdquo; hoặc &ldquo;Xuất PDF&rdquo; tại trang Hồ sơ bệnh án, lịch sử sẽ được ghi nhận tại đây.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {ds_lich_su_in.map((item) => (
                <div
                  key={item.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {item.loai === 'XUAT_PDF' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-bold bg-sky-100 text-sky-800 border border-sky-200">
                          <FileDown className="w-3.5 h-3.5" />
                          Xuất PDF
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-bold bg-slate-100 text-slate-800 border border-slate-300">
                          <Printer className="w-3.5 h-3.5" />
                          In bệnh án
                        </span>
                      )}
                      <span className="font-mono text-xs font-bold text-sky-700">
                        {item.appointmentCode}
                      </span>
                      <span className="text-sm font-semibold text-slate-900">
                        Bệnh nhân: {item.patientName}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600">
                      Chẩn đoán: <strong className="text-slate-800">{item.diagnosis || 'Không có'}</strong>
                      {item.workDate ? ` | Ngày khám: ${dinh_dang_ngay(item.workDate)}` : ''}
                    </p>

                    <p className="text-xs text-slate-500">
                      Thời gian thực hiện: <strong className="text-slate-700">{dinh_dang_ngay_gio(item.thoi_gian)}</strong>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {item.loai === 'XUAT_PDF' ? (
                      <button
                        type="button"
                        onClick={() => xuat_pdf_benh_an(item)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700"
                      >
                        <FileDown className="w-3.5 h-3.5" />
                        Xuất lại PDF
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => in_benh_an(item)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        In lại
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => xoa_mot_lich_su_xuat_in(item.id)}
                      title="Xóa dòng lịch sử này"
                      className="p-1.5 border border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-200"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODAL CHI TIẾT CA KHÁM DẠNG TEXTBOX */}
      {ca_kham_chi_tiet && (
        <div className="fixed inset-0 z-50 bg-sky-950/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-[24px] border border-sky-200 shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-sky-100 pb-3">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-sky-600" />
                <h3 className="text-lg font-bold text-sky-950">
                  Chi tiết ca khám – {ca_kham_chi_tiet.appointmentCode}
                </h3>
                <TrangThaiBadge trang_thai={ca_kham_chi_tiet.status} />
              </div>
              <button
                type="button"
                onClick={() => dat_ca_kham_chi_tiet(null)}
                className="p-1.5 rounded-full text-slate-400 hover:text-sky-700 hover:bg-sky-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Họ và tên bệnh nhân
                </label>
                <input
                  type="text"
                  readOnly
                  value={ca_kham_chi_tiet.patientName || ''}
                  className="w-full px-3 py-2 border border-slate-300 bg-slate-50 text-sm text-slate-900 font-medium focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Số điện thoại / Liên hệ
                </label>
                <input
                  type="text"
                  readOnly
                  value={ca_kham_chi_tiet.patientPhone || ca_kham_chi_tiet.patientEmail || 'Chưa cập nhật'}
                  className="w-full px-3 py-2 border border-slate-300 bg-slate-50 text-sm text-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Ngày giờ khám
                </label>
                <input
                  type="text"
                  readOnly
                  value={`${dinh_dang_ngay(ca_kham_chi_tiet.workDate)} | ${dinh_dang_gio(ca_kham_chi_tiet.startTime)} - ${dinh_dang_gio(ca_kham_chi_tiet.endTime)}`}
                  className="w-full px-3 py-2 border border-slate-300 bg-slate-50 text-sm text-slate-900 font-medium focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Bác sĩ phụ trách / Chuyên khoa
                </label>
                <input
                  type="text"
                  readOnly
                  value={`${ca_kham_chi_tiet.doctorName || 'Bác sĩ'}${ca_kham_chi_tiet.specialtyName ? ` – ${ca_kham_chi_tiet.specialtyName}` : ''}`}
                  className="w-full px-3 py-2 border border-slate-300 bg-slate-50 text-sm text-slate-900 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Triệu chứng ban đầu
              </label>
              <input
                type="text"
                readOnly
                value={ca_kham_chi_tiet.symptom || 'Không ghi nhận triệu chứng ban đầu'}
                className="w-full px-3 py-2 border border-slate-300 bg-slate-50 text-sm text-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Chẩn đoán
              </label>
              <textarea
                rows={2}
                readOnly
                value={
                  benh_an_chi_tiet
                    ? benh_an_chi_tiet.diagnosis
                    : 'Chưa cập nhật chẩn đoán (ca khám chưa lập bệnh án)'
                }
                className="w-full px-3 py-2 border border-slate-300 bg-slate-50 text-sm text-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Toa thuốc / Đơn thuốc
              </label>
              <textarea
                rows={3}
                readOnly
                value={
                  benh_an_chi_tiet
                    ? benh_an_chi_tiet.prescription || 'Không kê toa thuốc'
                    : 'Chưa cập nhật toa thuốc'
                }
                className="w-full px-3 py-2 border border-slate-300 bg-slate-50 text-sm text-slate-900 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Lời dặn / Ghi chú của bác sĩ
                </label>
                <input
                  type="text"
                  readOnly
                  value={
                    benh_an_chi_tiet
                      ? benh_an_chi_tiet.notes || 'Không có ghi chú'
                      : 'Chưa có lời dặn'
                  }
                  className="w-full px-3 py-2 border border-slate-300 bg-slate-50 text-sm text-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Ngày tái khám dự kiến
                </label>
                <input
                  type="text"
                  readOnly
                  value={
                    benh_an_chi_tiet?.followUpDate
                      ? dinh_dang_ngay(benh_an_chi_tiet.followUpDate)
                      : 'Không hẹn tái khám'
                  }
                  className="w-full px-3 py-2 border border-slate-300 bg-slate-50 text-sm text-slate-900 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-slate-200">
              {benh_an_chi_tiet && (
                <>
                  <button
                    type="button"
                    onClick={() => in_benh_an(benh_an_chi_tiet)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    In bệnh án
                  </button>
                  <button
                    type="button"
                    onClick={() => xuat_pdf_benh_an(benh_an_chi_tiet)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    Xuất PDF
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => dat_ca_kham_chi_tiet(null)}
                className="px-4 py-2 border border-slate-300 bg-slate-100 text-slate-800 text-xs font-semibold hover:bg-slate-200"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
