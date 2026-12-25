import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bell,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Download,
  FileText,
  History,
  QrCode,
  Star,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { lich_hen_api } from '../../services/lich_hen_api';
import { benh_an_api } from '../../services/benh_an_api';
import { ca_lam_viec_api } from '../../services/ca_lam_viec_api';
import { hoa_don_api } from '../../services/hoa_don_api';
import { danh_gia_api } from '../../services/danh_gia_api';
import { ket_noi_realtime } from '../../services/realtime_client';
import { use_thong_bao } from '../../hooks/use_thong_bao';
import { TRANG_THAI_HOA_DON } from '../../constants/hang_so';
import { dinh_dang_gio, dinh_dang_ngay, lay_ngay_hom_nay_iso } from '../../utils/dinh_dang_ngay';
import { dinh_dang_ten_hoc_vi_bac_si } from '../../utils/anh_bac_si';
import TrangThaiBadge from '../../components/chung/TrangThaiBadge';
import KhungTaiTrang from '../../components/chung/KhungTaiTrang';
import ModalNhatKyLichHen from '../../components/chung/ModalNhatKyLichHen';
import CongThanhToanModal from '../../components/chung/CongThanhToanModal';

export default function LichSuDatKhamPage() {
  const [danh_sach_lich_hen, dat_danh_sach_lich_hen] = useState([]);
  const [nhac_lich, dat_nhac_lich] = useState([]);
  const [ban_do_hang_doi, dat_ban_do_hang_doi] = useState({});
  const [bo_loc_nguoi_kham, dat_bo_loc_nguoi_kham] = useState('all');
  const [dang_tai, dat_dang_tai] = useState(true);

  const [anh_qr_url, dat_anh_qr_url] = useState(null);
  const [lich_hen_dang_xem, dat_lich_hen_dang_xem] = useState(null);
  const [benh_an_dang_xem, dat_benh_an_dang_xem] = useState(null);
  const [ca_kham_benh_an, dat_ca_kham_benh_an] = useState(null);
  const [lich_hen_nhat_ky, dat_lich_hen_nhat_ky] = useState(null);

  // Modal đánh giá bác sĩ
  const [lich_hen_danh_gia, dat_lich_hen_danh_gia] = useState(null);
  const [so_sao_chon, dat_so_sao_chon] = useState(5);
  const [nhan_xet, dat_nhan_xet] = useState('');
  const [dang_gui_danh_gia, dat_dang_gui_danh_gia] = useState(false);

  // Modal đổi lịch hẹn (UC-07a)
  const [lh_doi_lich, dat_lh_doi_lich] = useState(null);
  const [ngay_doi_lich, dat_ngay_doi_lich] = useState('');
  const [ds_ca_doi_lich, dat_ds_ca_doi_lich] = useState([]);
  const [ca_doi_chon, dat_ca_doi_chon] = useState('');
  const [ly_do_doi_lich, dat_ly_do_doi_lich] = useState('');
  const [dang_tai_ca_doi, dat_dang_tai_ca_doi] = useState(false);
  const [dang_gui_doi, dat_dang_gui_doi] = useState(false);

  // Modal thanh toán online cho lịch chưa thu (UC-06 / UC-10)
  const [lh_thanh_toan, dat_lh_thanh_toan] = useState(null);
  const [dang_thanh_toan, dat_dang_thanh_toan] = useState(false);

  const { hien_thong_bao } = use_thong_bao();
  const hom_nay_iso = lay_ngay_hom_nay_iso();

  const tai_hang_doi_cho_cac_ca_checkin = useCallback(async (ds_lich_hen) => {
    const ca_checkin_hom_nay = ds_lich_hen.filter(
      (lh) => lh.status === 'CheckedIn' && String(lh.workDate).slice(0, 10) === hom_nay_iso
    );
    if (ca_checkin_hom_nay.length === 0) {
      dat_ban_do_hang_doi({});
      return;
    }

    const ma_bs_duy_nhat = [...new Set(ca_checkin_hom_nay.map((lh) => lh.doctorId))];
    const ban_do_moi = {};
    await Promise.all(
      ma_bs_duy_nhat.map(async (ma_bs) => {
        try {
          const res = await lich_hen_api.lay_hang_doi({ doctorId: ma_bs, date: hom_nay_iso });
          if (res.data) ban_do_moi[ma_bs] = res.data;
        } catch {
          // Bỏ qua nếu không tải được hàng đợi
        }
      })
    );
    dat_ban_do_hang_doi(ban_do_moi);
  }, [hom_nay_iso]);

  const tai_lich_su = useCallback(async (an_loading = false) => {
    if (!an_loading) dat_dang_tai(true);
    try {
      const [res_ls, res_nl] = await Promise.all([
        lich_hen_api.lay_lich_su_cua_toi(),
        lich_hen_api.lay_nhac_lich_cua_toi().catch(() => ({ data: [] })),
      ]);
      const ds = res_ls.data || [];
      dat_danh_sach_lich_hen(ds);
      dat_nhac_lich(res_nl.data || []);
      await tai_hang_doi_cho_cac_ca_checkin(ds);
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    } finally {
      if (!an_loading) dat_dang_tai(false);
    }
  }, [hien_thong_bao, tai_hang_doi_cho_cac_ca_checkin]);

  useEffect(() => {
    tai_lich_su();
  }, [tai_lich_su]);

  useEffect(() => {
    return () => {
      if (anh_qr_url) URL.revokeObjectURL(anh_qr_url);
    };
  }, [anh_qr_url]);

  // Cập nhật hàng đợi & trạng thái lịch hẹn theo thời gian thực qua SignalR
  useEffect(() => {
    return ket_noi_realtime({
      on_lich_hen_cap_nhat: () => {
        tai_lich_su(true);
      },
      on_hang_doi: () => {
        tai_lich_su(true);
      },
    });
  }, [tai_lich_su]);

  const danh_sach_nguoi_kham = useMemo(() => {
    const map_nt = new Map();
    danh_sach_lich_hen.forEach((lh) => {
      if (lh.familyMemberId && lh.familyMemberName) {
        map_nt.set(String(lh.familyMemberId), `${lh.familyMemberName} (${lh.familyMemberRelationship || 'Người thân'})`);
      }
    });
    return Array.from(map_nt.entries());
  }, [danh_sach_lich_hen]);

  const danh_sach_loc = useMemo(() => {
    if (bo_loc_nguoi_kham === 'all') return danh_sach_lich_hen;
    if (bo_loc_nguoi_kham === 'self') return danh_sach_lich_hen.filter((lh) => !lh.familyMemberId);
    return danh_sach_lich_hen.filter((lh) => String(lh.familyMemberId) === bo_loc_nguoi_kham);
  }, [danh_sach_lich_hen, bo_loc_nguoi_kham]);

  async function xu_ly_xem_qr(lich_hen) {
    try {
      const blob = await lich_hen_api.lay_anh_qr_blob(lich_hen.appointmentId);
      const duong_dan = URL.createObjectURL(blob);
      dat_anh_qr_url(duong_dan);
      dat_lich_hen_dang_xem(lich_hen);
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    }
  }

  async function xu_ly_xem_benh_an(lich_hen) {
    try {
      const res = await benh_an_api.lay_theo_lich_hen(lich_hen.appointmentId);
      dat_ca_kham_benh_an(lich_hen);
      dat_benh_an_dang_xem(res.data);
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    }
  }

  function dong_modal_benh_an() {
    dat_benh_an_dang_xem(null);
    dat_ca_kham_benh_an(null);
  }

  async function xu_ly_huy_lich(ma_lich_hen) {
    const ly_do = window.prompt('Nhập lý do hủy lịch hẹn (không bắt buộc):');
    if (ly_do === null) return;

    try {
      const res = await lich_hen_api.huy_lich(ma_lich_hen, ly_do);
      const da_hoan = res.data?.invoiceStatus === 'Refunded';
      hien_thong_bao(
        da_hoan
          ? 'Đã hủy lịch hẹn và hoàn tiền tự động cho hóa đơn đã thanh toán!'
          : 'Đã hủy lịch hẹn thành công.'
      );
      await tai_lich_su(true);
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    }
  }

  async function xu_ly_xac_nhan_tai_kham(ma_lich_hen) {
    try {
      const res = await lich_hen_api.xac_nhan_tai_kham(ma_lich_hen);
      hien_thong_bao(res.message || 'Xác nhận lịch tái khám thành công!');
      await tai_lich_su(true);
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    }
  }

  useEffect(() => {
    if (!lh_doi_lich || !ngay_doi_lich) {
      dat_ds_ca_doi_lich([]);
      dat_ca_doi_chon('');
      return;
    }

    dat_dang_tai_ca_doi(true);
    ca_lam_viec_api
      .lay_theo_bac_si(lh_doi_lich.doctorId, ngay_doi_lich, true)
      .then((res) => {
        const danh_sach_trong = (res.data || []).filter(
          (c) => c.isAvailable && c.scheduleId !== lh_doi_lich.scheduleId
        );
        dat_ds_ca_doi_lich(danh_sach_trong);
        dat_ca_doi_chon(danh_sach_trong.length > 0 ? String(danh_sach_trong[0].scheduleId) : '');
      })
      .catch(() => dat_ds_ca_doi_lich([]))
      .finally(() => dat_dang_tai_ca_doi(false));
  }, [lh_doi_lich, ngay_doi_lich]);

  function mo_modal_doi_lich(lh) {
    dat_lh_doi_lich(lh);
    dat_ngay_doi_lich(lh.workDate ? String(lh.workDate).slice(0, 10) : hom_nay_iso);
    dat_ly_do_doi_lich('');
  }

  async function xu_ly_gui_doi_lich(su_kien) {
    su_kien.preventDefault();
    if (!lh_doi_lich || !ca_doi_chon) {
      hien_thong_bao('Vui lòng chọn khung giờ mới.', 'error');
      return;
    }

    dat_dang_gui_doi(true);
    try {
      const res = await lich_hen_api.doi_lich(
        lh_doi_lich.appointmentId,
        Number(ca_doi_chon),
        ly_do_doi_lich.trim() || null
      );
      hien_thong_bao(res.message || 'Đổi lịch khám thành công!');
      dat_lh_doi_lich(null);
      await tai_lich_su(true);
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    } finally {
      dat_dang_gui_doi(false);
    }
  }

  async function xu_ly_thanh_toan_online(tham_so_tt) {
    if (!lh_thanh_toan) return;
    dat_dang_thanh_toan(true);
    try {
      const res = await hoa_don_api.thanh_toan_truc_tuyen(lh_thanh_toan.appointmentId, {
        paymentMethod: tham_so_tt.paymentMethod,
        simulateSuccess: tham_so_tt.simulateSuccess,
      });
      hien_thong_bao(res.message || 'Thanh toán trực tuyến thành công!');
      dat_lh_thanh_toan(null);
      await tai_lich_su(true);
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
      dat_lh_thanh_toan(null);
    } finally {
      dat_dang_thanh_toan(false);
    }
  }

  async function xu_ly_tai_hoa_don_pdf(lh) {
    try {
      const blob = await hoa_don_api.tai_pdf_blob(lh.appointmentId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `HoaDon_${lh.appointmentCode}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (loi) {
      hien_thong_bao(loi.message || 'Không thể tải hóa đơn PDF.', 'error');
    }
  }

  async function xu_ly_tai_benh_an_pdf(lh) {
    try {
      const blob = await benh_an_api.tai_pdf_blob(lh.appointmentId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `BenhAn_${lh.appointmentCode}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (loi) {
      hien_thong_bao(loi.message || 'Không thể tải bệnh án PDF.', 'error');
    }
  }

  function dong_modal_qr() {
    if (anh_qr_url) URL.revokeObjectURL(anh_qr_url);
    dat_anh_qr_url(null);
    dat_lich_hen_dang_xem(null);
  }

  function mo_modal_danh_gia(lh) {
    dat_lich_hen_danh_gia(lh);
    dat_so_sao_chon(5);
    dat_nhan_xet('');
  }

  async function xu_ly_gui_danh_gia(su_kien) {
    su_kien.preventDefault();
    if (!lich_hen_danh_gia) return;
    dat_dang_gui_danh_gia(true);
    try {
      await danh_gia_api.tao_moi({
        appointmentId: lich_hen_danh_gia.appointmentId,
        rating: so_sao_chon,
        comment: nhan_xet.trim() || null,
      });
      hien_thong_bao('Cảm ơn bạn đã gửi đánh giá bác sĩ!');
      dat_lich_hen_danh_gia(null);
      await tai_lich_su(true);
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
    } finally {
      dat_dang_gui_danh_gia(false);
    }
  }

  if (dang_tai) return <KhungTaiTrang />;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-sky-950">Lịch sử đặt lịch khám của tôi</h1>
        {danh_sach_nguoi_kham.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => dat_bo_loc_nguoi_kham('all')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${
                bo_loc_nguoi_kham === 'all'
                  ? 'bg-emerald-500 text-white border-emerald-500'
                  : 'bg-white text-slate-600 border-sky-200 hover:bg-sky-50'
              }`}
            >
              Tất cả
            </button>
            <button
              type="button"
              onClick={() => dat_bo_loc_nguoi_kham('self')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${
                bo_loc_nguoi_kham === 'self'
                  ? 'bg-emerald-500 text-white border-emerald-500'
                  : 'bg-white text-slate-600 border-sky-200 hover:bg-sky-50'
              }`}
            >
              Bản thân
            </button>
            {danh_sach_nguoi_kham.map(([id_nt, nhan]) => (
              <button
                key={id_nt}
                type="button"
                onClick={() => dat_bo_loc_nguoi_kham(id_nt)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${
                  bo_loc_nguoi_kham === id_nt
                    ? 'bg-emerald-500 text-white border-emerald-500'
                    : 'bg-white text-slate-600 border-sky-200 hover:bg-sky-50'
                }`}
              >
                {nhan}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Nhắc lịch khám & tái khám sắp tới */}
      {nhac_lich.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-2">
          <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
            <Bell className="w-4 h-4 text-amber-600" />
            <span>Nhắc lịch khám & tái khám sắp tới</span>
          </div>
          <ul className="space-y-1.5 text-xs sm:text-sm text-amber-950">
            {nhac_lich.map((nl, idx) => (
              <li key={`${nl.type}-${nl.appointmentId}-${idx}`} className="flex items-start gap-2">
                <span
                  className={`mt-0.5 px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                    nl.type === 'FollowUp'
                      ? 'bg-sky-100 text-sky-800'
                      : 'bg-amber-200 text-amber-900'
                  }`}
                >
                  {nl.type === 'FollowUp' ? 'Tái khám' : 'Sắp khám'}
                </span>
                <span>{nl.message}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {danh_sach_loc.length === 0 ? (
        <div className="bg-white rounded-[20px] border border-sky-200 p-10 text-center text-slate-500 shadow-[0_8px_22px_rgba(2,132,199,0.08)]">
          Bạn chưa có lịch hẹn khám bệnh nào phù hợp bộ lọc.
        </div>
      ) : (
        <div className="space-y-4">
          {danh_sach_loc.map((lh) => {
            const hang_doi =
              lh.status === 'CheckedIn' && String(lh.workDate).slice(0, 10) === hom_nay_iso
                ? ban_do_hang_doi[lh.doctorId]
                : null;

            return (
              <div
                key={lh.appointmentId}
                className="bg-white rounded-[20px] border border-sky-200 p-5 shadow-[0_8px_22px_rgba(2,132,199,0.08)] space-y-3"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-sky-700">
                        {lh.appointmentCode}
                      </span>
                      <TrangThaiBadge trang_thai={lh.status} />
                      {lh.invoiceStatus && TRANG_THAI_HOA_DON[lh.invoiceStatus] && (
                        <span
                          className={`px-2.5 py-0.5 text-xs font-semibold border bo-goc-huy-hieu ${
                            TRANG_THAI_HOA_DON[lh.invoiceStatus].mau
                          }`}
                        >
                          HĐ: {TRANG_THAI_HOA_DON[lh.invoiceStatus].nhan}
                        </span>
                      )}
                      {lh.queueNumber && lh.status === 'CheckedIn' && (
                        <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-xs font-extrabold">
                          STT #{String(lh.queueNumber).padStart(2, '0')}
                        </span>
                      )}
                      {lh.familyMemberName && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-purple-50 border border-purple-200 text-purple-800 text-xs font-semibold">
                          <Users className="w-3 h-3" />
                          Khám cho: {lh.familyMemberName} ({lh.familyMemberRelationship})
                        </span>
                      )}
                    </div>
                    <p className="font-semibold text-slate-900">
                      {dinh_dang_ten_hoc_vi_bac_si({
                        title: lh.doctorTitle,
                        fullName: lh.doctorName,
                      })}{' '}
                      – {lh.specialtyName}
                    </p>
                    <p className="text-sm text-slate-600">
                      Ngày khám: <strong>{dinh_dang_ngay(lh.workDate)}</strong> | Giờ:{' '}
                      <strong>
                        {dinh_dang_gio(lh.startTime)} - {dinh_dang_gio(lh.endTime)}
                      </strong>{' '}
                      | Phòng: {lh.clinicRoom || 'Đang cập nhật'}
                    </p>
                    {(lh.invoiceStatus === 'Paid' || lh.invoiceStatus === 'Refunded') && (
                      <p className="text-sm text-emerald-700 font-medium">
                        {lh.invoiceStatus === 'Refunded' ? 'Phí khám (đã hoàn tiền):' : 'Phí khám đã thanh toán:'}{' '}
                        {Number(lh.fee || 0).toLocaleString('vi-VN')}đ
                      </p>
                    )}
                    {lh.symptom?.toLowerCase().includes('tái khám') && (
                      <p className="text-sm text-amber-700 font-medium">
                        Ghi chú: Tái khám ({lh.symptom})
                      </p>
                    )}
                    {lh.cancelReason && lh.status === 'Cancelled' && (
                      <p className="text-xs text-rose-600">Lý do hủy: {lh.cancelReason}</p>
                    )}
                    {lh.status === 'Cancelled' && lh.invoiceStatus === 'Refunded' && (
                      <p className="text-xs text-sky-700 font-semibold">
                        Hóa đơn đã được hoàn tiền tự động (100%) theo quy định hủy lịch.
                      </p>
                    )}
                    {lh.hasRescheduleProposal && (
                      <p className="text-xs text-amber-700 font-medium">
                        Bác sĩ đã gửi đề xuất điều phối lịch: {lh.proposalReason || 'Chờ Quản trị viên xử lý'}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {lh.status === 'Pending' && (
                      <>
                        <button
                          type="button"
                          onClick={() => xu_ly_xac_nhan_tai_kham(lh.appointmentId)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          Xác nhận tái khám
                        </button>
                        <button
                          type="button"
                          onClick={() => xu_ly_huy_lich(lh.appointmentId)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 text-rose-700 text-sm font-medium hover:bg-rose-100 cursor-pointer"
                        >
                          <XCircle className="w-4 h-4" />
                          Hủy lịch
                        </button>
                      </>
                    )}
                    {lh.status === 'Confirmed' && (
                      <>
                        <button
                          type="button"
                          onClick={() => xu_ly_xem_qr(lh)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-50 text-sky-700 text-sm font-medium hover:bg-sky-100 cursor-pointer"
                        >
                          <QrCode className="w-4 h-4" />
                          Mã QR
                        </button>
                        <button
                          type="button"
                          onClick={() => mo_modal_doi_lich(lh)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 text-indigo-700 text-sm font-medium hover:bg-indigo-100 cursor-pointer"
                        >
                          <CalendarClock className="w-4 h-4" />
                          Đổi lịch
                        </button>
                        <button
                          type="button"
                          onClick={() => xu_ly_huy_lich(lh.appointmentId)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 text-rose-700 text-sm font-medium hover:bg-rose-100 cursor-pointer"
                        >
                          <XCircle className="w-4 h-4" />
                          Hủy lịch
                        </button>
                      </>
                    )}
                    {lh.invoiceStatus === 'Unpaid' &&
                      (lh.status === 'Confirmed' || lh.status === 'CheckedIn') && (
                        <button
                          type="button"
                          onClick={() => dat_lh_thanh_toan(lh)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 cursor-pointer"
                        >
                          <CreditCard className="w-4 h-4" />
                          Thanh toán online
                        </button>
                      )}
                    {lh.invoiceId && (lh.invoiceStatus === 'Paid' || lh.invoiceStatus === 'Refunded') && (
                      <button
                        type="button"
                        onClick={() => xu_ly_tai_hoa_don_pdf(lh)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                        Hóa đơn PDF
                      </button>
                    )}
                    {lh.hasMedicalRecord && (
                      <>
                        <button
                          type="button"
                          onClick={() => xu_ly_xem_benh_an(lh)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 text-emerald-700 text-sm font-medium hover:bg-emerald-100 cursor-pointer"
                        >
                          <FileText className="w-4 h-4" />
                          Xem bệnh án
                        </button>
                        <button
                          type="button"
                          onClick={() => xu_ly_tai_benh_an_pdf(lh)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 text-sm font-medium hover:bg-emerald-100 cursor-pointer"
                        >
                          <Download className="w-4 h-4" />
                          Bệnh án PDF
                        </button>
                      </>
                    )}
                    {lh.status === 'Completed' && !lh.hasReview && (
                      <button
                        type="button"
                        onClick={() => mo_modal_danh_gia(lh)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 text-sm font-medium hover:bg-amber-100 cursor-pointer"
                      >
                        <Star className="w-4 h-4" />
                        Đánh giá BS
                      </button>
                    )}
                    {lh.hasReview && (
                      <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-50 text-amber-700 text-xs font-bold border border-amber-200">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                        {lh.reviewRating}/5 Đã đánh giá
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => dat_lich_hen_nhat_ky(lh)}
                      title="Xem nhật ký lịch hẹn"
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-medium hover:bg-slate-50 cursor-pointer"
                    >
                      <History className="w-3.5 h-3.5" />
                      Nhật ký
                    </button>
                  </div>
                </div>

                {/* Khối hiển thị hàng đợi trực tuyến khi đã Check-in hôm nay */}
                {hang_doi && (
                  <div className="bg-indigo-50/80 border border-indigo-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
                    <div className="flex flex-wrap items-center gap-3 text-indigo-950">
                      <span>
                        Phòng <strong>{hang_doi.clinicRoom || lh.clinicRoom}</strong> — Đang khám:{' '}
                        <strong className="text-indigo-700">
                          {hang_doi.currentServing
                            ? `STT #${String(hang_doi.currentServing.queueNumber).padStart(2, '0')}`
                            : 'Chưa gọi'}
                        </strong>
                      </span>
                      {hang_doi.patientsAhead === 0 ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white font-bold text-xs">
                          Đến lượt của bạn!
                        </span>
                      ) : hang_doi.patientsAhead > 0 ? (
                        <span>
                          Còn <strong>{hang_doi.patientsAhead}</strong> lượt trước bạn (ước tính ~
                          <strong>{hang_doi.estimatedWaitMinutes} phút</strong>)
                        </span>
                      ) : null}
                    </div>
                    <span className="text-xs text-indigo-700">
                      Đã khám xong hôm nay: {hang_doi.completedCount}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal QR */}
      {anh_qr_url && lich_hen_dang_xem && (
        <div className="fixed inset-0 z-50 bg-sky-950/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-[24px] border border-sky-200 shadow-2xl max-w-sm w-full p-6 text-center relative">
            <button
              type="button"
              onClick={dong_modal_qr}
              className="absolute top-4 right-4 p-1 rounded-full text-slate-400 hover:text-sky-700 hover:bg-sky-50 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-sky-950">Mã QR Check-in</h3>
            <p className="text-sm text-slate-500 mt-1">{lich_hen_dang_xem.appointmentCode}</p>
            <img
              src={anh_qr_url}
              alt="Mã QR lịch hẹn"
              className="w-52 h-52 mx-auto my-4 border border-sky-200 rounded-2xl p-2"
            />
            <p className="text-xs text-slate-500">
              Xuất trình mã này cho bác sĩ hoặc lễ tân vào ngày khám{' '}
              <strong>{dinh_dang_ngay(lich_hen_dang_xem.workDate)}</strong> để nhận số thứ tự khám.
            </p>
          </div>
        </div>
      )}

      {/* Modal Đánh giá bác sĩ */}
      {lich_hen_danh_gia && (
        <div className="fixed inset-0 z-50 bg-sky-950/55 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={xu_ly_gui_danh_gia}
            className="bg-white rounded-[24px] border border-sky-200 max-w-md w-full p-6 relative space-y-4 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => dat_lich_hen_danh_gia(null)}
              className="absolute top-4 right-4 p-1 rounded-full text-slate-400 hover:text-sky-700 hover:bg-sky-50 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div>
              <h3 className="text-lg font-bold text-sky-950">Đánh giá chất lượng khám</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {lich_hen_danh_gia.doctorName} ({lich_hen_danh_gia.specialtyName}) ·{' '}
                {lich_hen_danh_gia.appointmentCode}
              </p>
            </div>

            <div className="flex flex-col items-center py-2 space-y-2">
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((sao) => (
                  <button
                    key={sao}
                    type="button"
                    onClick={() => dat_so_sao_chon(sao)}
                    className="p-1 cursor-pointer transition-transform hover:scale-110"
                    aria-label={`${sao} sao`}
                  >
                    <Star
                      className={`w-8 h-8 ${
                        sao <= so_sao_chon
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-slate-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <p className="text-xs font-semibold text-amber-700">
                {so_sao_chon === 5
                  ? 'Rất hài lòng'
                  : so_sao_chon === 4
                    ? 'Hài lòng'
                    : so_sao_chon === 3
                      ? 'Bình thường'
                      : so_sao_chon === 2
                        ? 'Chưa hài lòng'
                        : 'Cần cải thiện nhiều'}
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Nhận xét của bạn (không bắt buộc)
              </label>
              <textarea
                rows={3}
                maxLength={1000}
                value={nhan_xet}
                onChange={(e) => dat_nhan_xet(e.target.value)}
                placeholder="Chia sẻ trải nghiệm khám bệnh, thái độ phục vụ, thời gian chờ..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => dat_lich_hen_danh_gia(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={dang_gui_danh_gia}
                className="px-5 py-2 rounded-xl bg-amber-500 text-white text-sm font-semibold hover:bg-amber-600 disabled:opacity-50 cursor-pointer"
              >
                {dang_gui_danh_gia ? 'Đang gửi...' : 'Gửi đánh giá'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Bệnh án */}
      {benh_an_dang_xem && (
        <div className="fixed inset-0 z-50 bg-sky-950/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-[24px] border border-sky-200 shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-sky-100 pb-3">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-sky-600" />
                <h3 className="text-lg font-bold text-sky-950">
                  Chi tiết bệnh án – {benh_an_dang_xem.appointmentCode}
                </h3>
                {ca_kham_benh_an?.status && (
                  <TrangThaiBadge trang_thai={ca_kham_benh_an.status} />
                )}
              </div>
              <button
                type="button"
                onClick={dong_modal_benh_an}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Họ và tên bệnh nhân
                </label>
                <input
                  type="text"
                  readOnly
                  value={
                    benh_an_dang_xem.familyMemberName
                      ? `${benh_an_dang_xem.familyMemberName} (${benh_an_dang_xem.familyMemberRelationship})`
                      : benh_an_dang_xem.patientName || ca_kham_benh_an?.patientName || ''
                  }
                  className="w-full px-3 py-2 border border-slate-300 bg-slate-50 text-sm text-slate-900 font-medium focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Ngày giờ khám
                </label>
                <input
                  type="text"
                  readOnly
                  value={
                    ca_kham_benh_an
                      ? `${dinh_dang_ngay(ca_kham_benh_an.workDate)} | ${dinh_dang_gio(ca_kham_benh_an.startTime)} - ${dinh_dang_gio(ca_kham_benh_an.endTime)}`
                      : dinh_dang_ngay(benh_an_dang_xem.workDate)
                  }
                  className="w-full px-3 py-2 border border-slate-300 bg-slate-50 text-sm text-slate-900 font-medium focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Bác sĩ phụ trách / Chuyên khoa
                </label>
                <input
                  type="text"
                  readOnly
                  value={`${benh_an_dang_xem.doctorName || ca_kham_benh_an?.doctorName || ''}${benh_an_dang_xem.specialtyName || ca_kham_benh_an?.specialtyName ? ` – ${benh_an_dang_xem.specialtyName || ca_kham_benh_an?.specialtyName}` : ''}`}
                  className="w-full px-3 py-2 border border-slate-300 bg-slate-50 text-sm text-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Phòng khám
                </label>
                <input
                  type="text"
                  readOnly
                  value={ca_kham_benh_an?.clinicRoom || 'Đang cập nhật'}
                  className="w-full px-3 py-2 border border-slate-300 bg-slate-50 text-sm text-slate-900 focus:outline-none"
                />
              </div>
            </div>

            {ca_kham_benh_an?.symptom && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Triệu chứng ban đầu
                </label>
                <input
                  type="text"
                  readOnly
                  value={ca_kham_benh_an.symptom}
                  className="w-full px-3 py-2 border border-slate-300 bg-slate-50 text-sm text-slate-900 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Chẩn đoán
              </label>
              <textarea
                rows={2}
                readOnly
                value={benh_an_dang_xem.diagnosis || 'Chưa cập nhật chẩn đoán'}
                className="w-full px-3 py-2 border border-slate-300 bg-slate-50 text-sm text-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Toa thuốc / Đơn thuốc
              </label>
              <textarea
                rows={3}
                readOnly
                value={benh_an_dang_xem.prescription || 'Không kê toa thuốc'}
                className="w-full px-3 py-2 border border-slate-300 bg-slate-50 text-sm text-slate-900 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Lời dặn / Ghi chú của bác sĩ
                </label>
                <input
                  type="text"
                  readOnly
                  value={benh_an_dang_xem.notes || 'Không có ghi chú'}
                  className="w-full px-3 py-2 border border-slate-300 bg-slate-50 text-sm text-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Ngày tái khám dự kiến
                </label>
                <input
                  type="text"
                  readOnly
                  value={
                    benh_an_dang_xem.followUpDate
                      ? dinh_dang_ngay(benh_an_dang_xem.followUpDate)
                      : 'Không hẹn tái khám'
                  }
                  className="w-full px-3 py-2 border border-slate-300 bg-slate-50 text-sm text-slate-900 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-slate-200">
              {ca_kham_benh_an && (
                <button
                  type="button"
                  onClick={() => xu_ly_tai_benh_an_pdf(ca_kham_benh_an)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 border border-emerald-300 bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100 bo-goc-the"
                >
                  <Download className="w-3.5 h-3.5" />
                  Tải Bệnh án PDF (Server)
                </button>
              )}
              <button
                type="button"
                onClick={dong_modal_benh_an}
                className="px-4 py-2 border border-slate-300 bg-slate-100 text-slate-800 text-xs font-semibold hover:bg-slate-200 cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Đổi lịch khám (UC-07a) */}
      {lh_doi_lich && (
        <div className="fixed inset-0 z-50 bg-sky-950/55 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={xu_ly_gui_doi_lich}
            className="w-full max-w-md bg-white border border-sky-200 p-6 shadow-2xl space-y-4 rounded-[24px]"
          >
            <div className="flex items-start justify-between border-b border-sky-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-sky-950">Đổi lịch khám ({lh_doi_lich.appointmentCode})</h3>
                <p className="text-xs text-slate-500">
                  Bác sĩ giữ nguyên: <strong>{lh_doi_lich.doctorName}</strong> (quy tắc BR03)
                </p>
              </div>
              <button
                type="button"
                onClick={() => dat_lh_doi_lich(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Chọn ngày khám mới *</label>
              <input
                type="date"
                required
                min={hom_nay_iso}
                value={ngay_doi_lich}
                onChange={(e) => dat_ngay_doi_lich(e.target.value)}
                className="w-full px-3.5 py-2 border border-slate-300 text-sm bo-goc-the"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Chọn khung giờ trống mới *</label>
              {dang_tai_ca_doi ? (
                <p className="text-xs text-slate-500">Đang tải khung giờ trống...</p>
              ) : ds_ca_doi_lich.length === 0 ? (
                <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 p-2.5 bo-goc-the">
                  Không có ca trống khác trong ngày này. Vui lòng chọn ngày khác.
                </p>
              ) : (
                <select
                  required
                  value={ca_doi_chon}
                  onChange={(e) => dat_ca_doi_chon(e.target.value)}
                  className="w-full px-3.5 py-2 border border-slate-300 text-sm bo-goc-the"
                >
                  {ds_ca_doi_lich.map((c) => (
                    <option key={c.scheduleId} value={c.scheduleId}>
                      {dinh_dang_gio(c.startTime)} - {dinh_dang_gio(c.endTime)}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Lý do đổi lịch</label>
              <input
                type="text"
                value={ly_do_doi_lich}
                onChange={(e) => dat_ly_do_doi_lich(e.target.value)}
                placeholder="Bận công việc đột xuất..."
                className="w-full px-3.5 py-2 border border-slate-300 text-sm bo-goc-the"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => dat_lh_doi_lich(null)}
                className="px-4 py-2 border border-slate-300 text-slate-700 text-sm hover:bg-slate-50 bo-goc-the"
              >
                Đóng
              </button>
              <button
                type="submit"
                disabled={dang_gui_doi || !ca_doi_chon}
                className="px-4 py-2 bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 disabled:opacity-50 bo-goc-the"
              >
                {dang_gui_doi ? 'Đang đổi lịch...' : 'Xác nhận đổi lịch'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Thanh toán trực tuyến cho hóa đơn Unpaid */}
      <CongThanhToanModal
        mo={Boolean(lh_thanh_toan)}
        phuong_thuc="VNPay"
        cho_phep_chon_kenh
        so_tien={lh_thanh_toan?.fee || 0}
        mo_ta={lh_thanh_toan ? `Thanh toán lịch ${lh_thanh_toan.appointmentCode}` : ''}
        dang_xu_ly={dang_thanh_toan}
        on_dong={() => dat_lh_thanh_toan(null)}
        on_xac_nhan={xu_ly_thanh_toan_online}
      />

      {/* Modal Nhật ký vòng đời */}
      <ModalNhatKyLichHen
        lich_hen={lich_hen_nhat_ky}
        khi_dong={() => dat_lich_hen_nhat_ky(null)}
      />
    </div>
  );
}
