import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CalendarCheck, Clock, Radio, Users } from 'lucide-react';
import { chuyen_khoa_api } from '../../services/chuyen_khoa_api';
import { bac_si_api } from '../../services/bac_si_api';
import { ca_lam_viec_api } from '../../services/ca_lam_viec_api';
import { lich_hen_api } from '../../services/lich_hen_api';
import { nguoi_than_api } from '../../services/nguoi_than_api';
import { ket_noi_realtime } from '../../services/realtime_client';
import { use_xac_thuc } from '../../hooks/use_xac_thuc';
import { use_thong_bao } from '../../hooks/use_thong_bao';
import {
  dinh_dang_gio,
  kiem_tra_khung_gio_da_qua,
  lay_ngay_dat_lich_mac_dinh_iso,
} from '../../utils/dinh_dang_ngay';
import { VAI_TRO } from '../../constants/hang_so';
import ChonNgayTiengViet from '../../components/chung/ChonNgayTiengViet';
import KhungTaiTrang from '../../components/chung/KhungTaiTrang';
import CongThanhToanModal from '../../components/chung/CongThanhToanModal';

export default function DatLichPage() {
  const [danh_sach_chuyen_khoa, dat_danh_sach_chuyen_khoa] = useState([]);
  const [danh_sach_bac_si, dat_danh_sach_bac_si] = useState([]);
  const [ma_chuyen_khoa, dat_ma_chuyen_khoa] = useState('');
  const [ngay_chon, dat_ngay_chon] = useState(lay_ngay_dat_lich_mac_dinh_iso());
  const [danh_sach_khung_gio, dat_danh_sach_khung_gio] = useState([]);
  const [khung_gio_chon, dat_khung_gio_chon] = useState(null);
  const [trieu_chung, dat_trieu_chung] = useState('');
  const [danh_sach_nguoi_than, dat_danh_sach_nguoi_than] = useState([]);
  const [ma_nguoi_than, dat_ma_nguoi_than] = useState('');
  const [ket_noi_truc_tiep, dat_ket_noi_truc_tiep] = useState(false);
  const [dang_tai, dat_dang_tai] = useState(true);
  const [dang_dat_lich, dat_dang_dat_lich] = useState(false);
  const [phuong_thuc_tt, dat_phuong_thuc_tt] = useState('Counter');
  const [mo_cong_tt, dat_mo_cong_tt] = useState(false);

  const { da_dang_nhap, nguoi_dung } = use_xac_thuc();
  const { hien_thong_bao } = use_thong_bao();
  const dieu_huong = useNavigate();

  useEffect(() => {
    async function tai_du_lieu_ban_dau() {
      dat_dang_tai(true);
      try {
        const [kq_ck, kq_bs] = await Promise.all([
          chuyen_khoa_api.lay_danh_sach(),
          bac_si_api.lay_danh_sach({ page: 1, pageSize: 50 }),
        ]);
        dat_danh_sach_chuyen_khoa(kq_ck.data || []);
        dat_danh_sach_bac_si(kq_bs.data?.items || []);
      } catch (loi) {
        hien_thong_bao(loi.message, 'error');
      } finally {
        dat_dang_tai(false);
      }
    }
    tai_du_lieu_ban_dau();
  }, [hien_thong_bao]);

  useEffect(() => {
    if (da_dang_nhap && nguoi_dung?.role === VAI_TRO.BENH_NHAN) {
      nguoi_than_api
        .lay_danh_sach()
        .then((res) => dat_danh_sach_nguoi_than(res.data || []))
        .catch(() => {});
    } else {
      dat_danh_sach_nguoi_than([]);
      dat_ma_nguoi_than('');
    }
  }, [da_dang_nhap, nguoi_dung?.role]);

  const tai_khung_gio = useCallback(async () => {
    const danh_sach_loc = ma_chuyen_khoa
      ? danh_sach_bac_si.filter((bs) => String(bs.specialtyId) === ma_chuyen_khoa)
      : danh_sach_bac_si;

    if (danh_sach_loc.length === 0 || !ngay_chon) {
      dat_danh_sach_khung_gio([]);
      return;
    }

    try {
      const ket_qua = await Promise.all(
        danh_sach_loc.map((bs) => ca_lam_viec_api.lay_theo_bac_si(bs.doctorId, ngay_chon))
      );
      const ban_do_khung_gio = new Map();
      ket_qua.forEach((res) => {
        (res.data || []).forEach((kg) => {
          const khoa_gio = kg.startTime;
          const hien_co = ban_do_khung_gio.get(khoa_gio);
          if (!hien_co || (!hien_co.isAvailable && kg.isAvailable)) {
            ban_do_khung_gio.set(khoa_gio, kg);
          }
        });
      });

      const danh_sach_hop = Array.from(ban_do_khung_gio.values()).sort((a, b) =>
        a.startTime.localeCompare(b.startTime)
      );
      dat_danh_sach_khung_gio(danh_sach_hop);
      dat_khung_gio_chon((hien_tai) => {
        if (!hien_tai) return null;
        const khop = danh_sach_hop.find((x) => x.scheduleId === hien_tai.scheduleId);
        return khop && khop.isAvailable ? khop : null;
      });
    } catch {
      dat_danh_sach_khung_gio([]);
    }
  }, [ma_chuyen_khoa, danh_sach_bac_si, ngay_chon]);

  useEffect(() => {
    tai_khung_gio();
  }, [tai_khung_gio]);

  useEffect(() => {
    return ket_noi_realtime({
      on_trang_thai: dat_ket_noi_truc_tiep,
      on_khung_gio: () => {
        tai_khung_gio();
      },
    });
  }, [tai_khung_gio]);

  async function thuc_hien_dat_lich(tham_so_tt) {
    dat_dang_dat_lich(true);
    try {
      await lich_hen_api.dat_lich({
        scheduleId: khung_gio_chon.scheduleId,
        symptom: trieu_chung.trim() || null,
        familyMemberId: ma_nguoi_than ? Number(ma_nguoi_than) : null,
        paymentMethod: tham_so_tt.paymentMethod,
        simulatePaymentSuccess: tham_so_tt.simulateSuccess,
        simulateOnlinePendingTimeout: tham_so_tt.simulateTimeout,
      });
      dat_mo_cong_tt(false);
      hien_thong_bao('Đặt lịch khám thành công! Mã QR và hóa đơn đã được tạo.');
      dieu_huong('/benh-nhan/lich-su');
    } catch (loi) {
      hien_thong_bao(loi.message, 'error');
      dat_mo_cong_tt(false);
      await tai_khung_gio();
    } finally {
      dat_dang_dat_lich(false);
    }
  }

  async function xu_ly_dat_lich(su_kien) {
    su_kien.preventDefault();

    if (!da_dang_nhap) {
      hien_thong_bao('Vui lòng đăng nhập tài khoản bệnh nhân để đặt lịch.', 'info');
      dieu_huong('/dang-nhap', { state: { quay_lai: '/dat-lich' } });
      return;
    }

    if (nguoi_dung.role !== VAI_TRO.BENH_NHAN) {
      hien_thong_bao('Chỉ tài khoản Bệnh nhân mới có thể đặt lịch khám.', 'error');
      return;
    }

    if (!khung_gio_chon) {
      hien_thong_bao('Vui lòng chọn khung giờ khám.', 'error');
      return;
    }

    if (phuong_thuc_tt === 'VNPay' || phuong_thuc_tt === 'VietQR') {
      dat_mo_cong_tt(true);
      return;
    }

    await thuc_hien_dat_lich({
      paymentMethod: 'Counter',
      simulateSuccess: true,
      simulateTimeout: false,
    });
  }

  if (dang_tai) return <KhungTaiTrang />;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-sky-950 flex items-center gap-2.5">
            <CalendarCheck className="w-7 h-7 text-sky-600" />
            Đặt lịch khám bệnh
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Chọn chuyên khoa, ngày khám và khung giờ phù hợp với bạn
          </p>
        </div>
        {ket_noi_truc_tiep && (
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            Đồng bộ lịch thời gian thực
          </span>
        )}
      </div>

      <form
        onSubmit={xu_ly_dat_lich}
        className="bg-white rounded-[24px] border border-sky-200 p-6 shadow-[0_10px_25px_rgba(2,132,199,0.10)] space-y-6"
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Chuyên khoa</label>
            <select
              value={ma_chuyen_khoa}
              onChange={(e) => dat_ma_chuyen_khoa(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 bg-white"
            >
              <option value="">Tất cả chuyên khoa</option>
              {danh_sach_chuyen_khoa.map((ck) => (
                <option key={ck.specialtyId} value={ck.specialtyId}>
                  {ck.specialtyName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Ngày khám *</label>
            <ChonNgayTiengViet gia_tri={ngay_chon} khi_thay_doi={dat_ngay_chon} />
          </div>
        </div>

        {/* Chọn người khám (Bản thân hoặc Người thân) */}
        {da_dang_nhap && nguoi_dung?.role === VAI_TRO.BENH_NHAN && (
          <div className="bg-sky-50/70 border border-sky-200 rounded-2xl p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-sm font-bold text-sky-950 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-sky-600" />
                Đặt lịch khám cho:
              </label>
              <Link
                to="/benh-nhan/ho-so"
                className="text-xs font-semibold text-sky-600 hover:underline"
              >
                + Quản lý hồ sơ người thân
              </Link>
            </div>
            <select
              value={ma_nguoi_than}
              onChange={(e) => dat_ma_nguoi_than(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-sky-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="">Bản thân ({nguoi_dung.fullName})</option>
              {danh_sach_nguoi_than.map((nt) => (
                <option key={nt.familyMemberId} value={nt.familyMemberId}>
                  {nt.fullName} — {nt.relationship}
                  {nt.medicalHistory ? ` (${nt.medicalHistory})` : ''}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">Khung giờ còn trống *</label>
          {danh_sach_khung_gio.length === 0 ? (
            <p className="text-sm text-slate-500 py-5 text-center bg-sky-50/70 border border-sky-100 rounded-2xl">
              Chưa có lịch khám trong ngày này. Vui lòng chọn ngày hoặc chuyên khoa khác.
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
              {danh_sach_khung_gio.map((kg) => {
                const duoc_chon = khung_gio_chon?.scheduleId === kg.scheduleId;
                const da_qua = kiem_tra_khung_gio_da_qua(ngay_chon, kg.startTime);
                const bi_khoa = !kg.isAvailable || da_qua;
                return (
                  <button
                    key={kg.scheduleId}
                    type="button"
                    disabled={bi_khoa}
                    onClick={() => dat_khung_gio_chon(kg)}
                    className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-sm font-medium border transition-all ${
                      bi_khoa
                        ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed line-through'
                        : duoc_chon
                          ? 'bg-emerald-500 text-white border-emerald-500 shadow-sm cursor-pointer font-semibold'
                          : 'bg-white text-sky-950 border-sky-200 hover:border-sky-500 hover:bg-sky-50 cursor-pointer'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    {dinh_dang_gio(kg.startTime)} - {dinh_dang_gio(kg.endTime)}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Triệu chứng / Lý do khám (không bắt buộc)
          </label>
          <textarea
            rows={2}
            value={trieu_chung}
            onChange={(e) => dat_trieu_chung(e.target.value)}
            placeholder="Mô tả ngắn gọn tình trạng sức khỏe của bạn..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Phương thức thanh toán
          </label>
          <div className="grid sm:grid-cols-3 gap-3">
            {[
              { gia_tri: 'Counter', tieu_de: 'Thanh toán tại quầy', mo_ta: 'Thanh toán tiền mặt, VNPay hoặc VietQR khi đến phòng khám' },
              { gia_tri: 'VNPay', tieu_de: 'Thanh toán VNPay Online', mo_ta: 'Thanh toán trực tuyến nhanh qua ví hoặc thẻ ngân hàng' },
              { gia_tri: 'VietQR', tieu_de: 'Chuyển khoản VietQR', mo_ta: 'Quét mã QR chuyển khoản ngân hàng 24/7' },
            ].map((lua_chon) => (
              <label
                key={lua_chon.gia_tri}
                className={`p-3.5 rounded-2xl border cursor-pointer text-xs space-y-1 transition-all ${
                  phuong_thuc_tt === lua_chon.gia_tri
                    ? 'border-sky-600 bg-sky-50 text-sky-950 shadow-2xs'
                    : 'border-sky-200 bg-white text-slate-700 hover:border-sky-400'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-sm">
                  <input
                    type="radio"
                    name="phuong_thuc_tt"
                    value={lua_chon.gia_tri}
                    checked={phuong_thuc_tt === lua_chon.gia_tri}
                    onChange={(e) => dat_phuong_thuc_tt(e.target.value)}
                  />
                  <span>{lua_chon.tieu_de}</span>
                </div>
                <p className="text-slate-500 pl-5">{lua_chon.mo_ta}</p>
              </label>
            ))}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={dang_dat_lich || !khung_gio_chon}
            className="px-6 py-3 rounded-full bg-sky-600 text-white font-semibold hover:bg-sky-700 disabled:opacity-50 shadow-xs transition-colors cursor-pointer"
          >
            {dang_dat_lich ? 'Đang xác nhận đặt lịch...' : 'Xác nhận đặt lịch'}
          </button>
        </div>
      </form>

      <CongThanhToanModal
        mo={mo_cong_tt}
        phuong_thuc={phuong_thuc_tt}
        so_tien={
          danh_sach_bac_si.find((bs) => bs.doctorId === khung_gio_chon?.doctorId)?.consultationFee || 200000
        }
        mo_ta={
          khung_gio_chon
            ? `Khám ${dinh_dang_gio(khung_gio_chon.startTime)} ngày ${ngay_chon}`
            : 'Đặt lịch khám bệnh'
        }
        dang_xu_ly={dang_dat_lich}
        on_dong={() => dat_mo_cong_tt(false)}
        on_xac_nhan={thuc_hien_dat_lich}
      />
    </div>
  );
}
