import { BrowserRouter, Route, Routes } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  CalendarCheck2,
  CalendarClock,
  CalendarDays,
  ClipboardList,
  FileText,
  FolderHeart,
  QrCode,
  Receipt,
  Settings,
  Stethoscope,
  UserPlus,
  Users,
} from 'lucide-react';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { VAI_TRO } from './constants/hang_so';
import BaoVeRoute from './routes/BaoVeRoute';
import ChungLayout from './layouts/ChungLayout';
import BangDieuKhienLayout from './layouts/BangDieuKhienLayout';
import HealthChat from './components/chung/HealthChat';

import TrangChuPage from './pages/chung/TrangChuPage';
import DangNhapPage from './pages/chung/DangNhapPage';
import DangKyPage from './pages/chung/DangKyPage';
import DanhSachBacSiPage from './pages/chung/DanhSachBacSiPage';
import ChiTietBacSiPage from './pages/chung/ChiTietBacSiPage';

import LichSuDatKhamPage from './pages/benh_nhan/LichSuDatKhamPage';
import HoSoCaNhanPage from './pages/benh_nhan/HoSoCaNhanPage';
import HoSoBenhAnPage from './pages/benh_nhan/HoSoBenhAnPage';
import DatLichPage from './pages/benh_nhan/DatLichPage';

import LichKhamBacSiPage from './pages/bac_si/LichKhamBacSiPage';
import QuanLyCaLamViecPage from './pages/bac_si/QuanLyCaLamViecPage';
import HoSoBenhAnBacSiPage from './pages/bac_si/HoSoBenhAnBacSiPage';
import ThongBaoBacSiPage from './pages/bac_si/ThongBaoBacSiPage';

import DashboardQuanTriPage from './pages/quan_tri/DashboardQuanTriPage';
import QuanLyChuyenKhoaPage from './pages/quan_tri/QuanLyChuyenKhoaPage';
import QuanLyBacSiPage from './pages/quan_tri/QuanLyBacSiPage';
import QuanLyNguoiDungPage from './pages/quan_tri/QuanLyNguoiDungPage';
import QuanLyLichHenPage from './pages/quan_tri/QuanLyLichHenPage';
import DuyetLichVaDieuPhoiPage from './pages/quan_tri/DuyetLichVaDieuPhoiPage';
import CauHinhHeThongPage from './pages/quan_tri/CauHinhHeThongPage';

import TiepDonQrPage from './pages/le_tan/TiepDonQrPage';
import TiepDonWalkInPage from './pages/le_tan/TiepDonWalkInPage';
import ThuPhiHoaDonPage from './pages/le_tan/ThuPhiHoaDonPage';

const MENU_LE_TAN = [
  { duong_dan: '/le-tan', nhan: 'Tiếp đón & Quét QR', icon: QrCode, khop_chinh_xac: true },
  { duong_dan: '/le-tan/vang-lai', nhan: 'Tiếp đón vãng lai', icon: UserPlus },
  { duong_dan: '/le-tan/thu-phi', nhan: 'Thu phí & Hóa đơn', icon: Receipt },
];

const MENU_BAC_SI = [
  { duong_dan: '/bac-si', nhan: 'Lịch khám hôm nay', icon: ClipboardList, khop_chinh_xac: true },
  { duong_dan: '/bac-si/ca-lam-viec', nhan: 'Ca làm việc & Xin nghỉ', icon: CalendarClock },
  { duong_dan: '/bac-si/benh-an', nhan: 'Hồ sơ bệnh án', icon: FileText },
  { duong_dan: '/bac-si/thong-bao', nhan: 'Thông báo', icon: Bell },
];

const MENU_QUAN_TRI = [
  { duong_dan: '/quan-tri', nhan: 'Thống kê tổng quan', icon: BarChart3, khop_chinh_xac: true },
  { duong_dan: '/quan-tri/chuyen-khoa', nhan: 'Chuyên khoa', icon: FolderHeart },
  { duong_dan: '/quan-tri/bac-si', nhan: 'Bác sĩ', icon: Stethoscope },
  { duong_dan: '/quan-tri/nguoi-dung', nhan: 'Người dùng', icon: Users },
  { duong_dan: '/quan-tri/lich-hen', nhan: 'Lịch hẹn', icon: CalendarDays },
  { duong_dan: '/quan-tri/duyet-lich', nhan: 'Xếp lịch & Điều phối', icon: CalendarCheck2 },
  { duong_dan: '/quan-tri/cau-hinh', nhan: 'Cấu hình hệ thống', icon: Settings },
];

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<ChungLayout />}>
              <Route path="/" element={<TrangChuPage />} />
              <Route path="/dang-nhap" element={<DangNhapPage />} />
              <Route path="/dang-ky" element={<DangKyPage />} />
              <Route path="/bac-si-kham" element={<DanhSachBacSiPage />} />
              <Route path="/bac-si/:id" element={<ChiTietBacSiPage />} />
              <Route path="/dat-lich" element={<DatLichPage />} />

              <Route
                path="/benh-nhan/lich-su"
                element={
                  <BaoVeRoute vai_tro_cho_phep={[VAI_TRO.BENH_NHAN]}>
                    <LichSuDatKhamPage />
                  </BaoVeRoute>
                }
              />
              <Route
                path="/benh-nhan/ho-so"
                element={
                  <BaoVeRoute vai_tro_cho_phep={[VAI_TRO.BENH_NHAN]}>
                    <HoSoCaNhanPage />
                  </BaoVeRoute>
                }
              />
              <Route
                path="/benh-nhan/benh-an"
                element={
                  <BaoVeRoute vai_tro_cho_phep={[VAI_TRO.BENH_NHAN]}>
                    <HoSoBenhAnPage />
                  </BaoVeRoute>
                }
              />
            </Route>

            <Route
              path="/le-tan"
              element={
                <BaoVeRoute vai_tro_cho_phep={[VAI_TRO.LE_TAN]}>
                  <BangDieuKhienLayout tieu_de="Phân hệ Lễ tân" danh_sach_menu={MENU_LE_TAN} />
                </BaoVeRoute>
              }
            >
              <Route index element={<TiepDonQrPage />} />
              <Route path="vang-lai" element={<TiepDonWalkInPage />} />
              <Route path="thu-phi" element={<ThuPhiHoaDonPage />} />
            </Route>

            <Route
              path="/bac-si"
              element={
                <BaoVeRoute vai_tro_cho_phep={[VAI_TRO.BAC_SI]}>
                  <BangDieuKhienLayout tieu_de="Phân hệ Bác sĩ" danh_sach_menu={MENU_BAC_SI} />
                </BaoVeRoute>
              }
            >
              <Route index element={<LichKhamBacSiPage />} />
              <Route path="ca-lam-viec" element={<QuanLyCaLamViecPage />} />
              <Route path="benh-an" element={<HoSoBenhAnBacSiPage />} />
              <Route path="thong-bao" element={<ThongBaoBacSiPage />} />
            </Route>

            <Route
              path="/quan-tri"
              element={
                <BaoVeRoute vai_tro_cho_phep={[VAI_TRO.QUAN_TRI]}>
                  <BangDieuKhienLayout tieu_de="Phân hệ Quản trị" danh_sach_menu={MENU_QUAN_TRI} />
                </BaoVeRoute>
              }
            >
              <Route index element={<DashboardQuanTriPage />} />
              <Route path="chuyen-khoa" element={<QuanLyChuyenKhoaPage />} />
              <Route path="bac-si" element={<QuanLyBacSiPage />} />
              <Route path="nguoi-dung" element={<QuanLyNguoiDungPage />} />
              <Route path="lich-hen" element={<QuanLyLichHenPage />} />
              <Route path="duyet-lich" element={<DuyetLichVaDieuPhoiPage />} />
              <Route path="cau-hinh" element={<CauHinhHeThongPage />} />
            </Route>
          </Routes>
          <HealthChat />
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
