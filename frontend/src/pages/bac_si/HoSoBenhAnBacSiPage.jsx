import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Calendar, Eye, FileDown, FileText, Printer, Search, User, X } from 'lucide-react';
import { benh_an_api } from '../../services/benh_an_api';
import { lich_hen_api } from '../../services/lich_hen_api';
import { use_thong_bao } from '../../hooks/use_thong_bao';
import { dinh_dang_gio, dinh_dang_ngay } from '../../utils/dinh_dang_ngay';
import { in_benh_an, xuat_pdf_benh_an } from '../../utils/xuat_benh_an';
import KhungTaiTrang from '../../components/chung/KhungTaiTrang';

export default function HoSoBenhAnBacSiPage() {
  const [tham_so_tim_kiem] = useSearchParams();
  const [danh_sach, dat_danh_sach] = useState([]);
  const [ds_lich_hen, dat_ds_lich_hen] = useState([]);
  const [tu_khoa, dat_tu_khoa] = useState(() => tham_so_tim_kiem.get('ma') || '');
  const [benh_an_chi_tiet, dat_benh_an_chi_tiet] = useState(null);
  const [dang_tai, dat_dang_tai] = useState(true);
  const { hien_thong_bao } = use_thong_bao();

  useEffect(() => {
    const ma_tu_url = tham_so_tim_kiem.get('ma');
    if (ma_tu_url) {
      dat_tu_khoa(ma_tu_url);
    }
  }, [tham_so_tim_kiem]);

  useEffect(() => {
    async function tai_benh_an() {
      dat_dang_tai(true);
      try {
        const [res_benh_an, res_lich_hen] = await Promise.all([
          benh_an_api.lay_cua_bac_si(),
          lich_hen_api.lay_lich_bac_si('').catch(() => ({ data: [] })),
        ]);
        dat_danh_sach(res_benh_an.data || []);
        dat_ds_lich_hen(res_lich_hen.data || []);
      } catch (loi) {
        hien_thong_bao(loi.message, 'error');
      } finally {
        dat_dang_tai(false);
      }
    }
    tai_benh_an();
  }, [hien_thong_bao]);

  const danh_sach_loc = tu_khoa.trim()
  ? danh_sach.filter((ba) => {
      const khoa = tu_khoa.trim().toLowerCase();
      return (
        ba.patientName?.toLowerCase().includes(khoa) ||
        ba.diagnosis?.toLowerCase().includes(khoa) ||
        ba.appointmentCode?.toLowerCase().includes(khoa)
      );
    })
  : danh_sach;

  const lich_hen_kem_theo = benh_an_chi_tiet
    ? ds_lich_hen.find(
        (lh) =>
          lh.appointmentId === benh_an_chi_tiet.appointmentId ||
          (lh.appointmentCode && lh.appointmentCode === benh_an_chi_tiet.appointmentCode)
      ) || null
    : null;

  if (dang_tai) return <KhungTaiTrang />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-extrabold text-sky-950 flex items-center gap-2.5">
          <FileText className="w-6 h-6 text-sky-600" />
          Hồ sơ bệnh án bệnh nhân
        </h1>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-sky-500 absolute left-3.5 top-3" />
          <input
            type="text"
            value={tu_khoa}
            onChange={(e) => dat_tu_khoa(e.target.value)}
            placeholder="Tìm tên bệnh nhân, chẩn đoán..."
            className="w-full pl-10 pr-3.5 py-2 rounded-xl border border-sky-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>
      </div>

      {danh_sach_loc.length === 0 ? (
        <div className="bg-white rounded-[20px] border border-sky-200 p-10 text-center text-slate-500 shadow-[0_8px_22px_rgba(2,132,199,0.08)]">
          {danh_sach.length === 0
            ? 'Chưa có hồ sơ bệnh án nào được lưu.'
            : 'Không tìm thấy hồ sơ bệnh án phù hợp.'}
        </div>
      ) : (
        <div className="space-y-4">
          {danh_sach_loc.map((ba) => (
            <div
              key={ba.medicalRecordId}
              className="bg-white rounded-[20px] border border-sky-200 p-5 shadow-[0_8px_22px_rgba(2,132,199,0.08)] space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-sky-100">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-sm font-bold text-sky-700">
                    {ba.appointmentCode}
                  </span>
                  <span className="inline-flex items-center gap-1 text-sm font-semibold text-sky-950">
                    <User className="w-4 h-4 text-sky-500" />
                    {ba.patientName}
                  </span>
                </div>
                <span className="text-sm text-slate-500 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-sky-500" />
                  Ngày khám: <strong className="text-sky-950">{dinh_dang_ngay(ba.workDate)}</strong>
                </span>
              </div>

              <div className="bg-sky-50/60 border border-sky-100 rounded-2xl p-4 space-y-1.5 text-sm text-slate-700">
                <p>
                  <strong className="text-sky-950">Chẩn đoán:</strong> {ba.diagnosis}
                </p>
                <p>
                  <strong className="text-sky-950">Đơn thuốc:</strong>{' '}
                  {ba.prescription || 'Không có'}
                </p>
                <p>
                  <strong className="text-sky-950">Lời dặn / Ghi chú:</strong>{' '}
                  {ba.notes || 'Không có'}
                </p>
                {ba.followUpDate && (
                  <p className="text-sky-700 font-medium">
                    <strong>Ngày tái khám dự kiến:</strong> {dinh_dang_ngay(ba.followUpDate)}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-sky-100">
                <button
                  type="button"
                  onClick={() => dat_benh_an_chi_tiet(ba)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-sky-200 bg-sky-50 text-sky-700 text-xs font-semibold hover:bg-sky-100 transition-colors cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Xem hồ sơ bệnh án
                </button>
                <button
                  type="button"
                  onClick={() => in_benh_an(ba)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-sky-200 text-slate-700 text-xs font-semibold hover:bg-sky-50 transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-sky-600" />
                  In bệnh án
                </button>
                <button
                  type="button"
                  onClick={() => xuat_pdf_benh_an(ba)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 transition-colors cursor-pointer"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  Xuất PDF
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODAL XEM CHI TIẾT HỒ SƠ BỆNH ÁN */}
      {benh_an_chi_tiet && (
        <div
          onClick={() => dat_benh_an_chi_tiet(null)}
          className="fixed inset-0 z-50 bg-sky-950/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-[24px] border border-sky-200 shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-sky-100 pb-3">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-sky-600" />
                <h3 className="text-lg font-bold text-sky-950">
                  Hồ sơ bệnh án – {benh_an_chi_tiet.appointmentCode}
                </h3>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-medium border border-emerald-200">
                  Đã khám
                </span>
              </div>
              <button
                type="button"
                aria-label="Đóng"
                onClick={() => dat_benh_an_chi_tiet(null)}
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
                  value={benh_an_chi_tiet.patientName || ''}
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
                  value={
                    lich_hen_kem_theo?.patientPhone ||
                    lich_hen_kem_theo?.patientEmail ||
                    'Chưa cập nhật'
                  }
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
                  value={
                    lich_hen_kem_theo
                      ? `${dinh_dang_ngay(lich_hen_kem_theo.workDate)} | ${dinh_dang_gio(lich_hen_kem_theo.startTime)} - ${dinh_dang_gio(lich_hen_kem_theo.endTime)}`
                      : dinh_dang_ngay(benh_an_chi_tiet.workDate)
                  }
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
                  value={`${benh_an_chi_tiet.doctorName || 'Bác sĩ'}${benh_an_chi_tiet.specialtyName ? ` – ${benh_an_chi_tiet.specialtyName}` : ''}`}
                  className="w-full px-3 py-2 border border-slate-300 bg-slate-50 text-sm text-slate-900 focus:outline-none"
                />
              </div>
            </div>

            {lich_hen_kem_theo?.symptom && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Triệu chứng / Lý do khám ban đầu
                </label>
                <input
                  type="text"
                  readOnly
                  value={lich_hen_kem_theo.symptom}
                  className="w-full px-3 py-2 border border-slate-300 bg-slate-50 text-sm text-slate-900 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Chẩn đoán
              </label>
              <textarea
                rows={2}
                readOnly
                value={benh_an_chi_tiet.diagnosis || 'Chưa cập nhật chẩn đoán'}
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
                value={benh_an_chi_tiet.prescription || 'Không kê toa thuốc'}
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
                  value={benh_an_chi_tiet.notes || 'Không có ghi chú'}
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
                    benh_an_chi_tiet.followUpDate
                      ? dinh_dang_ngay(benh_an_chi_tiet.followUpDate)
                      : 'Không hẹn tái khám'
                  }
                  className="w-full px-3 py-2 border border-slate-300 bg-slate-50 text-sm text-slate-900 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-sky-100">
              <button
                type="button"
                onClick={() => in_benh_an(benh_an_chi_tiet)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-sky-200 text-slate-700 text-xs font-semibold hover:bg-sky-50 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                In bệnh án
              </button>
              <button
                type="button"
                onClick={() => xuat_pdf_benh_an(benh_an_chi_tiet)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5" />
                Xuất PDF
              </button>
              <button
                type="button"
                onClick={() => dat_benh_an_chi_tiet(null)}
                className="px-4 py-2 rounded-full border border-sky-200 bg-white text-slate-700 text-xs font-semibold hover:bg-sky-50 cursor-pointer"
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
