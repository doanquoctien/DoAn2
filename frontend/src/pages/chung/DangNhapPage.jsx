import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { xac_thuc_api } from '../../services/xac_thuc_api';
import { use_xac_thuc } from '../../hooks/use_xac_thuc';
import { use_thong_bao } from '../../hooks/use_thong_bao';
import { VAI_TRO } from '../../constants/hang_so';
import MatKhauInput from '../../components/chung/MatKhauInput';

export default function DangNhapPage() {
  const [email, dat_email] = useState('');
  const [mat_khau, dat_mat_khau] = useState('');
  const [dang_tai, dat_dang_tai] = useState(false);

  const { dang_nhap } = use_xac_thuc();
  const { hien_thong_bao } = use_thong_bao();
  const dieu_huong = useNavigate();
  const vi_tri = useLocation();

  async function xu_ly_dang_nhap(su_kien) {
    su_kien.preventDefault();
    if (!email.trim() || !mat_khau) {
      hien_thong_bao('Vui lòng nhập đầy đủ email/số điện thoại và mật khẩu.', 'error');
      return;
    }

    dat_dang_tai(true);
    try {
      const phan_hoi = await xac_thuc_api.dang_nhap({
        email: email.trim(),
        password: mat_khau,
      });
      dang_nhap(phan_hoi.data);
      hien_thong_bao('Đăng nhập thành công!');

      const vai_tro = phan_hoi.data.user.role;
      if (vai_tro === VAI_TRO.QUAN_TRI) dieu_huong('/quan-tri');
      else if (vai_tro === VAI_TRO.LE_TAN) dieu_huong('/le-tan');
      else if (vai_tro === VAI_TRO.BAC_SI) dieu_huong('/bac-si');
      else dieu_huong(vi_tri.state?.quay_lai || '/');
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
          <div className="w-12 h-12 rounded-2xl bg-sky-100 text-sky-600 flex items-center justify-center mx-auto mb-3">
            <LogIn className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-sky-950">Đăng nhập hệ thống</h1>
          <p className="text-sm text-slate-600 mt-1">
            Truy cập tài khoản Bệnh nhân, Lễ tân, Bác sĩ hoặc Quản trị
          </p>
        </div>

        <form onSubmit={xu_ly_dang_nhap} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email hoặc Số điện thoại</label>
            <input
              type="text"
              required
              value={email}
              onChange={(e) => dat_email(e.target.value)}
              placeholder="0901234567 hoặc email@example.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm"
            />
          </div>

          <MatKhauInput
            nhan="Mật khẩu"
            gia_tri={mat_khau}
            khi_thay_doi={(e) => dat_mat_khau(e.target.value)}
            bat_buoc
          />

          <button
            type="submit"
            disabled={dang_tai}
            className="w-full py-2.5 rounded-full bg-sky-600 text-white font-semibold hover:bg-sky-700 disabled:opacity-50 shadow-xs transition-colors cursor-pointer"
          >
            {dang_tai ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>

        <p className="text-center text-sm text-slate-600 mt-6">
          Chưa có tài khoản?{' '}
          <Link to="/dang-ky" state={vi_tri.state} className="text-sky-600 font-semibold hover:underline">
            Đăng ký bệnh nhân
          </Link>
        </p>

        <div className="mt-5 p-4 bg-sky-50/80 border border-sky-200 rounded-2xl text-xs text-slate-600 space-y-1">
          <p className="font-bold text-sky-950">Tài khoản mẫu (mật khẩu chung: Password@123):</p>
          <p>• Bệnh nhân: benhnhan1@example.com</p>
          <p>• Lễ tân: letan1@clinic.local</p>
          <p>• Bác sĩ: bs.tam@clinic.local</p>
          <p>• Quản trị: admin@clinic.local</p>
        </div>
      </div>
    </div>
  );
}
