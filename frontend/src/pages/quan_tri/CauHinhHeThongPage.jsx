import { useCallback, useEffect, useState } from 'react';
import { Play, RefreshCw, Save, Settings } from 'lucide-react';
import { cau_hinh_api } from '../../services/cau_hinh_api';
import { thong_ke_api } from '../../services/thong_ke_api';
import { use_thong_bao } from '../../hooks/use_thong_bao';
import { dinh_dang_ngay_gio } from '../../utils/dinh_dang_ngay';
import KhungTaiTrang from '../../components/chung/KhungTaiTrang';

function lam_sach_mo_ta(mo_ta) {
  return (mo_ta || '').replace(/\s*\(?UC-\d+[a-z]?\)?/gi, '').trim();
}

export default function CauHinhHeThongPage() {
  const [ds_cau_hinh, dat_ds_cau_hinh] = useState([]);
  const [ban_sua, dat_ban_sua] = useState({});
  const [dang_tai, dat_dang_tai] = useState(true);
  const [khoa_dang_luu, dat_khoa_dang_luu] = useState('');

  const [dang_chay_job, dat_dang_chay_job] = useState(false);
  const [ket_qua_job, dat_ket_qua_job] = useState(null);

  const { hien_thong_bao } = use_thong_bao();

  const tai_cau_hinh = useCallback(async () => {
    dat_dang_tai(true);
    try {
      const res = await cau_hinh_api.lay_tat_ca();
      const items = res.data || [];
      dat_ds_cau_hinh(items);
      const map_moi = {};
      items.forEach((c) => {
        map_moi[c.configKey] = {
          configValue: c.configValue || '',
          description: lam_sach_mo_ta(c.description),
        };
      });
      dat_ban_sua(map_moi);
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    } finally {
      dat_dang_tai(false);
    }
  }, [hien_thong_bao]);

  useEffect(() => {
    tai_cau_hinh();
  }, [tai_cau_hinh]);

  function cap_nhat_o(khoa, truong, gia_tri) {
    dat_ban_sua((cu) => ({
      ...cu,
      [khoa]: {
        ...(cu[khoa] || { configValue: '', description: '' }),
        [truong]: gia_tri,
      },
    }));
  }

  async function xu_ly_luu(khoa) {
    const du_lieu = ban_sua[khoa];
    if (!du_lieu || !String(du_lieu.configValue).trim()) {
      hien_thong_bao('Giá trị tham số không được để trống.', 'error');
      return;
    }

    dat_khoa_dang_luu(khoa);
    try {
      const res = await cau_hinh_api.cap_nhat(khoa, {
        configValue: String(du_lieu.configValue).trim(),
        description: du_lieu.description?.trim() || null,
      });
      hien_thong_bao(res.message || `Đã cập nhật tham số ${khoa}.`);
      await tai_cau_hinh();
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    } finally {
      dat_khoa_dang_luu('');
    }
  }

  async function xu_ly_chay_bo_dinh_thoi() {
    dat_dang_chay_job(true);
    try {
      const res = await thong_ke_api.chay_bo_dinh_thoi();
      dat_ket_qua_job(res.data || null);
      hien_thong_bao(res.message || 'Đã chạy 1 chu kỳ Bộ định thời hệ thống.');
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    } finally {
      dat_dang_chay_job(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-sky-950 flex items-center gap-2">
            <Settings className="w-6 h-6 text-sky-600" />
            Cấu hình quy tắc nghiệp vụ & Bộ định thời
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Quản lý các tham số quy tắc nghiệp vụ và kích hoạt kiểm tra tự động của hệ thống
          </p>
        </div>
        <button
          type="button"
          onClick={tai_cau_hinh}
          className="px-4 py-2 rounded-full border border-sky-200 bg-white text-sky-700 text-xs font-semibold hover:bg-sky-50 flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          Làm mới
        </button>
      </div>

      <div className="bg-sky-50/90 border border-sky-200 p-5 space-y-3 rounded-[20px] shadow-[0_8px_22px_rgba(2,132,199,0.08)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-sky-950 text-base">Bộ định thời hệ thống (Tác vụ tự động)</h2>
            <p className="text-xs text-sky-800 mt-0.5">
              Tự động xử lý: (1) Hủy lịch tái khám Pending quá hạn xác nhận · (2) Hủy hóa đơn online quá hạn thanh toán · (3) Đánh dấu vắng mặt (NoShow) · (4) Gửi email nhắc lịch · (5) Đóng lịch CheckedIn quá cuối ngày sang Expired & cảnh báo bác sĩ.
            </p>
          </div>
          <button
            type="button"
            disabled={dang_chay_job}
            onClick={xu_ly_chay_bo_dinh_thoi}
            className="px-5 py-2.5 rounded-full bg-emerald-500 text-white text-xs font-semibold hover:bg-emerald-600 disabled:opacity-50 flex items-center gap-1.5 shrink-0 shadow-xs cursor-pointer"
          >
            <Play className="w-4 h-4" />
            {dang_chay_job ? 'Đang chạy chu kỳ...' : 'Chạy 1 chu kỳ Bộ định thời ngay'}
          </button>
        </div>

        {ket_qua_job && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-2 text-xs">
            <div className="bg-white border border-sky-200 p-3 rounded-2xl">
              <p className="text-slate-500">Hủy quá hạn</p>
              <p className="text-lg font-extrabold text-sky-950">{ket_qua_job.cancelledOverdue ?? 0}</p>
            </div>
            <div className="bg-white border border-sky-200 p-3 rounded-2xl">
              <p className="text-slate-500">Đánh dấu NoShow</p>
              <p className="text-lg font-extrabold text-sky-950">{ket_qua_job.markedNoShow ?? 0}</p>
            </div>
            <div className="bg-white border border-sky-200 p-3 rounded-2xl">
              <p className="text-slate-500">Email nhắc lịch</p>
              <p className="text-lg font-extrabold text-sky-950">{ket_qua_job.remindersSent ?? 0}</p>
            </div>
            <div className="bg-white border border-sky-200 p-3 rounded-2xl">
              <p className="text-slate-500">Email nhắc tái khám</p>
              <p className="text-lg font-extrabold text-sky-950">{ket_qua_job.followUpRemindersSent ?? 0}</p>
            </div>
            <div className="bg-white border border-sky-200 p-3 rounded-2xl">
              <p className="text-slate-500">Đóng sang Expired</p>
              <p className="text-lg font-extrabold text-sky-950">{ket_qua_job.closedExpired ?? 0}</p>
            </div>
          </div>
        )}
      </div>

      {dang_tai ? (
        <KhungTaiTrang />
      ) : (
        <div className="bg-white border border-sky-200 shadow-[0_8px_22px_rgba(2,132,199,0.08)] overflow-hidden rounded-[20px]">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
            <thead className="bg-sky-50/80 text-sky-900 text-xs uppercase border-b border-sky-200">
              <tr>
                <th className="px-4 py-3">Mã quy tắc</th>
                <th className="px-4 py-3">Giá trị</th>
                <th className="px-4 py-3">Mô tả nghiệp vụ</th>
                <th className="px-4 py-3">Cập nhật lần cuối</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-100">
              {ds_cau_hinh.map((c) => {
                const gia_tri_hien_tai = ban_sua[c.configKey] || {
                  configValue: c.configValue,
                  description: lam_sach_mo_ta(c.description),
                };
                return (
                  <tr key={c.configKey}>
                    <td className="px-4 py-3 font-mono font-bold text-sky-700 whitespace-nowrap">
                      {c.configKey}
                    </td>
                    <td className="px-4 py-3 w-36">
                      <input
                        type="text"
                        value={gia_tri_hien_tai.configValue}
                        onChange={(e) => cap_nhat_o(c.configKey, 'configValue', e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-xl border border-sky-200 text-sm font-semibold"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="text"
                        value={gia_tri_hien_tai.description}
                        onChange={(e) => cap_nhat_o(c.configKey, 'description', e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-xl border border-sky-200 text-xs text-slate-700"
                      />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                      {dinh_dang_ngay_gio(c.updatedAt)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        disabled={khoa_dang_luu === c.configKey}
                        onClick={() => xu_ly_luu(c.configKey)}
                        className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 disabled:opacity-50 cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        {khoa_dang_luu === c.configKey ? 'Đang lưu...' : 'Lưu'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        </div>
      )}
    </div>
  );
}
