import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { chuyen_khoa_api } from '../../services/chuyen_khoa_api';
import { use_thong_bao } from '../../hooks/use_thong_bao';
import KhungTaiTrang from '../../components/chung/KhungTaiTrang';

export default function QuanLyChuyenKhoaPage() {
  const [danh_sach, dat_danh_sach] = useState([]);
  const [dang_tai, dat_dang_tai] = useState(true);
  const [ten_chuyen_khoa, dat_ten_chuyen_khoa] = useState('');
  const [mo_ta, dat_mo_ta] = useState('');
  const [dang_sua_id, dat_dang_sua_id] = useState(null);
  const { hien_thong_bao } = use_thong_bao();

  async function tai_danh_sach() {
    dat_dang_tai(true);
    try {
      const res = await chuyen_khoa_api.lay_danh_sach(true);
      dat_danh_sach(res.data || []);
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    } finally {
      dat_dang_tai(false);
    }
  }

  useEffect(() => {
    tai_danh_sach();
  }, []);

  async function xu_ly_luu(su_kien) {
    su_kien.preventDefault();
    try {
      const du_lieu = { specialtyName: ten_chuyen_khoa.trim(), description: mo_ta.trim() || null, isActive: true };
      if (dang_sua_id) {
        await chuyen_khoa_api.cap_nhat(dang_sua_id, du_lieu);
        hien_thong_bao('Cập nhật chuyên khoa thành công!');
      } else {
        await chuyen_khoa_api.tao_moi(du_lieu);
        hien_thong_bao('Thêm chuyên khoa thành công!');
      }
      dat_ten_chuyen_khoa('');
      dat_mo_ta('');
      dat_dang_sua_id(null);
      tai_danh_sach();
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    }
  }

  async function xu_ly_xoa(ma_id) {
    if (!window.confirm('Xác nhận xóa / ngừng kích hoạt chuyên khoa này?')) return;
    try {
      await chuyen_khoa_api.xoa(ma_id);
      hien_thong_bao('Đã xử lý chuyên khoa.');
      tai_danh_sach();
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-sky-950">Quản lý chuyên khoa</h1>

      <form
        onSubmit={xu_ly_luu}
        className="bg-white rounded-[20px] border border-sky-200 p-5 shadow-[0_8px_22px_rgba(2,132,199,0.08)] grid sm:grid-cols-3 gap-4 items-end"
      >
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Tên chuyên khoa *</label>
          <input
            type="text"
            required
            value={ten_chuyen_khoa}
            onChange={(e) => dat_ten_chuyen_khoa(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl border border-sky-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Mô tả</label>
          <input
            type="text"
            value={mo_ta}
            onChange={(e) => dat_mo_ta(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl border border-sky-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>
        <div className="flex gap-2">
          <button
            type="submit"
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {dang_sua_id ? 'Cập nhật' : 'Thêm mới'}
          </button>
          {dang_sua_id && (
            <button
              type="button"
              onClick={() => {
                dat_dang_sua_id(null);
                dat_ten_chuyen_khoa('');
                dat_mo_ta('');
              }}
              className="px-4 py-2.5 rounded-full border border-sky-200 text-sky-700 text-sm font-semibold hover:bg-sky-50 cursor-pointer"
            >
              Hủy
            </button>
          )}
        </div>
      </form>

      {dang_tai ? (
        <KhungTaiTrang />
      ) : (
        <div className="bg-white rounded-[20px] border border-sky-200 overflow-hidden shadow-[0_8px_22px_rgba(2,132,199,0.08)]">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
            <thead className="bg-sky-50/80 text-sky-900 border-b border-sky-200">
              <tr>
                <th className="px-4 py-3">Chuyên khoa</th>
                <th className="px-4 py-3">Mô tả</th>
                <th className="px-4 py-3">Bác sĩ</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {danh_sach.map((ck) => (
                <tr key={ck.specialtyId}>
                  <td className="px-4 py-3 font-semibold text-slate-900">{ck.specialtyName}</td>
                  <td className="px-4 py-3 text-slate-600">{ck.description}</td>
                  <td className="px-4 py-3">{ck.doctorCount}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                        ck.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {ck.isActive ? 'Hoạt động' : 'Ngừng'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => {
                        dat_dang_sua_id(ck.specialtyId);
                        dat_ten_chuyen_khoa(ck.specialtyName);
                        dat_mo_ta(ck.description || '');
                      }}
                      className="text-sky-600 hover:text-sky-800"
                    >
                      <Pencil className="w-4 h-4 inline" />
                    </button>
                    <button
                      type="button"
                      onClick={() => xu_ly_xoa(ck.specialtyId)}
                      className="text-rose-600 hover:text-rose-800"
                    >
                      <Trash2 className="w-4 h-4 inline" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      )}
    </div>
  );
}
