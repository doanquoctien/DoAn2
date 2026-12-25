import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { CalendarHeart, LogOut, Menu, X } from 'lucide-react';
import { use_xac_thuc } from '../hooks/use_xac_thuc';
import { VAI_TRO } from '../constants/hang_so';
import { lay_anh_bac_si } from '../utils/anh_bac_si';
import ChuongThongBaoBacSi from '../components/chung/ChuongThongBaoBacSi';

export default function BangDieuKhienLayout({ tieu_de, danh_sach_menu }) {
  const { nguoi_dung, dang_xuat } = use_xac_thuc();
  const [mo_thanh_ben, dat_mo_thanh_ben] = useState(false);
  const dieu_huong = useNavigate();

  function xu_ly_dang_xuat() {
    dang_xuat();
    dieu_huong('/dang-nhap');
  }

  return (
    <div className="min-h-screen flex bg-[#F0F9FF]">
      {mo_thanh_ben && (
        <div
          onClick={() => dat_mo_thanh_ben(false)}
          className="fixed inset-0 z-30 bg-sky-950/45 backdrop-blur-[1px] lg:hidden"
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-56 shrink-0 bg-gradient-to-b from-sky-800 via-[#0369A1] to-sky-800 text-sky-50 shadow-xl flex flex-col transform transition-transform lg:translate-x-0 lg:static ${
          mo_thanh_ben ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-14 flex items-center justify-between px-4 border-b border-sky-600/50">
          <Link to="/" className="flex items-center gap-2.5 font-extrabold text-sm text-white">
            <span className="w-8 h-8 rounded-xl bg-white/15 text-emerald-300 flex items-center justify-center shrink-0">
              <CalendarHeart className="w-4 h-4" />
            </span>
            <span>ClinicBooking</span>
          </Link>
          <button
            type="button"
            onClick={() => dat_mo_thanh_ben(false)}
            className="lg:hidden text-sky-200 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 py-3.5 border-b border-sky-600/50">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-200/90">{tieu_de}</p>
          {nguoi_dung?.role === VAI_TRO.BAC_SI ? (
            <div className="mt-2.5 flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-sky-900 border-2 border-emerald-300 flex items-center justify-center shrink-0 overflow-hidden shadow-sm avatar-tron">
                <img
                  src={lay_anh_bac_si(nguoi_dung)}
                  alt={nguoi_dung?.fullName || 'Bác sĩ'}
                  className="w-full h-full object-cover rounded-full"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = '/images/doctors/bs-1.jpg';
                  }}
                />
              </div>
              <p className="text-xs font-semibold text-white truncate" title={nguoi_dung?.fullName}>
                {nguoi_dung?.fullName}
              </p>
            </div>
          ) : (
            <p className="mt-1.5 text-xs font-semibold text-white truncate" title={nguoi_dung?.fullName}>
              {nguoi_dung?.fullName}
            </p>
          )}
        </div>

        <nav className="p-2.5 space-y-1 flex-1 overflow-y-auto">
          {danh_sach_menu.map((muc) => {
            const IconComponent = muc.icon;
            return (
              <NavLink
                key={muc.duong_dan}
                to={muc.duong_dan}
                end={muc.khop_chinh_xac}
                onClick={() => dat_mo_thanh_ben(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3.5 py-2.5 rounded-full text-xs transition-all ${
                    isActive
                      ? 'bg-emerald-500 text-white font-semibold shadow-sm'
                      : 'text-sky-100 font-medium hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <IconComponent className="w-4 h-4 shrink-0" />
                <span className="truncate">{muc.nhan}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-2.5 mt-auto border-t border-sky-600/50">
          <button
            type="button"
            onClick={xu_ly_dang_xuat}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-full text-xs font-semibold text-rose-100 bg-rose-500/20 hover:bg-rose-500/35 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 bg-white/95 backdrop-blur-sm border-b border-sky-200/80 shadow-[0_2px_12px_rgba(2,132,199,0.05)] px-4 sm:px-5 flex items-center justify-between lg:justify-end gap-2">
          <div className="flex items-center gap-2 min-w-0 lg:hidden">
            <button
              type="button"
              onClick={() => dat_mo_thanh_ben(true)}
              aria-label="Mở menu điều hướng"
              className="p-2 rounded-full text-sky-700 hover:bg-sky-50 shrink-0"
            >
              <Menu className="w-6 h-6" />
            </button>
            <span className="text-xs font-extrabold uppercase tracking-wider text-sky-950 truncate">
              {tieu_de}
            </span>
          </div>
          <div className="flex items-center gap-4">
            {nguoi_dung?.role === VAI_TRO.BAC_SI && <ChuongThongBaoBacSi />}
            <Link
              to="/"
              className="px-3.5 py-1.5 rounded-full bg-sky-50 text-sky-700 hover:bg-sky-100 text-xs sm:text-sm font-semibold transition-colors"
            >
              Về trang chủ
            </Link>
          </div>
        </header>

        <main className="flex-1 p-3 sm:p-4 lg:p-5 w-full">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
