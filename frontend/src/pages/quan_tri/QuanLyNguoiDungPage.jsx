import { useCallback, useEffect, useState } from 'react';
import { Lock, Plus, Unlock, X } from 'lucide-react';
import { nguoi_dung_api } from '../../services/nguoi_dung_api';
import { chuyen_khoa_api } from '../../services/chuyen_khoa_api';
import { use_xac_thuc } from '../../hooks/use_xac_thuc';
import { use_thong_bao } from '../../hooks/use_thong_bao';
import KhungTaiTrang from '../../components/chung/KhungTaiTrang';

export default function QuanLyNguoiDungPage() {
  const [danh_sach, dat_danh_sach] = useState([]);
  const [tu_khoa, dat_tu_khoa] = useState('');
  const [vai_tro, dat_vai_tro] = useState('');
  const [dang_tai, dat_dang_tai] = useState(true);
  const [ds_chuyen_khoa, dat_ds_chuyen_khoa] = useState([]);

  // Modal tạo tài khoản nhân viên (UC-14)
  const [mo_modal_tao, dat_mo_modal_tao] = useState(false);
  const [nv_ho_ten, dat_nv_ho_ten] = useState('');
  const [nv_email, dat_nv_email] = useState('');
  const [nv_sdt, dat_nv_sdt] = useState('');
  const [nv_mat_khau, dat_nv_mat_khau] = useState('Password@123');
  const [nv_vai_tro, dat_nv_vai_tro] = useState('Receptionist');
  const [nv_quay, dat_nv_quay] = useState('Quầy 1');
  const [nv_chuyen_khoa_id, dat_nv_chuyen_khoa_id] = useState('');
  const [nv_hoc_vi, dat_nv_hoc_vi] = useState('Bác sĩ CKI');
  const [nv_phong, dat_nv_phong] = useState('P.101');
  const [nv_phi_kham, dat_nv_phi_kham] = useState(250000);
  const [nv_kinh_nghiem, dat_nv_kinh_nghiem] = useState(3);
  const [dang_tao_nv, dat_dang_tao_nv] = useState(false);

  const { nguoi_dung: nguoi_dung_hien_tai } = use_xac_thuc();
  const { hien_thong_bao } = use_thong_bao();

  const tai_nguoi_dung = useCallback(async () => {
    dat_dang_tai(true);
    try {
      const res = await nguoi_dung_api.lay_danh_sach({
        keyword: tu_khoa.trim() || undefined,
        role: vai_tro || undefined,
      });
      dat_danh_sach(res.data || []);
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    } finally {
      dat_dang_tai(false);
    }
  }, [tu_khoa, vai_tro, hien_thong_bao]);

  useEffect(() => {
    tai_nguoi_dung();
  }, [tai_nguoi_dung]);

  useEffect(() => {
    chuyen_khoa_api
      .lay_danh_sach()
      .then((res) => {
        const items = res.data || [];
        dat_ds_chuyen_khoa(items);
        if (items.length > 0) {
          dat_nv_chuyen_khoa_id(String(items[0].specialtyId));
        }
      })
      .catch(() => {});
  }, []);

  async function xu_ly_doi_trang_thai(u) {
    try {
      await nguoi_dung_api.cap_nhat_trang_thai(u.userId, !u.isActive);
      hien_thong_bao(u.isActive ? 'Đã khóa tài khoản.' : 'Đã mở khóa tài khoản.');
      tai_nguoi_dung();
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    }
  }

  async function xu_ly_tao_nhan_vien(su_kien) {
    su_kien.preventDefault();
    dat_dang_tao_nv(true);
    try {
      const res = await nguoi_dung_api.tao_nhan_vien({
        fullName: nv_ho_ten.trim(),
        email: nv_email.trim(),
        phoneNumber: nv_sdt.trim() || null,
        password: nv_mat_khau,
        role: nv_vai_tro,
        receptionDesk: nv_vai_tro === 'Receptionist' ? nv_quay.trim() || 'Quầy 1' : null,
        specialtyId: nv_vai_tro === 'Doctor' && nv_chuyen_khoa_id ? Number(nv_chuyen_khoa_id) : null,
        title: nv_vai_tro === 'Doctor' ? nv_hoc_vi.trim() : null,
        clinicRoom: nv_vai_tro === 'Doctor' ? nv_phong.trim() : null,
        consultationFee: nv_vai_tro === 'Doctor' ? Number(nv_phi_kham || 200000) : null,
        experienceYears: nv_vai_tro === 'Doctor' ? Number(nv_kinh_nghiem || 1) : null,
      });
      hien_thong_bao(res.message || 'Đã tạo tài khoản nhân viên thành công!');
      dat_mo_modal_tao(false);
      dat_nv_ho_ten('');
      dat_nv_email('');
      dat_nv_sdt('');
      await tai_nguoi_dung();
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    } finally {
      dat_dang_tao_nv(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-sky-950">Quản lý người dùng & Nhân sự (UC-14)</h1>
        <button
          type="button"
          onClick={() => dat_mo_modal_tao(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-500 text-white text-sm font-semibold hover:bg-emerald-600 shadow-xs cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Tạo tài khoản nhân viên
        </button>
      </div>

      <div className="bg-white p-4 rounded-[20px] border border-sky-200 shadow-[0_8px_22px_rgba(2,132,199,0.08)] grid sm:grid-cols-2 gap-3">
        <input
          type="text"
          value={tu_khoa}
          onChange={(e) => dat_tu_khoa(e.target.value)}
          placeholder="Tìm theo tên, email, số điện thoại..."
          className="px-3.5 py-2 rounded-xl border border-sky-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
        />
        <select
          value={vai_tro}
          onChange={(e) => dat_vai_tro(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-sky-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
        >
          <option value="">Tất cả vai trò</option>
          <option value="Patient">Bệnh nhân</option>
          <option value="Receptionist">Lễ tân</option>
          <option value="Doctor">Bác sĩ</option>
          <option value="Admin">Quản trị viên</option>
        </select>
      </div>

      {dang_tai ? (
        <KhungTaiTrang />
      ) : (
        <div className="bg-white rounded-[20px] border border-sky-200 overflow-hidden shadow-[0_8px_22px_rgba(2,132,199,0.08)]">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
            <thead className="bg-sky-50/80 text-sky-900 border-b border-sky-200">
              <tr>
                <th className="px-4 py-3">Họ tên / Mã NV</th>
                <th className="px-4 py-3">Email / SĐT</th>
                <th className="px-4 py-3">Vai trò</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {danh_sach.map((u) => {
                const la_chinh_minh = nguoi_dung_hien_tai?.userId === u.userId;
                return (
                  <tr key={u.userId}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{u.fullName}</p>
                      {u.employeeCode && (
                        <p className="text-xs font-mono text-slate-500">
                          {u.employeeCode}
                          {u.receptionDesk ? ` · ${u.receptionDesk}` : ''}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      <p>{u.email}</p>
                      {u.phoneNumber && <p className="text-xs text-slate-400">{u.phoneNumber}</p>}
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 text-xs font-semibold bg-slate-100 text-slate-700 bo-goc-huy-hieu">
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          u.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {u.isActive ? 'Hoạt động' : 'Đã khóa'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {la_chinh_minh ? (
                        <span className="text-xs text-slate-400 italic">Tài khoản đang đăng nhập</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => xu_ly_doi_trang_thai(u)}
                          className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-medium ${
                            u.isActive
                              ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                              : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          }`}
                        >
                          {u.isActive ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                          {u.isActive ? 'Khóa' : 'Mở khóa'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        </div>
      )}

      {mo_modal_tao && (
        <div className="fixed inset-0 z-50 bg-sky-950/55 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={xu_ly_tao_nhan_vien}
            className="w-full max-w-lg bg-white rounded-[24px] border border-sky-200 p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between border-b border-sky-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-sky-950">Tạo tài khoản Nhân viên (UC-14)</h3>
                <p className="text-xs text-slate-500">Hỗ trợ cấp tài khoản Lễ tân, Bác sĩ hoặc Quản trị viên</p>
              </div>
              <button
                type="button"
                onClick={() => dat_mo_modal_tao(false)}
                className="p-1.5 rounded-full text-slate-400 hover:text-sky-700 hover:bg-sky-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Họ và tên *</label>
                <input
                  type="text"
                  required
                  value={nv_ho_ten}
                  onChange={(e) => dat_nv_ho_ten(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 bo-goc-the"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Vai trò *</label>
                <select
                  value={nv_vai_tro}
                  onChange={(e) => dat_nv_vai_tro(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 bg-white bo-goc-the"
                >
                  <option value="Receptionist">Lễ tân (Receptionist)</option>
                  <option value="Doctor">Bác sĩ (Doctor)</option>
                  <option value="Admin">Quản trị viên (Admin)</option>
                </select>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
                <input
                  type="email"
                  required
                  value={nv_email}
                  onChange={(e) => dat_nv_email(e.target.value)}
                  placeholder="nhanvien@clinic.local"
                  className="w-full px-3 py-2 border border-slate-300 bo-goc-the"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Số điện thoại</label>
                <input
                  type="tel"
                  value={nv_sdt}
                  onChange={(e) => dat_nv_sdt(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 bo-goc-the"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mật khẩu khởi tạo *</label>
              <input
                type="text"
                required
                value={nv_mat_khau}
                onChange={(e) => dat_nv_mat_khau(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 text-sm bo-goc-the"
              />
            </div>

            {nv_vai_tro === 'Receptionist' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Quầy trực tiếp đón</label>
                <input
                  type="text"
                  value={nv_quay}
                  onChange={(e) => dat_nv_quay(e.target.value)}
                  placeholder="Ví dụ: Quầy 1 - Tầng 1"
                  className="w-full px-3 py-2 border border-slate-300 text-sm bo-goc-the"
                />
              </div>
            )}

            {nv_vai_tro === 'Doctor' && (
              <div className="space-y-3 bg-slate-50 p-3 border border-slate-200 bo-goc-the text-xs">
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Chuyên khoa *</label>
                    <select
                      value={nv_chuyen_khoa_id}
                      onChange={(e) => dat_nv_chuyen_khoa_id(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 bg-white bo-goc-the"
                    >
                      {ds_chuyen_khoa.map((ck) => (
                        <option key={ck.specialtyId} value={ck.specialtyId}>
                          {ck.specialtyName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Học hàm / Chức danh</label>
                    <input
                      type="text"
                      value={nv_hoc_vi}
                      onChange={(e) => dat_nv_hoc_vi(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 bg-white bo-goc-the"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Phòng khám</label>
                    <input
                      type="text"
                      value={nv_phong}
                      onChange={(e) => dat_nv_phong(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 bg-white bo-goc-the"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Phí khám (đ)</label>
                    <input
                      type="number"
                      min={0}
                      step={10000}
                      value={nv_phi_kham}
                      onChange={(e) => dat_nv_phi_kham(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 bg-white bo-goc-the"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Kinh nghiệm (năm)</label>
                    <input
                      type="number"
                      min={0}
                      value={nv_kinh_nghiem}
                      onChange={(e) => dat_nv_kinh_nghiem(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 bg-white bo-goc-the"
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => dat_mo_modal_tao(false)}
                className="px-4 py-2 rounded-full border border-sky-200 text-slate-700 text-xs font-semibold hover:bg-sky-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={dang_tao_nv}
                className="px-5 py-2 rounded-full bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 disabled:opacity-50 cursor-pointer"
              >
                {dang_tao_nv ? 'Đang tạo...' : 'Tạo tài khoản'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
