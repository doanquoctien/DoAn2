import { useEffect, useMemo, useState } from 'react';
import { Calendar, Download, Eye, FileText, Search, Stethoscope, Users, X } from 'lucide-react';
import { benh_an_api } from '../../services/benh_an_api';
import { lich_hen_api } from '../../services/lich_hen_api';
import { use_thong_bao } from '../../hooks/use_thong_bao';
import { dinh_dang_gio, dinh_dang_ngay } from '../../utils/dinh_dang_ngay';
import KhungTaiTrang from '../../components/chung/KhungTaiTrang';

export default function HoSoBenhAnPage() {
  const [danh_sach, dat_danh_sach] = useState([]);
  const [ds_lich_hen, dat_ds_lich_hen] = useState([]);
  const [tu_khoa, dat_tu_khoa] = useState('');
  const [bo_loc_nguoi_kham, dat_bo_loc_nguoi_kham] = useState('all');
  const [benh_an_chi_tiet, dat_benh_an_chi_tiet] = useState(null);
  const [dang_tai, dat_dang_tai] = useState(true);
  const { hien_thong_bao } = use_thong_bao();

  useEffect(() => {
    async function tai_du_lieu() {
      dat_dang_tai(true);
      try {
        const [res_benh_an, res_lich_hen] = await Promise.all([
          benh_an_api.lay_cua_toi(),
          lich_hen_api.lay_lich_su_cua_toi(),
        ]);
        dat_danh_sach(res_benh_an.data || []);
        dat_ds_lich_hen(res_lich_hen.data || []);
      } catch (loi) {
        hien_thong_bao(loi.message, 'error');
      } finally {
        dat_dang_tai(false);
      }
    }
    tai_du_lieu();
  }, [hien_thong_bao]);

  const danh_sach_nguoi_kham = useMemo(() => {
    const map_nt = new Map();
    danh_sach.forEach((ba) => {
      if (ba.familyMemberId && ba.familyMemberName) {
        map_nt.set(String(ba.familyMemberId), `${ba.familyMemberName} (${ba.familyMemberRelationship || 'Người thân'})`);
      }
    });
    return Array.from(map_nt.entries());
  }, [danh_sach]);

  const danh_sach_loc = danh_sach.filter((ba) => {
    if (bo_loc_nguoi_kham === 'self' && ba.familyMemberId) return false;
    if (bo_loc_nguoi_kham !== 'all' && bo_loc_nguoi_kham !== 'self' && String(ba.familyMemberId) !== bo_loc_nguoi_kham) {
      return false;
    }
    if (!tu_khoa.trim()) return true;
    const khoa = tu_khoa.trim().toLowerCase();
    return (
      ba.diagnosis?.toLowerCase().includes(khoa) ||
      ba.doctorName?.toLowerCase().includes(khoa) ||
      ba.specialtyName?.toLowerCase().includes(khoa) ||
      ba.appointmentCode?.toLowerCase().includes(khoa) ||
      ba.familyMemberName?.toLowerCase().includes(khoa)
    );
  });

  const lich_hen_kem_theo = benh_an_chi_tiet
    ? ds_lich_hen.find(
        (lh) =>
          lh.appointmentId === benh_an_chi_tiet.appointmentId ||
          lh.appointmentCode === benh_an_chi_tiet.appointmentCode
      ) || null
    : null;

  async function xu_ly_tai_pdf(ba) {
    try {
      const du_lieu_blob = await benh_an_api.tai_pdf_blob(ba.appointmentId);
      const url = window.URL.createObjectURL(du_lieu_blob);
      const the_tai = document.createElement('a');
      the_tai.href = url;
      the_tai.download = `BenhAn_${ba.appointmentCode || ba.appointmentId}.pdf`;
      document.body.appendChild(the_tai);
      the_tai.click();
      the_tai.remove();
      window.URL.revokeObjectURL(url);
    } catch (loi) {
      hien_thong_bao(loi.message || 'Không thể tải bệnh án PDF.', 'error');
    }
  }

  if (dang_tai) return <KhungTaiTrang />;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-sky-950 flex items-center gap-2.5">
            <FileText className="w-6 h-6 text-sky-600" />
            Hồ sơ bệnh án của tôi
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Tra cứu chẩn đoán, đơn thuốc và lịch tái khám sau các lần khám bệnh
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-sky-500 absolute left-3.5 top-3" />
          <input
            type="text"
            value={tu_khoa}
            onChange={(e) => dat_tu_khoa(e.target.value)}
            placeholder="Tìm chẩn đoán, bác sĩ..."
            className="w-full pl-10 pr-3.5 py-2 rounded-xl border border-sky-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>
      </div>

      {danh_sach_nguoi_kham.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => dat_bo_loc_nguoi_kham('all')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${
              bo_loc_nguoi_kham === 'all'
                ? 'bg-emerald-500 text-white border-emerald-500'
                : 'bg-white text-slate-600 border-sky-200 hover:bg-sky-50'
            }`}
          >
            Tất cả
          </button>
          <button
            type="button"
            onClick={() => dat_bo_loc_nguoi_kham('self')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${
              bo_loc_nguoi_kham === 'self'
                ? 'bg-emerald-500 text-white border-emerald-500'
                : 'bg-white text-slate-600 border-sky-200 hover:bg-sky-50'
            }`}
          >
            Bản thân
          </button>
          {danh_sach_nguoi_kham.map(([id_nt, nhan]) => (
            <button
              key={id_nt}
              type="button"
              onClick={() => dat_bo_loc_nguoi_kham(id_nt)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${
                bo_loc_nguoi_kham === id_nt
                  ? 'bg-emerald-500 text-white border-emerald-500'
                  : 'bg-white text-slate-600 border-sky-200 hover:bg-sky-50'
              }`}
            >
              {nhan}
            </button>
          ))}
        </div>
      )}

      {danh_sach_loc.length === 0 ? (
        <div className="bg-white rounded-[20px] border border-sky-200 p-10 text-center text-slate-500 shadow-[0_8px_22px_rgba(2,132,199,0.08)]">
          {danh_sach.length === 0
            ? 'Bạn chưa có hồ sơ bệnh án nào.'
            : 'Không tìm thấy hồ sơ bệnh án phù hợp.'}
        </div>
      ) : (
        <div className="space-y-4">
          {danh_sach_loc.map((ba) => (
            <div
              key={ba.medicalRecordId}
              className="bg-white rounded-[20px] border border-sky-200 p-6 shadow-[0_8px_22px_rgba(2,132,199,0.08)] space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-sky-100">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-sm font-bold text-sky-700">
                    {ba.appointmentCode}
                  </span>
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-medium">
                    Đã khám
                  </span>
                  {ba.familyMemberName && (
                    <span className="inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full bg-purple-50 border border-purple-200 text-purple-800 font-semibold">
                      <Users className="w-3 h-3" />
                      {ba.familyMemberName} ({ba.familyMemberRelationship})
                    </span>
                  )}
                </div>
                <span className="text-sm text-slate-500 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-sky-500" />
                  Ngày khám: <strong className="text-sky-950">{dinh_dang_ngay(ba.workDate)}</strong>
                </span>
              </div>

              <p className="text-sm font-semibold text-sky-950 flex items-center gap-1.5">
                <Stethoscope className="w-4 h-4 text-sky-600" />
                {ba.doctorName} – {ba.specialtyName}
              </p>

              <div className="bg-sky-50/60 border border-sky-100 rounded-2xl p-4 space-y-2 text-sm text-slate-700">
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
                  onClick={() => xu_ly_tai_pdf(ba)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Tải Bệnh án PDF
                </button>
                <button
                  type="button"
                  onClick={() => dat_benh_an_chi_tiet(ba)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 transition-colors cursor-pointer shadow-2xs"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Xem chi tiết
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODAL XEM CHI TIẾT BỆNH ÁN */}
      {benh_an_chi_tiet && (
        <div className="fixed inset-0 z-50 bg-sky-950/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-[24px] border border-sky-200 shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-sky-100 pb-3">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-sky-600" />
                <h3 className="text-lg font-bold text-sky-950">
                  Chi tiết bệnh án – {benh_an_chi_tiet.appointmentCode}
                </h3>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-medium border border-emerald-200">
                  Đã khám
                </span>
              </div>
              <button
                type="button"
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
                  value={
                    benh_an_chi_tiet.familyMemberName
                      ? `${benh_an_chi_tiet.familyMemberName} (${benh_an_chi_tiet.familyMemberRelationship})`
                      : benh_an_chi_tiet.patientName || ''
                  }
                  className="w-full px-3 py-2 border border-slate-300 bg-slate-50 text-sm text-slate-900 font-medium focus:outline-none"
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
                  value={`${benh_an_chi_tiet.doctorName || ''}${benh_an_chi_tiet.specialtyName ? ` – ${benh_an_chi_tiet.specialtyName}` : ''}`}
                  className="w-full px-3 py-2 border border-slate-300 bg-slate-50 text-sm text-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Phòng khám
                </label>
                <input
                  type="text"
                  readOnly
                  value={lich_hen_kem_theo?.clinicRoom || 'P.101'}
                  className="w-full px-3 py-2 border border-slate-300 bg-slate-50 text-sm text-slate-900 focus:outline-none"
                />
              </div>
            </div>

            {lich_hen_kem_theo?.symptom && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Triệu chứng / Ghi chú ban đầu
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

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-sky-100">
              <button
                type="button"
                onClick={() => xu_ly_tai_pdf(benh_an_chi_tiet)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Tải Bệnh án PDF (Server)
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
