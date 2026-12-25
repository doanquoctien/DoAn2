import { useEffect, useState } from 'react';
import { Clock, History, User, X } from 'lucide-react';
import { lich_hen_api } from '../../services/lich_hen_api';
import TrangThaiBadge from './TrangThaiBadge';

const NHAN_HANH_DONG = {
  DatLich: 'Đặt lịch khám',
  CheckInQR: 'Check-in mã QR',
  XacNhanTiepDon: 'Xác nhận tiếp đón',
  HuyCheckIn: 'Hoàn tác tiếp đón',
  DoiLich: 'Dời lịch khám',
  DieuPhoiAdmin: 'Admin điều phối ca',
  HoanTatKham: 'Hoàn tất khám & Lưu bệnh án',
  HuyLich: 'Bệnh nhân hủy lịch',
  HuyLichAdmin: 'Quản trị viên hủy lịch',
  TuDongNoShow: 'Tự động đánh dấu vắng mặt',
};

function dinh_dang_thoi_diem(chuoi_utc) {
  if (!chuoi_utc) return '';
  const d = new Date(chuoi_utc);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function ModalNhatKyLichHen({ lich_hen, khi_dong }) {
  const [danh_sach, dat_danh_sach] = useState([]);
  const [dang_tai, dat_dang_tai] = useState(true);
  const [loi, dat_loi] = useState('');

  useEffect(() => {
    if (!lich_hen) return;
    dat_dang_tai(true);
    dat_loi('');
    lich_hen_api
      .lay_nhat_ky(lich_hen.appointmentId)
      .then((res) => dat_danh_sach(res.data || []))
      .catch((err) => dat_loi(err.message || 'Không thể tải nhật ký lịch hẹn.'))
      .finally(() => dat_dang_tai(false));
  }, [lich_hen]);

  if (!lich_hen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-sky-950/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-[24px] border border-sky-200 shadow-2xl max-w-xl w-full max-h-[85vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-sky-100">
          <div className="flex items-center gap-2.5">
            <History className="w-5 h-5 text-sky-600" />
            <div>
              <h3 className="text-base font-bold text-sky-950">
                Nhật ký vòng đời — {lich_hen.appointmentCode}
              </h3>
              <p className="text-xs text-slate-500">
                {lich_hen.patientName} · {lich_hen.doctorName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={khi_dong}
            className="p-1.5 rounded-full text-slate-400 hover:text-sky-700 hover:bg-sky-50 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1">
          {dang_tai ? (
            <p className="text-sm text-slate-500 text-center py-8">Đang tải nhật ký...</p>
          ) : loi ? (
            <p className="text-sm text-rose-600 text-center py-8">{loi}</p>
          ) : danh_sach.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-8">
              Chưa có bản ghi lịch sử thay đổi cho lịch hẹn này (lịch hẹn cũ được tạo trước khi bật nhật ký).
            </p>
          ) : (
            <ol className="relative border-l-2 border-sky-200 ml-2.5 space-y-4">
              {danh_sach.map((muc) => (
                <li key={muc.auditLogId} className="ml-5">
                  <span className="absolute -left-[9px] mt-1.5 w-4 h-4 rounded-full bg-emerald-500 border-2 border-white shadow-xs" />
                  <div className="bg-sky-50/60 border border-sky-200 rounded-2xl p-3 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-sky-950">
                        {NHAN_HANH_DONG[muc.action] || muc.action}
                      </span>
                      <TrangThaiBadge trang_thai={muc.newStatus} />
                    </div>
                    {muc.description && (
                      <p className="text-xs text-slate-700 leading-relaxed">{muc.description}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 pt-1">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {dinh_dang_thoi_diem(muc.createdAt)}
                      </span>
                      {muc.performedByName && (
                        <span className="inline-flex items-center gap-1">
                          <User className="w-3 h-3" />
                          {muc.performedByName}
                        </span>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>

        <div className="px-5 py-3 border-t border-sky-100 flex justify-end bg-sky-50/50">
          <button
            type="button"
            onClick={khi_dong}
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
