import { useEffect, useState } from 'react';
import {
  Calendar,
  CalendarCheck,
  DollarSign,
  Download,
  Filter,
  Printer,
  Star,
  Stethoscope,
  Users,
} from 'lucide-react';
import { thong_ke_api } from '../../services/thong_ke_api';
import { use_thong_bao } from '../../hooks/use_thong_bao';
import { dinh_dang_tien_vnd } from '../../utils/dinh_dang_tien';
import { dinh_dang_ngay } from '../../utils/dinh_dang_ngay';
import KhungTaiTrang from '../../components/chung/KhungTaiTrang';

export default function DashboardQuanTriPage() {
  const ngay_hien_tai = new Date();
  const [thong_ke, dat_thong_ke] = useState(null);
  const [dang_tai, dat_dang_tai] = useState(true);
  const [dang_xuat_csv, dat_dang_xuat_csv] = useState(false);
  const [dang_xuat_xlsx, dat_dang_xuat_xlsx] = useState(false);
  const [tu_ngay, dat_tu_ngay] = useState('');
  const [den_ngay, dat_den_ngay] = useState('');

  // 3 chế độ xem: '7days' (7 ngày), 'month' (Theo tháng), 'year' (Theo năm)
  const [che_do_loc, dat_che_do_loc] = useState('7days');
  const [thang_chon, dat_thang_chon] = useState(ngay_hien_tai.getMonth() + 1);
  const [nam_chon, dat_nam_chon] = useState(ngay_hien_tai.getFullYear());
  const [du_lieu_bieu_do, dat_du_lieu_bieu_do] = useState(null);
  const [dang_tai_bieu_do, dat_dang_tai_bieu_do] = useState(false);

  const nam_hien_tai = ngay_hien_tai.getFullYear();
  const danh_sach_nam = Array.from({ length: 6 }, (_, i) => nam_hien_tai - i);

  const { hien_thong_bao } = use_thong_bao();

  useEffect(() => {
    thong_ke_api
      .lay_thong_ke({
        fromDate: tu_ngay || undefined,
        toDate: den_ngay || undefined,
      })
      .then((res) => dat_thong_ke(res.data))
      .catch((loi) => hien_thong_bao(loi.message, 'error'))
      .finally(() => dat_dang_tai(false));
  }, [tu_ngay, den_ngay, hien_thong_bao]);

  useEffect(() => {
    dat_dang_tai_bieu_do(true);
    thong_ke_api
      .lay_bieu_do_lich_hen({
        type: che_do_loc,
        month: thang_chon,
        year: nam_chon,
      })
      .then((res) => dat_du_lieu_bieu_do(res.data))
      .catch((loi) => {
        hien_thong_bao(loi.message, 'error');
      })
      .finally(() => dat_dang_tai_bieu_do(false));
  }, [che_do_loc, thang_chon, nam_chon, hien_thong_bao]);

  async function xu_ly_xuat_bao_cao(dinh_dang) {
    const la_xlsx = dinh_dang === 'xlsx';
    if (la_xlsx) dat_dang_xuat_xlsx(true);
    else dat_dang_xuat_csv(true);

    try {
      const blob = await thong_ke_api.xuat_bao_cao_blob({
        fromDate: tu_ngay || undefined,
        toDate: den_ngay || undefined,
        format: dinh_dang,
        type: che_do_loc,
        month: thang_chon,
        year: nam_chon,
      });
      const url = URL.createObjectURL(blob);
      const the_a = document.createElement('a');
      const hau_to =
        tu_ngay || den_ngay
          ? `${tu_ngay || 'dau'}_${den_ngay || 'cuoi'}`
          : che_do_loc === 'year'
            ? `nam_${nam_chon}`
            : che_do_loc === 'month'
              ? `thang_${nam_chon}_${String(thang_chon).padStart(2, '0')}`
              : '7ngay';
      the_a.href = url;
      the_a.download = `BaoCao_ClinicBooking_${hau_to}.${la_xlsx ? 'xlsx' : 'csv'}`;
      document.body.appendChild(the_a);
      the_a.click();
      the_a.remove();
      URL.revokeObjectURL(url);
      hien_thong_bao(
        la_xlsx
          ? 'Đã tải xuống báo cáo Excel (.xlsx) thành công!'
          : 'Đã tải xuống báo cáo CSV (UTF-8) thành công!'
      );
    } catch (loi) {
      hien_thong_bao(loi.message || 'Không thể xuất báo cáo.', 'error');
    } finally {
      if (la_xlsx) dat_dang_xuat_xlsx(false);
      else dat_dang_xuat_csv(false);
    }
  }

  function xu_ly_in_bao_cao_pdf() {
    if (!thong_ke) return;
    const cua_so = window.open('', '_blank', 'width=900,height=700');
    if (!cua_so) {
      hien_thong_bao('Trình duyệt đã chặn cửa sổ in. Vui lòng cho phép popup.', 'warning');
      return;
    }

    const nhan_ky =
      che_do_loc === 'year'
        ? `Năm ${nam_chon}`
        : che_do_loc === 'month'
          ? `Tháng ${thang_chon}/${nam_chon}`
          : '7 ngày gần nhất';

    const dong_khoa = (thong_ke.revenueBySpecialty || [])
      .map(
        (ck) =>
          `<tr><td>${ck.specialtyName}</td><td style="text-align:center">${ck.appointmentCount}</td><td style="text-align:right">${dinh_dang_tien_vnd(ck.revenue)}</td></tr>`
      )
      .join('');

    const dong_bs = (thong_ke.doctorPerformance || [])
      .map(
        (bs) =>
          `<tr><td>${bs.doctorName}</td><td>${bs.specialtyName}</td><td style="text-align:center">${bs.totalAppointments}</td><td style="text-align:center">${bs.completedAppointments}</td><td style="text-align:center">${bs.cancelledAppointments}</td><td style="text-align:center">${bs.noShowAppointments}</td><td style="text-align:center">${bs.reviewCount > 0 ? `${bs.averageRating}★ (${bs.reviewCount})` : '—'}</td><td style="text-align:right">${dinh_dang_tien_vnd(bs.revenue)}</td></tr>`
      )
      .join('');

    cua_so.document.write(`<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8" />
<title>Báo cáo quản trị ClinicBooking</title>
<style>
  body { font-family: Arial, sans-serif; color: #0f172a; padding: 24px; font-size: 13px; }
  h1 { font-size: 18px; margin: 0 0 4px; color: #0369a1; }
  h2 { font-size: 14px; margin: 20px 0 8px; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; }
  .meta { color: #475569; font-size: 12px; margin-bottom: 16px; }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 16px; }
  .kpi { border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px; }
  .kpi .lbl { font-size: 11px; color: #64748b; }
  .kpi .val { font-size: 16px; font-weight: bold; margin-top: 4px; }
  table { width: 100%; border-collapse: collapse; margin-top: 6px; }
  th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
  th { background: #f1f5f9; font-size: 12px; }
  @media print { body { padding: 0; } }
</style>
</head>
<body>
  <h1>PHÒNG KHÁM ĐA KHOA CLINICBOOKING — BÁO CÁO QUẢN TRỊ</h1>
  <div class="meta">Kỳ thống kê biểu đồ: <strong>${nhan_ky}</strong> · Xuất lúc: ${new Date().toLocaleString('vi-VN')}</div>
  <div class="kpis">
    <div class="kpi"><div class="lbl">Tổng bệnh nhân</div><div class="val">${thong_ke.totalPatients}</div></div>
    <div class="kpi"><div class="lbl">Tổng lịch hẹn / Hoàn tất</div><div class="val">${thong_ke.totalAppointments} / ${thong_ke.completedAppointments}</div></div>
    <div class="kpi"><div class="lbl">Hủy / Vắng mặt (NoShow)</div><div class="val">${thong_ke.cancelledAppointments} / ${thong_ke.noShowAppointments || 0}</div></div>
    <div class="kpi"><div class="lbl">Tổng doanh thu thực tế</div><div class="val">${dinh_dang_tien_vnd(thong_ke.totalRevenue)}</div></div>
  </div>
  <h2>1. Doanh thu theo chuyên khoa</h2>
  <table>
    <thead><tr><th>Chuyên khoa</th><th style="text-align:center">Số lịch hẹn</th><th style="text-align:right">Doanh thu thực tế</th></tr></thead>
    <tbody>${dong_khoa}</tbody>
  </table>
  <h2>2. Hiệu suất và đánh giá theo bác sĩ</h2>
  <table>
    <thead><tr><th>Bác sĩ</th><th>Chuyên khoa</th><th style="text-align:center">Tổng</th><th style="text-align:center">Hoàn tất</th><th style="text-align:center">Hủy</th><th style="text-align:center">NoShow</th><th style="text-align:center">Đánh giá</th><th style="text-align:right">Doanh thu</th></tr></thead>
    <tbody>${dong_bs}</tbody>
  </table>
</body>
</html>`);
    cua_so.document.close();
    cua_so.focus();
    setTimeout(() => cua_so.print(), 250);
  }

  if (dang_tai) return <KhungTaiTrang />;
  if (!thong_ke) return null;

  const danh_sach_the = [
    { nhan: 'Tổng bệnh nhân', gia_tri: thong_ke.totalPatients, icon: Users, mau: 'bg-sky-100 text-sky-600' },
    { nhan: 'Bác sĩ hoạt động', gia_tri: thong_ke.totalDoctors, icon: Stethoscope, mau: 'bg-indigo-100 text-indigo-600' },
    { nhan: 'Lịch hẹn hôm nay', gia_tri: thong_ke.todayAppointments, icon: CalendarCheck, mau: 'bg-amber-100 text-amber-600' },
    { nhan: 'Doanh thu tháng', gia_tri: dinh_dang_tien_vnd(thong_ke.monthlyRevenue), icon: DollarSign, mau: 'bg-emerald-100 text-emerald-600' },
  ];

  const danh_sach_cot =
    du_lieu_bieu_do?.items ||
    (thong_ke?.recentDailyCounts || []).map((x) => ({
      label: dinh_dang_ngay(x.date).slice(0, 5),
      count: x.count,
      fullDate: x.date,
    }));

  const gia_tri_lon_nhat = Math.max(1, ...danh_sach_cot.map((x) => x.count));
  const tong_lich_hen_ky =
    du_lieu_bieu_do?.totalInPeriod ?? danh_sach_cot.reduce((sum, x) => sum + x.count, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-sky-950">Thống kê & Báo cáo quản trị (UC-15b)</h1>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={dang_xuat_xlsx}
            onClick={() => xu_ly_xuat_bao_cao('xlsx')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-500 text-white text-xs font-semibold hover:bg-emerald-600 disabled:opacity-50 shadow-xs cursor-pointer"
          >
            <Download className="w-4 h-4" />
            {dang_xuat_xlsx ? 'Đang xuất...' : 'Xuất Excel (.xlsx)'}
          </button>
          <button
            type="button"
            disabled={dang_xuat_csv}
            onClick={() => xu_ly_xuat_bao_cao('csv')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 disabled:opacity-50 shadow-xs cursor-pointer"
          >
            <Download className="w-4 h-4" />
            {dang_xuat_csv ? 'Đang xuất...' : 'Xuất CSV'}
          </button>
          <button
            type="button"
            onClick={xu_ly_in_bao_cao_pdf}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-sky-200 bg-white text-sky-700 text-xs font-semibold hover:bg-sky-50 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            In / PDF báo cáo
          </button>
        </div>
      </div>

      <div className="bg-white border border-sky-200 p-4 rounded-[20px] shadow-[0_8px_22px_rgba(2,132,199,0.08)] flex flex-wrap items-end gap-3 text-xs">
        <span className="font-semibold text-sky-950 self-center flex items-center gap-1.5">
          <Filter className="w-4 h-4 text-sky-600" />
          Lọc thống kê & xuất báo cáo theo khoảng ngày:
        </span>
        <div>
          <label className="block text-slate-500 mb-1">Từ ngày</label>
          <input
            type="date"
            value={tu_ngay}
            onChange={(e) => dat_tu_ngay(e.target.value)}
            className="px-3 py-1.5 border border-sky-200 rounded-xl"
          />
        </div>
        <div>
          <label className="block text-slate-500 mb-1">Đến ngày</label>
          <input
            type="date"
            value={den_ngay}
            onChange={(e) => dat_den_ngay(e.target.value)}
            className="px-3 py-1.5 border border-sky-200 rounded-xl"
          />
        </div>
        {(tu_ngay || den_ngay) && (
          <button
            type="button"
            onClick={() => {
              dat_tu_ngay('');
              dat_den_ngay('');
            }}
            className="px-3.5 py-1.5 border border-sky-200 text-sky-700 rounded-full hover:bg-sky-50 cursor-pointer font-semibold"
          >
            Xóa lọc ngày
          </button>
        )}
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {danh_sach_the.map((the) => {
          const IconComponent = the.icon;
          return (
            <div key={the.nhan} className="bg-white rounded-[20px] border border-sky-200 p-5 shadow-[0_8px_22px_rgba(2,132,199,0.08)]">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500">{the.nhan}</p>
                <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${the.mau}`}>
                  <IconComponent className="w-5 h-5" />
                </div>
              </div>
              <p className="text-2xl font-extrabold text-sky-950 mt-3">{the.gia_tri}</p>
            </div>
          );
        })}
      </div>

      {/* Chỉ số vận hành bổ sung: Hoàn tất, Hủy, NoShow, Quá hạn, Hoàn tiền và Điểm đánh giá TB */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="bg-white rounded-[20px] border border-sky-200 px-5 py-3.5 shadow-[0_6px_18px_rgba(2,132,199,0.06)] flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500">Hoàn tất khám</span>
          <span className="text-lg font-bold text-emerald-700">{thong_ke.completedAppointments}</span>
        </div>
        <div className="bg-white rounded-[20px] border border-sky-200 px-5 py-3.5 shadow-[0_6px_18px_rgba(2,132,199,0.06)] flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500">Lịch đã hủy</span>
          <span className="text-lg font-bold text-rose-600">{thong_ke.cancelledAppointments}</span>
        </div>
        <div className="bg-white rounded-[20px] border border-sky-200 px-5 py-3.5 shadow-[0_6px_18px_rgba(2,132,199,0.06)] flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500">Vắng mặt (NoShow) / Quá hạn</span>
          <span className="text-lg font-bold text-sky-950">
            {thong_ke.noShowAppointments || 0} / {thong_ke.expiredAppointments || 0}
          </span>
        </div>
        <div className="bg-white rounded-[20px] border border-sky-200 px-5 py-3.5 shadow-[0_6px_18px_rgba(2,132,199,0.06)] flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500">Đã hoàn tiền tự động</span>
          <span className="text-lg font-bold text-sky-700">
            {dinh_dang_tien_vnd(thong_ke.refundedRevenue || 0)}
          </span>
        </div>
        <div className="bg-white rounded-[20px] border border-sky-200 px-5 py-3.5 shadow-[0_6px_18px_rgba(2,132,199,0.06)] flex items-center justify-between sm:col-span-2 lg:col-span-2">
          <span className="text-xs font-medium text-slate-500">Đánh giá phòng khám</span>
          <span className="inline-flex items-center gap-1 text-lg font-bold text-amber-600">
            <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
            {thong_ke.totalReviews > 0
              ? `${Number(thong_ke.averageClinicRating).toFixed(1)} (${thong_ke.totalReviews} lượt đánh giá)`
              : 'Chưa có'}
          </span>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* SƠ ĐỒ LỊCH HẸN VỚI BỘ LỌC 3 OPTION */}
        <div className="bg-white rounded-[20px] border border-sky-200 p-5 shadow-[0_8px_22px_rgba(2,132,199,0.08)] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-sky-100">
            <div>
              <h2 className="font-bold text-sky-950 text-base">
                {che_do_loc === '7days' && 'Lịch hẹn 7 ngày gần nhất'}
                {che_do_loc === 'month' && `Lịch hẹn Tháng ${thang_chon}/${nam_chon}`}
                {che_do_loc === 'year' && `Lịch hẹn Năm ${nam_chon}`}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Tổng cộng: <strong className="text-sky-600 font-semibold">{tong_lich_hen_ky}</strong> lịch hẹn
              </p>
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-sky-50 border border-sky-200 rounded-full text-xs font-medium self-start sm:self-auto">
              <span className="text-sky-800 font-semibold px-2 flex items-center gap-1">
                <Filter className="w-3.5 h-3.5 text-sky-600" />
                Bộ lọc:
              </span>
              <button
                type="button"
                onClick={() => dat_che_do_loc('7days')}
                className={`px-3 py-1 rounded-full transition-all cursor-pointer ${
                  che_do_loc === '7days'
                    ? 'bg-emerald-500 text-white font-bold shadow-xs'
                    : 'text-slate-600 hover:text-sky-900'
                }`}
              >
                7 ngày
              </button>
              <button
                type="button"
                onClick={() => dat_che_do_loc('month')}
                className={`px-3 py-1 rounded-full transition-all cursor-pointer ${
                  che_do_loc === 'month'
                    ? 'bg-emerald-500 text-white font-bold shadow-xs'
                    : 'text-slate-600 hover:text-sky-900'
                }`}
              >
                Theo tháng
              </button>
              <button
                type="button"
                onClick={() => dat_che_do_loc('year')}
                className={`px-3 py-1 rounded-full transition-all cursor-pointer ${
                  che_do_loc === 'year'
                    ? 'bg-emerald-500 text-white font-bold shadow-xs'
                    : 'text-slate-600 hover:text-sky-900'
                }`}
              >
                Theo năm
              </button>
            </div>
          </div>

          {che_do_loc === 'month' && (
            <div className="flex flex-wrap items-center gap-3 bg-sky-50/70 p-2.5 rounded-xl border border-sky-100 text-xs">
              <span className="font-semibold text-sky-900 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-sky-600" />
                Chọn thời gian:
              </span>
              <div className="flex items-center gap-1.5">
                <label className="text-slate-600 font-medium">Tháng:</label>
                <select
                  value={thang_chon}
                  onChange={(e) => dat_thang_chon(Number(e.target.value))}
                  className="px-2.5 py-1 bg-white border border-slate-300 rounded-lg font-medium text-slate-800"
                >
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((th) => (
                    <option key={th} value={th}>
                      Tháng {th}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-1.5">
                <label className="text-slate-600 font-medium">Năm:</label>
                <select
                  value={nam_chon}
                  onChange={(e) => dat_nam_chon(Number(e.target.value))}
                  className="px-2.5 py-1 bg-white border border-slate-300 rounded-lg font-medium text-slate-800"
                >
                  {danh_sach_nam.map((nam) => (
                    <option key={nam} value={nam}>
                      Năm {nam}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {che_do_loc === 'year' && (
            <div className="flex flex-wrap items-center gap-3 bg-sky-50/70 p-2.5 rounded-xl border border-sky-100 text-xs">
              <span className="font-semibold text-sky-900 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-sky-600" />
                Chọn thời gian:
              </span>
              <div className="flex items-center gap-1.5">
                <label className="text-slate-600 font-medium">Năm:</label>
                <select
                  value={nam_chon}
                  onChange={(e) => dat_nam_chon(Number(e.target.value))}
                  className="px-2.5 py-1 bg-white border border-slate-300 rounded-lg font-medium text-slate-800"
                >
                  {danh_sach_nam.map((nam) => (
                    <option key={nam} value={nam}>
                      Năm {nam}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {dang_tai_bieu_do ? (
            <div className="h-48 flex items-center justify-center text-slate-400 text-xs">
              Đang tải dữ liệu biểu đồ...
            </div>
          ) : danh_sach_cot.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-slate-400 text-xs">
              Không có dữ liệu trong khoảng thời gian này
            </div>
          ) : (
            <div className="flex items-end gap-1 sm:gap-2 h-48 pt-4 overflow-x-auto pb-1">
              {danh_sach_cot.map((cot, idx) => {
                const chieu_cao = cot.count > 0 ? Math.round((cot.count / gia_tri_lon_nhat) * 100) : 0;
                const co_so_lieu = cot.count > 0;
                return (
                  <div
                    key={cot.fullDate || cot.label || idx}
                    className="flex-1 min-w-[14px] max-w-[48px] flex flex-col items-center gap-1.5 h-full justify-end group relative"
                    title={`${cot.fullDate || cot.label}: ${cot.count} lịch hẹn`}
                  >
                    <span
                      className={`text-[10px] sm:text-[11px] font-semibold transition-opacity ${
                        co_so_lieu
                          ? 'text-slate-800 opacity-100'
                          : che_do_loc === 'month'
                            ? 'opacity-0 group-hover:opacity-100 text-slate-400 text-[9px]'
                            : 'text-slate-400'
                      }`}
                    >
                      {cot.count}
                    </span>
                    <div
                      className={`w-full rounded-t-md transition-all ${
                        co_so_lieu
                          ? 'bg-sky-500 group-hover:bg-sky-600 shadow-xs'
                          : 'bg-slate-200 group-hover:bg-slate-300'
                      }`}
                      style={{ height: `${Math.max(6, chieu_cao)}%` }}
                    />
                    <span
                      className={`text-[9px] sm:text-[11px] truncate transition-colors ${
                        co_so_lieu ? 'text-slate-700 font-semibold' : 'text-slate-400'
                      }`}
                    >
                      {cot.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* BẢNG DOANH THU THEO CHUYÊN KHOA */}
        <div className="bg-white rounded-[20px] border border-sky-200 p-5 shadow-[0_8px_22px_rgba(2,132,199,0.08)]">
          <h2 className="font-bold text-sky-950 mb-4">Doanh thu theo chuyên khoa</h2>
          <div className="space-y-3">
            {(thong_ke.revenueBySpecialty || []).map((ck) => (
              <div
                key={ck.specialtyName}
                className="flex items-center justify-between py-2 border-b border-sky-100 last:border-0 text-sm"
              >
                <div>
                  <p className="font-semibold text-sky-950">{ck.specialtyName}</p>
                  <p className="text-xs text-slate-500">{ck.appointmentCount} lịch hẹn</p>
                </div>
                <span className="font-semibold text-emerald-600">{dinh_dang_tien_vnd(ck.revenue)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* BẢNG HIỆU SUẤT & ĐÁNH GIÁ THEO BÁC SĨ */}
      {(thong_ke.doctorPerformance || []).length > 0 && (
        <div className="bg-white rounded-[20px] border border-sky-200 shadow-[0_8px_22px_rgba(2,132,199,0.08)] overflow-hidden">
          <div className="px-5 py-4 border-b border-sky-100">
            <h2 className="font-bold text-sky-950">Hiệu suất khám & Đánh giá theo bác sĩ</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
            <thead className="bg-sky-50/80 text-sky-900 border-b border-sky-200">
              <tr>
                <th className="px-4 py-3">Bác sĩ</th>
                <th className="px-4 py-3">Chuyên khoa</th>
                <th className="px-4 py-3 text-center">Tổng lịch</th>
                <th className="px-4 py-3 text-center">Hoàn tất</th>
                <th className="px-4 py-3 text-center">Hủy / NoShow</th>
                <th className="px-4 py-3 text-center">Đánh giá</th>
                <th className="px-4 py-3 text-right">Doanh thu thực tế</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {thong_ke.doctorPerformance.map((bs) => (
                <tr key={bs.doctorId} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-semibold text-slate-900">{bs.doctorName}</td>
                  <td className="px-4 py-3 text-slate-600">{bs.specialtyName}</td>
                  <td className="px-4 py-3 text-center font-medium">{bs.totalAppointments}</td>
                  <td className="px-4 py-3 text-center font-semibold text-emerald-700">
                    {bs.completedAppointments}
                  </td>
                  <td className="px-4 py-3 text-center text-slate-600">
                    {bs.cancelledAppointments} / {bs.noShowAppointments}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {bs.reviewCount > 0 ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                        {Number(bs.averageRating).toFixed(1)} ({bs.reviewCount})
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">Chưa có</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-emerald-600">
                    {dinh_dang_tien_vnd(bs.revenue)}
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
