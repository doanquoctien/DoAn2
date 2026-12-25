import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Pencil, Plus, Save, Trash2, Users, X } from 'lucide-react';
import { nguoi_dung_api } from '../../services/nguoi_dung_api';
import { nguoi_than_api } from '../../services/nguoi_than_api';
import { use_xac_thuc } from '../../hooks/use_xac_thuc';
import { use_thong_bao } from '../../hooks/use_thong_bao';
import { dinh_dang_ngay, lay_ngay_hom_nay_iso } from '../../utils/dinh_dang_ngay';
import KhungTaiTrang from '../../components/chung/KhungTaiTrang';
import ChonNgayTiengViet from '../../components/chung/ChonNgayTiengViet';

const CAC_MOI_QUAN_HE = ['Con', 'Cha / Mẹ', 'Vợ / Chồng', 'Anh / Chị / Em', 'Người thân khác'];

export default function HoSoCaNhanPage() {
  const [ho_ten, dat_ho_ten] = useState('');
  const [so_dien_thoai, dat_so_dien_thoai] = useState('');
  const [gioi_tinh, dat_gioi_tinh] = useState('');
  const [ngay_sinh, dat_ngay_sinh] = useState('');
  const [dia_chi, dat_dia_chi] = useState('');
  const [tien_su_benh, dat_tien_su_benh] = useState('');
  const [email, dat_email] = useState('');
  const [dang_tai, dat_dang_tai] = useState(true);
  const [dang_luu, dat_dang_luu] = useState(false);

  // Quản lý hồ sơ người thân
  const [danh_sach_nguoi_than, dat_danh_sach_nguoi_than] = useState([]);
  const [mo_modal_nt, dat_mo_modal_nt] = useState(false);
  const [nguoi_than_sua, dat_nguoi_than_sua] = useState(null);
  const [nt_ho_ten, dat_nt_ho_ten] = useState('');
  const [nt_quan_he, dat_nt_quan_he] = useState('Con');
  const [nt_sdt, dat_nt_sdt] = useState('');
  const [nt_gioi_tinh, dat_nt_gioi_tinh] = useState('');
  const [nt_ngay_sinh, dat_nt_ngay_sinh] = useState('');
  const [nt_tien_su, dat_nt_tien_su] = useState('');
  const [dang_luu_nt, dat_dang_luu_nt] = useState(false);

  const { cap_nhat_nguoi_dung, dang_xuat } = use_xac_thuc();
  const { hien_thong_bao } = use_thong_bao();
  const dieu_huong = useNavigate();

  function xu_ly_dang_xuat() {
    dang_xuat();
    dieu_huong('/dang-nhap');
  }

  async function tai_nguoi_than() {
    try {
      const res = await nguoi_than_api.lay_danh_sach();
      dat_danh_sach_nguoi_than(res.data || []);
    } catch {
      dat_danh_sach_nguoi_than([]);
    }
  }

  useEffect(() => {
    async function tai_ho_so() {
      try {
        const [res_hs, res_nt] = await Promise.all([
          nguoi_dung_api.lay_ho_so_ca_nhan(),
          nguoi_than_api.lay_danh_sach().catch(() => ({ data: [] })),
        ]);
        const u = res_hs.data;
        const email_sach =
          u.email && !u.email.endsWith('@phone.clinic.local') ? u.email : '';
        dat_ho_ten(u.fullName || '');
        dat_email(email_sach);
        dat_so_dien_thoai(u.phoneNumber || '');
        dat_gioi_tinh(u.gender || '');
        dat_ngay_sinh(u.dateOfBirth ? String(u.dateOfBirth).split('T')[0] : '');
        dat_dia_chi(u.address || '');
        dat_tien_su_benh(u.medicalHistory || '');
        dat_danh_sach_nguoi_than(res_nt.data || []);
      } catch (loi) {
        hien_thong_bao(loi.message, 'error');
      } finally {
        dat_dang_tai(false);
      }
    }
    tai_ho_so();
  }, [hien_thong_bao]);

  async function xu_ly_luu_ho_so(su_kien) {
    su_kien.preventDefault();
    dat_dang_luu(true);
    try {
      const res = await nguoi_dung_api.cap_nhat_ho_so_ca_nhan({
        fullName: ho_ten.trim(),
        email: email.trim() || null,
        phoneNumber: so_dien_thoai.trim() || null,
        gender: gioi_tinh || null,
        dateOfBirth: ngay_sinh || null,
        address: dia_chi.trim() || null,
        medicalHistory: tien_su_benh.trim() || null,
      });
      cap_nhat_nguoi_dung(res.data);
      hien_thong_bao('Cập nhật hồ sơ cá nhân thành công!');
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    } finally {
      dat_dang_luu(false);
    }
  }

  function mo_them_nguoi_than() {
    dat_nguoi_than_sua(null);
    dat_nt_ho_ten('');
    dat_nt_quan_he('Con');
    dat_nt_sdt('');
    dat_nt_gioi_tinh('');
    dat_nt_ngay_sinh('');
    dat_nt_tien_su('');
    dat_mo_modal_nt(true);
  }

  function mo_sua_nguoi_than(nt) {
    dat_nguoi_than_sua(nt);
    dat_nt_ho_ten(nt.fullName || '');
    dat_nt_quan_he(nt.relationship || 'Con');
    dat_nt_sdt(nt.phoneNumber || '');
    dat_nt_gioi_tinh(nt.gender || '');
    dat_nt_ngay_sinh(nt.dateOfBirth ? String(nt.dateOfBirth).split('T')[0] : '');
    dat_nt_tien_su(nt.medicalHistory || '');
    dat_mo_modal_nt(true);
  }

  async function xu_ly_luu_nguoi_than(su_kien) {
    su_kien.preventDefault();
    dat_dang_luu_nt(true);
    try {
      const du_lieu = {
        fullName: nt_ho_ten.trim(),
        relationship: nt_quan_he,
        phoneNumber: nt_sdt.trim() || null,
        gender: nt_gioi_tinh || null,
        dateOfBirth: nt_ngay_sinh || null,
        medicalHistory: nt_tien_su.trim() || null,
      };
      if (nguoi_than_sua) {
        await nguoi_than_api.cap_nhat(nguoi_than_sua.familyMemberId, du_lieu);
        hien_thong_bao('Cập nhật hồ sơ người thân thành công!');
      } else {
        await nguoi_than_api.tao_moi(du_lieu);
        hien_thong_bao('Đã thêm hồ sơ người thân!');
      }
      dat_mo_modal_nt(false);
      await tai_nguoi_than();
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    } finally {
      dat_dang_luu_nt(false);
    }
  }

  async function xu_ly_xoa_nguoi_than(nt) {
    if (!window.confirm(`Xác nhận xóa hồ sơ của ${nt.fullName} (${nt.relationship})?`)) return;
    try {
      await nguoi_than_api.xoa(nt.familyMemberId);
      hien_thong_bao('Đã xóa hồ sơ người thân.');
      await tai_nguoi_than();
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    }
  }

  if (dang_tai) return <KhungTaiTrang />;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-sky-950 mb-5">Hồ sơ cá nhân</h1>
        <form
          onSubmit={xu_ly_luu_ho_so}
          className="bg-white rounded-[20px] border border-sky-200 p-6 shadow-[0_10px_25px_rgba(2,132,199,0.08)] space-y-4"
        >
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => dat_email(e.target.value)}
              placeholder="Nhập email (ví dụ: an@example.com)"
              className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Họ và tên *</label>
            <input
              type="text"
              required
              value={ho_ten}
              onChange={(e) => dat_ho_ten(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Số điện thoại</label>
              <input
                type="tel"
                value={so_dien_thoai}
                onChange={(e) => dat_so_dien_thoai(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Giới tính</label>
              <select
                value={gioi_tinh}
                onChange={(e) => dat_gioi_tinh(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                <option value="">-- Chọn --</option>
                <option value="Nam">Nam</option>
                <option value="Nữ">Nữ</option>
                <option value="Khác">Khác</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Ngày sinh</label>
            <ChonNgayTiengViet
              gia_tri={ngay_sinh}
              khi_thay_doi={dat_ngay_sinh}
              ngay_toi_da={lay_ngay_hom_nay_iso()}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Địa chỉ</label>
            <input
              type="text"
              value={dia_chi}
              onChange={(e) => dat_dia_chi(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Tiền sử bệnh / Dị ứng (UC-02)
            </label>
            <textarea
              rows={2}
              value={tien_su_benh}
              onChange={(e) => dat_tien_su_benh(e.target.value)}
              placeholder="Ví dụ: Dị ứng penicillin, tăng huyết áp nhẹ..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="submit"
              disabled={dang_luu}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-sky-600 text-white font-semibold text-sm hover:bg-sky-700 disabled:opacity-50 shadow-xs cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {dang_luu ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>

            <button
              type="button"
              onClick={xu_ly_dang_xuat}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-rose-200 bg-rose-50 text-rose-700 font-semibold text-sm hover:bg-rose-100 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Đăng xuất
            </button>
          </div>
        </form>
      </div>

      {/* HỒ SƠ NGƯỜI THÂN (ĐẶT LỊCH KHÁM HỘ) */}
      <div className="bg-white rounded-[20px] border border-sky-200 p-6 shadow-[0_10px_25px_rgba(2,132,199,0.08)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-sky-950 flex items-center gap-2">
              <Users className="w-5 h-5 text-emerald-600" />
              Hồ sơ người thân (Đặt lịch khám hộ)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Lưu thông tin cha mẹ, con nhỏ hoặc người thân để chọn nhanh khi đặt lịch khám
            </p>
          </div>
          <button
            type="button"
            onClick={mo_them_nguoi_than}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-500 text-white text-xs font-semibold hover:bg-emerald-600 shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Thêm người thân
          </button>
        </div>

        {danh_sach_nguoi_than.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-6 bg-sky-50/70 rounded-2xl border border-dashed border-sky-200">
            Bạn chưa lưu hồ sơ người thân nào.
          </p>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
            {danh_sach_nguoi_than.map((nt) => (
              <div
                key={nt.familyMemberId}
                className="p-4 rounded-2xl border border-sky-200 bg-sky-50/50 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-slate-900">{nt.fullName}</p>
                    <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-700 text-xs font-semibold">
                      {nt.relationship}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">
                    {[
                      nt.gender,
                      nt.dateOfBirth ? `Sinh: ${dinh_dang_ngay(nt.dateOfBirth)}` : null,
                      nt.phoneNumber ? `SĐT: ${nt.phoneNumber}` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'Chưa bổ sung thông tin phụ'}
                  </p>
                  {nt.medicalHistory && (
                    <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 mt-1">
                      <strong>Tiền sử / Dị ứng:</strong> {nt.medicalHistory}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200/70">
                  <button
                    type="button"
                    onClick={() => mo_sua_nguoi_than(nt)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-sky-700 text-xs font-medium hover:bg-sky-50 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Sửa
                  </button>
                  <button
                    type="button"
                    onClick={() => xu_ly_xoa_nguoi_than(nt)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-rose-600 text-xs font-medium hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Xóa
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Thêm / Sửa người thân */}
      {mo_modal_nt && (
        <div className="fixed inset-0 z-50 bg-sky-950/55 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={xu_ly_luu_nguoi_than}
            className="bg-white rounded-[24px] border border-sky-200 max-w-md w-full p-6 relative space-y-4 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => dat_mo_modal_nt(false)}
              className="absolute top-4 right-4 p-1 rounded-full text-slate-400 hover:text-sky-700 hover:bg-sky-50 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-sky-950">
              {nguoi_than_sua ? 'Chỉnh sửa hồ sơ người thân' : 'Thêm hồ sơ người thân'}
            </h3>

            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Họ và tên *</label>
                <input
                  type="text"
                  required
                  value={nt_ho_ten}
                  onChange={(e) => dat_nt_ho_ten(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Mối quan hệ *
                  </label>
                  <select
                    value={nt_quan_he}
                    onChange={(e) => dat_nt_quan_he(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {CAC_MOI_QUAN_HE.map((qh) => (
                      <option key={qh} value={qh}>
                        {qh}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Giới tính</label>
                  <select
                    value={nt_gioi_tinh}
                    onChange={(e) => dat_nt_gioi_tinh(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="">-- Chọn --</option>
                    <option value="Nam">Nam</option>
                    <option value="Nữ">Nữ</option>
                    <option value="Khác">Khác</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Ngày sinh</label>
                  <input
                    type="date"
                    max={lay_ngay_hom_nay_iso()}
                    value={nt_ngay_sinh}
                    onChange={(e) => dat_nt_ngay_sinh(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Số điện thoại
                  </label>
                  <input
                    type="tel"
                    value={nt_sdt}
                    onChange={(e) => dat_nt_sdt(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Tiền sử bệnh / Dị ứng thuốc
                </label>
                <textarea
                  rows={2}
                  value={nt_tien_su}
                  onChange={(e) => dat_nt_tien_su(e.target.value)}
                  placeholder="Ví dụ: Dị ứng penicillin, tiền sử hen suyễn..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => dat_mo_modal_nt(false)}
                className="px-4 py-2 rounded-full border border-sky-200 text-slate-700 text-sm font-medium hover:bg-sky-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={dang_luu_nt}
                className="px-5 py-2 rounded-full bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 disabled:opacity-50 cursor-pointer"
              >
                {dang_luu_nt ? 'Đang lưu...' : 'Lưu hồ sơ'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
