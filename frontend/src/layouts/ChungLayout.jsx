import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  CalendarHeart,
  CalendarPlus,
  ClipboardList,
  Home,
  LayoutDashboard,
  LogIn,
  Menu,
  Stethoscope,
  X,
} from 'lucide-react';
import { use_xac_thuc } from '../hooks/use_xac_thuc';
import { VAI_TRO } from '../constants/hang_so';
import ChuongThongBaoSdt from '../components/chung/ChuongThongBaoSdt';
import ChuongThongBaoBacSi from '../components/chung/ChuongThongBaoBacSi';

function lay_chu_cai_dau_ten(ho_ten) {
  if (!ho_ten) return 'U';
  const cac_tu = ho_ten.trim().split(/\s+/);
  return (cac_tu[cac_tu.length - 1]?.charAt(0) || 'U').toUpperCase();
}

function AvatarTaiKhoan({ nguoi_dung }) {
  if (nguoi_dung?.avatarUrl) {
    return (
      <img
        src={nguoi_dung.avatarUrl}
        alt={nguoi_dung.fullName}
        className="w-9 h-9 rounded-full object-cover border-2 border-sky-200 shrink-0 avatar-tron"
      />
    );
  }
  return (
    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-sky-600 to-emerald-500 text-white font-bold text-sm flex items-center justify-center shrink-0 avatar-tron shadow-xs">
      {lay_chu_cai_dau_ten(nguoi_dung?.fullName)}
    </div>
  );
}

export default function ChungLayout() {
  const { da_dang_nhap, nguoi_dung } = use_xac_thuc();
  const [mo_menu, dat_mo_menu] = useState(false);

  function lay_duong_dan_phan_he() {
    if (!nguoi_dung) return '/';
    if (nguoi_dung.role === VAI_TRO.QUAN_TRI) return '/quan-tri';
    if (nguoi_dung.role === VAI_TRO.LE_TAN) return '/le-tan';
    if (nguoi_dung.role === VAI_TRO.BAC_SI) return '/bac-si';
    return '/benh-nhan/lich-su';
  }

  const hien_menu_dat_kham = !da_dang_nhap || nguoi_dung?.role === VAI_TRO.BENH_NHAN;

  return (
    <div className="min-h-screen flex flex-col bg-[#F0F9FF]">
      <header className="bg-white/95 backdrop-blur-md border-b border-sky-200/80 shadow-[0_4px_20px_rgba(2,132,199,0.06)] sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 text-sky-950 font-extrabold text-lg">
            <span className="w-9 h-9 rounded-2xl bg-gradient-to-br from-sky-500 to-emerald-500 text-white flex items-center justify-center shadow-xs">
              <CalendarHeart className="w-5 h-5" />
            </span>
            <span>ClinicBooking</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-700">
            <Link to="/" className="hover:text-sky-600 transition-colors">
              Trang chủ
            </Link>
            {hien_menu_dat_kham && (
              <>
                <Link to="/dat-lich" className="hover:text-sky-600 transition-colors">
                  Đặt lịch
                </Link>
                <Link to="/bac-si-kham" className="hover:text-sky-600 transition-colors">
                  Tìm bác sĩ
                </Link>
              </>
            )}
            {da_dang_nhap ? (
              <>
                <Link to={lay_duong_dan_phan_he()} className="hover:text-sky-600 transition-colors">
                  {nguoi_dung.role === VAI_TRO.BENH_NHAN ? 'Lịch hẹn của tôi' : 'Bảng điều khiển'}
                </Link>
                {nguoi_dung.role === VAI_TRO.BENH_NHAN && (
                  <Link to="/benh-nhan/benh-an" className="hover:text-sky-600 transition-colors">
                    Hồ sơ bệnh án
                  </Link>
                )}
                <div className="flex items-center gap-3 pl-3 border-l border-sky-100">
                  {nguoi_dung.role === VAI_TRO.BAC_SI ? (
                    <ChuongThongBaoBacSi />
                  ) : nguoi_dung.role === VAI_TRO.BENH_NHAN ? (
                    <ChuongThongBaoSdt nguoi_dung={nguoi_dung} />
                  ) : null}
                  <Link
                    to={nguoi_dung.role === VAI_TRO.BENH_NHAN ? '/benh-nhan/ho-so' : lay_duong_dan_phan_he()}
                    title={nguoi_dung.role === VAI_TRO.BENH_NHAN ? 'Hồ sơ cá nhân' : nguoi_dung.fullName}
                    className="flex items-center gap-2 text-sky-950 hover:text-sky-600 transition-colors"
                  >
                    <AvatarTaiKhoan nguoi_dung={nguoi_dung} />
                    <span className="font-semibold">{nguoi_dung.fullName}</span>
                  </Link>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2.5">
                <Link
                  to="/dang-nhap"
                  className="px-4 py-2 rounded-full text-sky-700 font-semibold hover:bg-sky-50 transition-colors"
                >
                  Đăng nhập
                </Link>
                <Link
                  to="/dang-ky"
                  className="px-5 py-2 rounded-full bg-gradient-to-r from-sky-600 to-emerald-500 text-white font-semibold hover:from-sky-700 hover:to-emerald-600 shadow-xs transition-all"
                >
                  Đăng ký
                </Link>
              </div>
            )}
          </nav>

          <div className="md:hidden flex items-center gap-2">
            {da_dang_nhap && (
              <>
                {nguoi_dung.role === VAI_TRO.BAC_SI ? (
                  <ChuongThongBaoBacSi />
                ) : nguoi_dung.role === VAI_TRO.BENH_NHAN ? (
                  <ChuongThongBaoSdt nguoi_dung={nguoi_dung} />
                ) : null}
                <Link
                  to={nguoi_dung.role === VAI_TRO.BENH_NHAN ? '/benh-nhan/ho-so' : lay_duong_dan_phan_he()}
                  title={nguoi_dung.fullName}
                >
                  <AvatarTaiKhoan nguoi_dung={nguoi_dung} />
                </Link>
              </>
            )}
            <button
              type="button"
              onClick={() => dat_mo_menu(!mo_menu)}
              className="p-2 rounded-full text-sky-700 hover:bg-sky-50"
            >
              {mo_menu ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {mo_menu && (
          <div className="md:hidden border-t border-sky-100 bg-white px-4 py-3 space-y-2 text-sm">
            <Link to="/" onClick={() => dat_mo_menu(false)} className="block py-2 text-slate-700">
              Trang chủ
            </Link>
            {hien_menu_dat_kham && (
              <>
                <Link to="/dat-lich" onClick={() => dat_mo_menu(false)} className="block py-2 text-slate-700">
                  Đặt lịch
                </Link>
                <Link to="/bac-si-kham" onClick={() => dat_mo_menu(false)} className="block py-2 text-slate-700">
                  Tìm bác sĩ
                </Link>
              </>
            )}
            {da_dang_nhap ? (
              <>
                <Link
                  to={lay_duong_dan_phan_he()}
                  onClick={() => dat_mo_menu(false)}
                  className="block py-2 text-sky-600 font-semibold"
                >
                  {nguoi_dung.role === VAI_TRO.BENH_NHAN ? 'Lịch hẹn của tôi' : 'Bảng điều khiển'}
                </Link>
                {nguoi_dung.role === VAI_TRO.BENH_NHAN && (
                  <Link
                    to="/benh-nhan/benh-an"
                    onClick={() => dat_mo_menu(false)}
                    className="block py-2 text-slate-700 font-medium"
                  >
                    Hồ sơ bệnh án
                  </Link>
                )}
              </>
            ) : (
              <div className="flex gap-2 pt-2">
                <Link
                  to="/dang-nhap"
                  onClick={() => dat_mo_menu(false)}
                  className="flex-1 text-center py-2 rounded-full border border-sky-200 text-sky-700 font-semibold"
                >
                  Đăng nhập
                </Link>
                <Link
                  to="/dang-ky"
                  onClick={() => dat_mo_menu(false)}
                  className="flex-1 text-center py-2 rounded-full bg-gradient-to-r from-sky-600 to-emerald-500 text-white font-semibold"
                >
                  Đăng ký
                </Link>
              </div>
            )}
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-white border-t border-sky-200/80 pt-12 pb-24 md:pb-8 mt-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 pb-10">
            {/* Cột 1: Thương hiệu & Liên hệ */}
            <div className="lg:col-span-4">
              <Link to="/" className="inline-flex items-center gap-2.5 text-sky-950 font-extrabold text-xl">
                <span className="w-9 h-9 rounded-2xl bg-gradient-to-br from-sky-500 to-emerald-500 text-white flex items-center justify-center shadow-xs">
                  <CalendarHeart className="w-5 h-5" />
                </span>
                <span>ClinicBooking</span>
              </Link>
              <p className="text-sm text-slate-600 leading-relaxed mt-3 pr-2">
                Nền tảng kết nối bệnh nhân với đội ngũ bác sĩ chuyên khoa uy tín. Hỗ trợ đặt lịch khám theo khung giờ 30 phút chống trùng lịch, check-in mã QR nhanh chóng và quản lý hồ sơ bệnh án điện tử minh bạch.
              </p>
              <div className="mt-5 flex flex-col items-start gap-2.5">
                <div className="bg-sky-50 border border-sky-200 px-4 py-2 text-xs sm:text-sm text-slate-700 rounded-full shadow-2xs">
                  Tổng đài hỗ trợ: <strong className="font-bold text-sky-950">0783 255 954</strong> (08:00 – 17:00)
                </div>
                <div className="bg-sky-50 border border-sky-200 px-4 py-2 text-xs sm:text-sm text-slate-700 rounded-full shadow-2xs">
                  Email hỗ trợ: <strong className="font-bold text-sky-950">s237212@gmail.com</strong>
                </div>
              </div>
            </div>

            {/* Cột 2: Chuyên khoa phổ biến */}
            <div className="lg:col-span-3">
              <h3 className="text-sm font-extrabold text-sky-950 mb-4">Chuyên khoa phổ biến</h3>
              <ul className="space-y-2.5 text-sm text-slate-600">
                <li>
                  <Link to="/bac-si-kham" className="hover:text-sky-600 transition-colors">
                    Nội tổng quát & Khám sức khỏe
                  </Link>
                </li>
                <li>
                  <Link to="/bac-si-kham" className="hover:text-sky-600 transition-colors">
                    Tim mạch & Huyết áp
                  </Link>
                </li>
                <li>
                  <Link to="/bac-si-kham" className="hover:text-sky-600 transition-colors">
                    Tai Mũi Họng & Hô hấp
                  </Link>
                </li>
                <li>
                  <Link to="/bac-si-kham" className="hover:text-sky-600 transition-colors">
                    Nhi khoa & Tư vấn dinh dưỡng
                  </Link>
                </li>
                <li>
                  <Link to="/bac-si-kham" className="hover:text-sky-600 transition-colors">
                    Da liễu & Chăm sóc chuyên sâu
                  </Link>
                </li>
              </ul>
            </div>

            {/* Cột 3: Khám phá */}
            <div className="lg:col-span-2">
              <h3 className="text-sm font-extrabold text-sky-950 mb-4">Khám phá</h3>
              <ul className="space-y-2.5 text-sm text-slate-600">
                <li>
                  <Link to="/bac-si-kham" className="hover:text-sky-600 transition-colors">
                    Tìm kiếm bác sĩ
                  </Link>
                </li>
                <li>
                  <Link to="/dat-lich" className="hover:text-sky-600 transition-colors">
                    Đặt lịch khung 30 phút
                  </Link>
                </li>
                <li>
                  <Link to="/benh-nhan/lich-su" className="hover:text-sky-600 transition-colors">
                    Lịch hẹn & Mã QR
                  </Link>
                </li>
                <li>
                  <Link to="/benh-nhan/benh-an" className="hover:text-sky-600 transition-colors">
                    Hồ sơ bệnh án điện tử
                  </Link>
                </li>
                <li>
                  <Link to="/dang-nhap" className="hover:text-sky-600 transition-colors">
                    Đăng nhập / Đăng ký
                  </Link>
                </li>
              </ul>
            </div>

            {/* Cột 4: Trung tâm hỗ trợ */}
            <div className="lg:col-span-3">
              <h3 className="text-sm font-extrabold text-sky-950 mb-4">Trung tâm hỗ trợ</h3>
              <ul className="space-y-2.5 text-sm text-slate-600">
                <li>
                  <a href="/#ho-tro-faq" className="hover:text-sky-600 transition-colors">
                    Câu hỏi cho Bệnh nhân & Gia đình
                  </a>
                </li>
                <li>
                  <a href="/#ho-tro-faq" className="hover:text-sky-600 transition-colors">
                    Câu hỏi cho Phòng khám & Bác sĩ
                  </a>
                </li>
                <li>
                  <a href="/#quy-trinh-3-buoc" className="hover:text-sky-600 transition-colors">
                    Hướng dẫn đặt lịch 3 bước
                  </a>
                </li>
                <li>
                  <a href="/#ho-tro-faq" className="hover:text-sky-600 transition-colors">
                    Chính sách đổi & hủy lịch khám
                  </a>
                </li>
                <li>
                  <a href="mailto:s237212@gmail.com" className="hover:text-sky-600 transition-colors">
                    Gửi email: s237212@gmail.com
                  </a>
                </li>
              </ul>
            </div>
          </div>

          {/* Dòng bản quyền & Cam kết dưới cùng */}
          <div className="border-t border-sky-100 pt-6 flex flex-col md:flex-row items-center justify-between gap-3 text-xs sm:text-sm text-slate-500">
            <p>© 2026 ClinicBooking Vietnam · Hệ thống quản lý & đặt lịch khám bệnh trực tuyến</p>
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 font-semibold text-sky-950">
              <span className="text-emerald-700">✓ Bác sĩ chuyên khoa xác minh</span>
              <span className="text-sky-200">·</span>
              <span className="text-emerald-700">✓ Đặt lịch 30 phút chống trùng</span>
              <span className="text-sky-200">·</span>
              <span className="text-emerald-700">✓ Bảo mật hồ sơ bệnh án</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Thanh điều hướng dưới màn hình dành riêng cho thiết bị di động */}
      <nav
        aria-label="Điều hướng di động"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-sky-200/80 shadow-[0_-6px_20px_rgba(2,132,199,0.08)] px-2 py-1.5"
      >
        {hien_menu_dat_kham ? (
          <div className="grid grid-cols-4 gap-1">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `flex flex-col items-center justify-center py-1.5 px-1 rounded-2xl text-[11px] transition-colors ${
                  isActive ? 'bg-sky-50 text-sky-600 font-bold' : 'text-slate-500 font-medium'
                }`
              }
            >
              <Home className="w-5 h-5 mb-0.5" />
              <span>Trang chủ</span>
            </NavLink>
            <NavLink
              to="/dat-lich"
              className={({ isActive }) =>
                `flex flex-col items-center justify-center py-1.5 px-1 rounded-2xl text-[11px] transition-colors ${
                  isActive ? 'bg-sky-50 text-sky-600 font-bold' : 'text-slate-500 font-medium'
                }`
              }
            >
              <CalendarPlus className="w-5 h-5 mb-0.5" />
              <span>Đặt lịch</span>
            </NavLink>
            <NavLink
              to="/bac-si-kham"
              className={({ isActive }) =>
                `flex flex-col items-center justify-center py-1.5 px-1 rounded-2xl text-[11px] transition-colors ${
                  isActive ? 'bg-sky-50 text-sky-600 font-bold' : 'text-slate-500 font-medium'
                }`
              }
            >
              <Stethoscope className="w-5 h-5 mb-0.5" />
              <span>Tìm bác sĩ</span>
            </NavLink>
            {da_dang_nhap ? (
              <NavLink
                to="/benh-nhan/lich-su"
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center py-1.5 px-1 rounded-2xl text-[11px] transition-colors ${
                    isActive ? 'bg-sky-50 text-sky-600 font-bold' : 'text-slate-500 font-medium'
                  }`
                }
              >
                <ClipboardList className="w-5 h-5 mb-0.5" />
                <span>Lịch hẹn</span>
              </NavLink>
            ) : (
              <NavLink
                to="/dang-nhap"
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center py-1.5 px-1 rounded-2xl text-[11px] transition-colors ${
                    isActive ? 'bg-sky-50 text-sky-600 font-bold' : 'text-slate-500 font-medium'
                  }`
                }
              >
                <LogIn className="w-5 h-5 mb-0.5" />
                <span>Đăng nhập</span>
              </NavLink>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `flex flex-col items-center justify-center py-1.5 px-2 rounded-2xl text-[11px] transition-colors ${
                  isActive ? 'bg-sky-50 text-sky-600 font-bold' : 'text-slate-500 font-medium'
                }`
              }
            >
              <Home className="w-5 h-5 mb-0.5" />
              <span>Trang chủ</span>
            </NavLink>
            <NavLink
              to={lay_duong_dan_phan_he()}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center py-1.5 px-2 rounded-2xl text-[11px] transition-colors ${
                  isActive ? 'bg-sky-50 text-sky-600 font-bold' : 'text-slate-500 font-medium'
                }`
              }
            >
              <LayoutDashboard className="w-5 h-5 mb-0.5" />
              <span>Bảng điều khiển</span>
            </NavLink>
          </div>
        )}
      </nav>
    </div>
  );
}
