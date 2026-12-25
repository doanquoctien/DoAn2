import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { bac_si_api } from '../../services/bac_si_api';
import { chuyen_khoa_api } from '../../services/chuyen_khoa_api';
import { use_thong_bao } from '../../hooks/use_thong_bao';
import { dinh_dang_tien_vnd } from '../../utils/dinh_dang_tien';
import { dinh_dang_ten_hoc_vi_bac_si, lay_anh_bac_si } from '../../utils/anh_bac_si';
import KhungTaiTrang from '../../components/chung/KhungTaiTrang';

export default function QuanLyBacSiPage() {
  const [danh_sach_bac_si, dat_danh_sach_bac_si] = useState([]);
  const [danh_sach_chuyen_khoa, dat_danh_sach_chuyen_khoa] = useState([]);
  const [dang_tai, dat_dang_tai] = useState(true);

  const [mo_modal, dat_mo_modal] = useState(false);
  const [bac_si_dang_sua, dat_bac_si_dang_sua] = useState(null);
  const [dang_luu, dat_dang_luu] = useState(false);

  const [bac_si_can_xoa, dat_bac_si_can_xoa] = useState(null);
  const [dang_xoa, dat_dang_xoa] = useState(false);

  const [ho_ten, dat_ho_ten] = useState('');
  const [email, dat_email] = useState('');
  const [mat_khau, dat_mat_khau] = useState('Password@123');
  const [so_dien_thoai, dat_so_dien_thoai] = useState('');
  const [ma_chuyen_khoa, dat_ma_chuyen_khoa] = useState('');
  const [hoc_vi, dat_hoc_vi] = useState('ThS.BS');
  const [phong_kham, dat_phong_kham] = useState('P.101');
  const [gia_kham, dat_gia_kham] = useState('200000');
  const [kinh_nghiem, dat_kinh_nghiem] = useState('5');
  const [anh_dai_dien, dat_anh_dai_dien] = useState('');
  const [gioi_thieu, dat_gioi_thieu] = useState('');
  const [dang_hoat_dong, dat_dang_hoat_dong] = useState(true);

  const { hien_thong_bao } = use_thong_bao();

  async function tai_du_lieu() {
    dat_dang_tai(true);
    try {
      const [kq_bs, kq_ck] = await Promise.all([
        bac_si_api.lay_danh_sach({ includeInactive: true, page: 1, pageSize: 100 }),
        chuyen_khoa_api.lay_danh_sach(true),
      ]);
      dat_danh_sach_bac_si(kq_bs.data?.items || []);
      dat_danh_sach_chuyen_khoa(kq_ck.data || []);
      if (kq_ck.data?.length && !ma_chuyen_khoa) {
        const ck_mac_dinh = kq_ck.data.find((ck) => ck.isActive) || kq_ck.data[0];
        dat_ma_chuyen_khoa(String(ck_mac_dinh.specialtyId));
      }
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    } finally {
      dat_dang_tai(false);
    }
  }

  useEffect(() => {
    tai_du_lieu();
  }, []);

  function mo_modal_them_moi() {
    const ck_mac_dinh =
      danh_sach_chuyen_khoa.find((ck) => ck.isActive) || danh_sach_chuyen_khoa[0];
    dat_bac_si_dang_sua(null);
    dat_ho_ten('');
    dat_email('');
    dat_mat_khau('Password@123');
    dat_so_dien_thoai('');
    dat_ma_chuyen_khoa(ck_mac_dinh ? String(ck_mac_dinh.specialtyId) : '');
    dat_hoc_vi('ThS.BS');
    dat_phong_kham('P.101');
    dat_gia_kham('200000');
    dat_kinh_nghiem('5');
    dat_anh_dai_dien('');
    dat_gioi_thieu('');
    dat_dang_hoat_dong(true);
    dat_mo_modal(true);
  }

  function mo_modal_sua(bs) {
    dat_bac_si_dang_sua(bs);
    dat_ho_ten(bs.fullName || '');
    dat_email(bs.email || '');
    dat_mat_khau('');
    dat_so_dien_thoai(bs.phoneNumber || '');
    dat_ma_chuyen_khoa(String(bs.specialtyId || ''));
    dat_hoc_vi(bs.title || '');
    dat_phong_kham(bs.clinicRoom || '');
    dat_gia_kham(String(bs.consultationFee ?? 0));
    dat_kinh_nghiem(String(bs.experienceYears ?? 0));
    dat_anh_dai_dien(bs.avatarUrl || '');
    dat_gioi_thieu(bs.bio || '');
    dat_dang_hoat_dong(Boolean(bs.isActive));
    dat_mo_modal(true);
  }

  function dong_modal() {
    if (dang_luu) return;
    dat_mo_modal(false);
    dat_bac_si_dang_sua(null);
  }

  async function xu_ly_luu_bac_si(su_kien) {
    su_kien.preventDefault();
    dat_dang_luu(true);
    try {
      const du_lieu_chung = {
        fullName: ho_ten.trim(),
        phoneNumber: so_dien_thoai.trim() || null,
        specialtyId: Number(ma_chuyen_khoa),
        title: hoc_vi.trim() || null,
        clinicRoom: phong_kham.trim() || null,
        consultationFee: Number(gia_kham),
        experienceYears: Number(kinh_nghiem),
        bio: gioi_thieu.trim() || null,
        avatarUrl: anh_dai_dien.trim() || null,
      };

      if (bac_si_dang_sua) {
        await bac_si_api.cap_nhat(bac_si_dang_sua.doctorId, {
          ...du_lieu_chung,
          isActive: dang_hoat_dong,
        });
        hien_thong_bao('Cập nhật thông tin bác sĩ thành công!');
      } else {
        await bac_si_api.tao_moi({
          ...du_lieu_chung,
          email: email.trim(),
          password: mat_khau,
        });
        hien_thong_bao('Thêm bác sĩ thành công!');
      }

      dat_mo_modal(false);
      dat_bac_si_dang_sua(null);
      await tai_du_lieu();
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    } finally {
      dat_dang_luu(false);
    }
  }

  async function xu_ly_xac_nhan_xoa() {
    if (!bac_si_can_xoa) return;
    dat_dang_xoa(true);
    try {
      const res = await bac_si_api.xoa(bac_si_can_xoa.doctorId);
      hien_thong_bao(res?.message || 'Đã xử lý xóa bác sĩ.');
      dat_bac_si_can_xoa(null);
      await tai_du_lieu();
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    } finally {
      dat_dang_xoa(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-extrabold text-sky-950">Quản lý bác sĩ</h1>
        <button
          type="button"
          onClick={mo_modal_them_moi}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-emerald-500 text-white text-sm font-semibold hover:bg-emerald-600 shadow-xs cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Thêm bác sĩ
        </button>
      </div>

      {dang_tai ? (
        <KhungTaiTrang />
      ) : (
        <div className="bg-white rounded-[20px] border border-sky-200 overflow-hidden shadow-[0_8px_22px_rgba(2,132,199,0.08)]">
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm text-left">
            <thead className="bg-sky-50/80 text-sky-900 border-b border-sky-200 whitespace-nowrap">
              <tr>
                <th className="px-3 py-3">Bác sĩ</th>
                <th className="px-3 py-3">Email / SĐT</th>
                <th className="px-3 py-3">Chuyên khoa</th>
                <th className="px-3 py-3">Phòng</th>
                <th className="px-3 py-3">Giá khám</th>
                <th className="px-3 py-3">Trạng thái</th>
                <th className="px-3 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {danh_sach_bac_si.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    Chưa có bác sĩ nào trong hệ thống.
                  </td>
                </tr>
              ) : (
                danh_sach_bac_si.map((bs) => (
                  <tr key={bs.doctorId} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={lay_anh_bac_si(bs)}
                          alt={bs.fullName}
                          className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = '/images/doctors/bs-1.jpg';
                          }}
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 whitespace-nowrap">
                            {dinh_dang_ten_hoc_vi_bac_si(bs)}
                          </p>
                          <p className="text-[11px] text-slate-500 whitespace-nowrap">
                            {bs.experienceYears} năm KN
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">
                      <p className="whitespace-nowrap">{bs.email}</p>
                      {bs.phoneNumber && (
                        <p className="text-[11px] text-slate-500 mt-0.5 whitespace-nowrap">{bs.phoneNumber}</p>
                      )}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">{bs.specialtyName}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap">{bs.clinicRoom || '—'}</td>
                    <td className="px-3 py-2.5 font-medium text-emerald-600 whitespace-nowrap">
                      {dinh_dang_tien_vnd(bs.consultationFee)}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center whitespace-nowrap px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          bs.isActive
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {bs.isActive ? 'Hoạt động' : 'Ngừng'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => mo_modal_sua(bs)}
                          title="Chỉnh sửa bác sĩ"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-sky-50 text-sky-700 hover:bg-sky-100 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Sửa
                        </button>
                        <button
                          type="button"
                          onClick={() => dat_bac_si_can_xoa(bs)}
                          title="Xóa bác sĩ"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Xóa
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          </div>
        </div>
      )}

      {/* Modal Thêm / Sửa bác sĩ */}
      {mo_modal && (
        <div className="fixed inset-0 z-50 bg-sky-950/55 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={xu_ly_luu_bac_si}
            className="bg-white rounded-[24px] border border-sky-200 max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 relative space-y-4 shadow-2xl"
          >
            <button
              type="button"
              onClick={dong_modal}
              className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-sky-700 hover:bg-sky-50 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-sky-950">
              {bac_si_dang_sua ? 'Chỉnh sửa thông tin bác sĩ' : 'Thêm bác sĩ mới'}
            </h3>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Họ tên *</label>
                <input
                  type="text"
                  required
                  value={ho_ten}
                  onChange={(e) => dat_ho_ten(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Email *</label>
                <input
                  type="email"
                  required
                  disabled={Boolean(bac_si_dang_sua)}
                  value={email}
                  onChange={(e) => dat_email(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border border-slate-300 text-sm ${
                    bac_si_dang_sua ? 'bg-slate-100 text-slate-500 cursor-not-allowed' : ''
                  }`}
                />
              </div>

              {!bac_si_dang_sua && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Mật khẩu *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={mat_khau}
                    onChange={(e) => dat_mat_khau(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Số điện thoại
                </label>
                <input
                  type="tel"
                  value={so_dien_thoai}
                  onChange={(e) => dat_so_dien_thoai(e.target.value)}
                  placeholder="0901234567"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Chuyên khoa *
                </label>
                <select
                  required
                  value={ma_chuyen_khoa}
                  onChange={(e) => dat_ma_chuyen_khoa(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {danh_sach_chuyen_khoa.map((ck) => (
                    <option key={ck.specialtyId} value={ck.specialtyId}>
                      {ck.specialtyName}
                      {!ck.isActive ? ' (Ngừng hoạt động)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Học vị</label>
                <input
                  type="text"
                  value={hoc_vi}
                  onChange={(e) => dat_hoc_vi(e.target.value)}
                  placeholder="VD: ThS.BS, BS.CKI, BS.CKII"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Phòng khám</label>
                <input
                  type="text"
                  value={phong_kham}
                  onChange={(e) => dat_phong_kham(e.target.value)}
                  placeholder="VD: P.101"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Giá khám (VNĐ)
                </label>
                <input
                  type="number"
                  min={0}
                  value={gia_kham}
                  onChange={(e) => dat_gia_kham(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Số năm KN</label>
                <input
                  type="number"
                  min={0}
                  max={80}
                  value={kinh_nghiem}
                  onChange={(e) => dat_kinh_nghiem(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Đường dẫn ảnh đại diện
                </label>
                <input
                  type="text"
                  value={anh_dai_dien}
                  onChange={(e) => dat_anh_dai_dien(e.target.value)}
                  placeholder="/images/doctors/bs-1.jpg (để trống dùng ảnh mặc định)"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1">Giới thiệu</label>
                <textarea
                  rows={3}
                  value={gioi_thieu}
                  onChange={(e) => dat_gioi_thieu(e.target.value)}
                  placeholder="Mô tả chuyên môn, quá trình công tác..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              {bac_si_dang_sua && (
                <div className="sm:col-span-2 flex items-center gap-2 pt-1">
                  <input
                    id="bs-hoat-dong"
                    type="checkbox"
                    checked={dang_hoat_dong}
                    onChange={(e) => dat_dang_hoat_dong(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                  />
                  <label htmlFor="bs-hoat-dong" className="text-sm text-slate-700 select-none">
                    Đang hoạt động (cho phép đăng nhập và hiển thị đặt lịch)
                  </label>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={dang_luu}
                onClick={dong_modal}
                className="px-4 py-2.5 rounded-full border border-sky-200 text-slate-700 font-medium text-sm hover:bg-sky-50 cursor-pointer disabled:opacity-50"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={dang_luu}
                className="px-5 py-2.5 rounded-full bg-sky-600 text-white font-semibold text-sm hover:bg-sky-700 cursor-pointer disabled:opacity-50"
              >
                {dang_luu
                  ? 'Đang lưu...'
                  : bac_si_dang_sua
                    ? 'Lưu thay đổi'
                    : 'Thêm bác sĩ'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal xác nhận xóa bác sĩ */}
      {bac_si_can_xoa && (
        <div className="fixed inset-0 z-50 bg-sky-950/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-[24px] border border-sky-200 max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-lg font-bold text-sky-950">Xác nhận xóa bác sĩ</h3>
              <button
                type="button"
                disabled={dang_xoa}
                onClick={() => dat_bac_si_can_xoa(null)}
                className="p-1 rounded-full text-slate-400 hover:text-sky-700 hover:bg-sky-50 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-sm text-slate-600 space-y-2">
              <p>
                Bạn có chắc chắn muốn xóa bác sĩ{' '}
                <strong className="text-sky-950">
                  {dinh_dang_ten_hoc_vi_bac_si(bac_si_can_xoa)}
                </strong>{' '}
                ({bac_si_can_xoa.specialtyName})?
              </p>
              <p className="text-xs text-slate-500 bg-sky-50/70 border border-sky-200 rounded-xl p-3">
                Nếu bác sĩ chưa có lịch hẹn liên kết, hồ sơ và tài khoản sẽ bị xóa vĩnh viễn. Nếu đã
                có lịch hẹn, bác sĩ sẽ được chuyển sang trạng thái <strong>Ngừng hoạt động</strong>{' '}
                để bảo toàn dữ liệu khám chữa bệnh.
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={dang_xoa}
                onClick={() => dat_bac_si_can_xoa(null)}
                className="px-4 py-2 rounded-full border border-sky-200 text-slate-700 font-medium text-sm hover:bg-sky-50 cursor-pointer disabled:opacity-50"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={dang_xoa}
                onClick={xu_ly_xac_nhan_xoa}
                className="px-5 py-2 rounded-full bg-rose-600 text-white font-semibold text-sm hover:bg-rose-700 cursor-pointer disabled:opacity-50"
              >
                {dang_xoa ? 'Đang xử lý...' : 'Xác nhận xóa'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
