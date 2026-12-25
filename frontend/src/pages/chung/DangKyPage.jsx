import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { xac_thuc_api } from '../../services/xac_thuc_api';
import { use_xac_thuc } from '../../hooks/use_xac_thuc';
import { use_thong_bao } from '../../hooks/use_thong_bao';
import MatKhauInput from '../../components/chung/MatKhauInput';

export default function DangKyPage() {
  const [ho_ten, dat_ho_ten] = useState('');
  const [email, dat_email] = useState('');
  const [so_dien_thoai, dat_so_dien_thoai] = useState('');
  const [mat_khau, dat_mat_khau] = useState('');
  const [xac_nhan_mat_khau, dat_xac_nhan_mat_khau] = useState('');
  const [dang_tai, dat_dang_tai] = useState(false);

  const { dang_nhap } = use_xac_thuc();
  const { hien_thong_bao } = use_thong_bao();
  const dieu_huong = useNavigate();
  const vi_tri = useLocation();

  async function xu_ly_dang_ky(su_kien) {
    su_kien.preventDefault();

    if (mat_khau.length < 8) {
      hien_thong_bao('Mật khẩu phải có ít nhất 8 ký tự.', 'error');
      return;
    }

    if (mat_khau !== xac_nhan_mat_khau) {
      hien_thong_bao('Mật khẩu xác nhận không khớp.', 'error');
      return;
    }

    dat_dang_tai(true);
    try {
      const phan_hoi = await xac_thuc_api.dang_ky({
        fullName: ho_ten.trim(),
        phoneNumber: so_dien_thoai.trim(),
        email: email.trim() || null,
        password: mat_khau,
      });
      dang_nhap(phan_hoi.data);
      hien_thong_bao('Đăng ký tài khoản thành công!');
      dieu_huong(vi_tri.state?.quay_lai || '/');
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    } finally {
      dat_dang_tai(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white rounded-[24px] border border-sky-200 shadow-[0_10px_25px_rgba(2,132,199,0.10)] p-6 sm:p-8">
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-3">
            <UserPlus className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-sky-950">Đăng ký tài khoản</h1>
          <p className="text-sm text-slate-600 mt-1">Đặt lịch khám bệnh trực tuyến nhanh chóng</p>
        </div>

        <form onSubmit={xu_ly_dang_ky} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Họ và tên *</label>
            <input
              type="text"
              required
              value={ho_ten}
              onChange={(e) => dat_ho_ten(e.target.value)}
              placeholder="Nguyễn Văn An"
              className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Số điện thoại *</label>
            <input
              type="tel"
              required
              value={so_dien_thoai}
              onChange={(e) => dat_so_dien_thoai(e.target.value)}
              placeholder="0901234567"
              className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email (không bắt buộc)</label>
            <input
              type="email"
              value={email}
              onChange={(e) => dat_email(e.target.value)}
              placeholder="an@example.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm"
            />
          </div>

          <MatKhauInput
            nhan="Mật khẩu (≥ 8 ký tự) *"
            gia_tri={mat_khau}
            khi_thay_doi={(e) => dat_mat_khau(e.target.value)}
            bat_buoc
            do_dai_toi_thieu={8}
          />

          <MatKhauInput
            nhan="Xác nhận mật khẩu *"
            gia_tri={xac_nhan_mat_khau}
            khi_thay_doi={(e) => dat_xac_nhan_mat_khau(e.target.value)}
            bat_buoc
          />

          <button
            type="submit"
            disabled={dang_tai}
            className="w-full py-2.5 rounded-full bg-gradient-to-r from-sky-600 to-emerald-500 text-white font-semibold hover:from-sky-700 hover:to-emerald-600 disabled:opacity-50 shadow-xs transition-all cursor-pointer"
          >
            {dang_tai ? 'Đang tạo tài khoản...' : 'Đăng ký'}
          </button>
        </form>

        <p className="text-center text-sm text-slate-600 mt-6">
          Đã có tài khoản?{' '}
          <Link to="/dang-nhap" className="text-sky-600 font-semibold hover:underline">
            Đăng nhập
          </Link>
        </p>
      </div>
    </div>
  );
}
