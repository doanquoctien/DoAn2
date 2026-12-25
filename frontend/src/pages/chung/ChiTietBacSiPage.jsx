import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Calendar, Clock, MapPin, MessageSquare, Radio, Star, Stethoscope, Users } from 'lucide-react';
import { bac_si_api } from '../../services/bac_si_api';
import { ca_lam_viec_api } from '../../services/ca_lam_viec_api';
import { lich_hen_api } from '../../services/lich_hen_api';
import { nguoi_than_api } from '../../services/nguoi_than_api';
import { danh_gia_api } from '../../services/danh_gia_api';
import { ket_noi_realtime } from '../../services/realtime_client';
import { use_xac_thuc } from '../../hooks/use_xac_thuc';
import { use_thong_bao } from '../../hooks/use_thong_bao';
import {
  dinh_dang_gio,
  kiem_tra_khung_gio_da_qua,
  lay_ngay_dat_lich_mac_dinh_iso,
  lay_ngay_hom_nay_iso,
} from '../../utils/dinh_dang_ngay';
import { VAI_TRO } from '../../constants/hang_so';
import KhungTaiTrang from '../../components/chung/KhungTaiTrang';
import CongThanhToanModal from '../../components/chung/CongThanhToanModal';
import { dinh_dang_ten_hoc_vi_bac_si, lay_anh_bac_si } from '../../utils/anh_bac_si';

export default function ChiTietBacSiPage() {
  const { id } = useParams();
  const [bac_si, dat_bac_si] = useState(null);
  const [ngay_chon, dat_ngay_chon] = useState(lay_ngay_dat_lich_mac_dinh_iso());
  const [danh_sach_khung_gio, dat_danh_sach_khung_gio] = useState([]);
  const [khung_gio_chon, dat_khung_gio_chon] = useState(null);
  const [trieu_chung, dat_trieu_chung] = useState('');
  const [danh_sach_nguoi_than, dat_danh_sach_nguoi_than] = useState([]);
  const [ma_nguoi_than, dat_ma_nguoi_than] = useState('');
  const [tom_tat_danh_gia, dat_tom_tat_danh_gia] = useState(null);
  const [ket_noi_truc_tiep, dat_ket_noi_truc_tiep] = useState(false);
  const [dang_tai, dat_dang_tai] = useState(true);
  const [dang_dat_lich, dat_dang_dat_lich] = useState(false);
  const [phuong_thuc_tt, dat_phuong_thuc_tt] = useState('Counter');
  const [mo_cong_tt, dat_mo_cong_tt] = useState(false);

  const { da_dang_nhap, nguoi_dung } = use_xac_thuc();
  const { hien_thong_bao } = use_thong_bao();
  const dieu_huong = useNavigate();

  const tai_khung_gio = useCallback(async () => {
    try {
      const res = await ca_lam_viec_api.lay_theo_bac_si(id, ngay_chon);
      const ds = res.data || [];
      dat_danh_sach_khung_gio(ds);
      dat_khung_gio_chon((hien_tai) => {
        if (!hien_tai) return null;
        const khop = ds.find((x) => x.scheduleId === hien_tai.scheduleId);
        return khop && khop.isAvailable ? khop : null;
      });
    } catch {
      dat_danh_sach_khung_gio([]);
    }
  }, [id, ngay_chon]);

  useEffect(() => {
    async function tai_chi_tiet() {
      dat_dang_tai(true);
      try {
        const [res_bs, res_dg] = await Promise.all([
          bac_si_api.lay_chi_tiet(id),
          danh_gia_api.lay_theo_bac_si(id).catch(() => ({ data: null })),
        ]);
        dat_bac_si(res_bs.data);
        dat_tom_tat_danh_gia(res_dg.data);
      } catch (loi) {
        hien_thong_bao(loi.message, 'error');
      } finally {
        dat_dang_tai(false);
      }
    }
    tai_chi_tiet();
  }, [id, hien_thong_bao]);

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

  useEffect(() => {
    tai_khung_gio();
  }, [tai_khung_gio]);

  // Đồng bộ khung giờ trống theo thời gian thực qua SignalR
  useEffect(() => {
    return ket_noi_realtime({
      ma_bac_si: Number(id),
      on_trang_thai: dat_ket_noi_truc_tiep,
      on_khung_gio: (su_kien) => {
        if (Number(su_kien?.doctorId) === Number(id)) {
          tai_khung_gio();
        }
      },
    });
  }, [id, tai_khung_gio]);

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

  async function xu_ly_dat_lich() {
    if (!da_dang_nhap) {
      hien_thong_bao('Vui lòng đăng nhập tài khoản bệnh nhân để đặt lịch.', 'info');
      dieu_huong('/dang-nhap', { state: { quay_lai: `/bac-si/${id}` } });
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
  if (!bac_si) return null;

  const so_danh_gia = tom_tat_danh_gia?.reviewCount ?? bac_si.reviewCount ?? 0;
  const diem_tb = tom_tat_danh_gia?.averageRating ?? bac_si.averageRating ?? 0;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="bg-white rounded-[20px] border border-sky-200 p-6 shadow-[0_10px_25px_rgba(2,132,199,0.10)] flex flex-col sm:flex-row gap-6 items-start">
        <img
          src={lay_anh_bac_si(bac_si)}
          alt={dinh_dang_ten_hoc_vi_bac_si(bac_si)}
          className="w-28 h-28 sm:w-32 sm:h-32 rounded-[18px] object-cover object-top border border-sky-200 shrink-0"
        />
        <div className="flex-1">
          <p className="text-xs font-bold uppercase tracking-wide text-sky-600">
            {bac_si.title || 'Bác sĩ'}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-extrabold text-sky-950">{dinh_dang_ten_hoc_vi_bac_si(bac_si)}</h1>
            {so_danh_gia > 0 && (
              <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-xs font-bold">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                {Number(diem_tb).toFixed(1)} ({so_danh_gia} đánh giá)
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-4 text-sm text-slate-600 mt-2">
            <span className="flex items-center gap-1.5">
              <Stethoscope className="w-4 h-4 text-sky-600" />
              {bac_si.specialtyName}
            </span>
            <span className="flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-sky-600" />
              {bac_si.clinicRoom || 'Phòng khám'}
            </span>
            <span>Kinh nghiệm: {bac_si.experienceYears} năm</span>
          </div>
          <p className="text-sm text-slate-600 mt-3">{bac_si.bio}</p>
        </div>
      </div>

      <div className="bg-white rounded-[20px] border border-sky-200 p-6 shadow-[0_10px_25px_rgba(2,132,199,0.08)] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-extrabold text-sky-950 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-sky-600" />
              Chọn ngày và khung giờ khám
            </h2>
            {ket_noi_truc_tiep && (
              <p className="text-xs text-emerald-600 flex items-center gap-1.5 mt-0.5">
                <Radio className="w-3.5 h-3.5 animate-pulse" />
                Đang đồng bộ khung giờ trống theo thời gian thực
              </p>
            )}
          </div>
          <input
            type="date"
            value={ngay_chon}
            min={lay_ngay_hom_nay_iso()}
            onChange={(e) => dat_ngay_chon(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-sky-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>

        {danh_sach_khung_gio.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center bg-sky-50/70 border border-sky-100 rounded-2xl">
            Bác sĩ không có lịch khám trong ngày này (hoặc đã đăng ký nghỉ). Vui lòng chọn ngày khác.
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
                    name="phuong_thuc_tt_chi_tiet"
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
            type="button"
            disabled={dang_dat_lich || !khung_gio_chon}
            onClick={xu_ly_dat_lich}
            className="px-6 py-3 rounded-full bg-sky-600 text-white font-semibold hover:bg-sky-700 disabled:opacity-50 shadow-xs transition-colors cursor-pointer"
          >
            {dang_dat_lich ? 'Đang xác nhận đặt lịch...' : 'Xác nhận đặt lịch'}
          </button>
        </div>
      </div>

      <CongThanhToanModal
        mo={mo_cong_tt}
        phuong_thuc={phuong_thuc_tt}
        so_tien={bac_si?.consultationFee || 200000}
        mo_ta={
          khung_gio_chon
            ? `Khám ${dinh_dang_ten_hoc_vi_bac_si(bac_si)} lúc ${dinh_dang_gio(khung_gio_chon.startTime)} (${ngay_chon})`
            : 'Đặt lịch khám bệnh'
        }
        dang_xu_ly={dang_dat_lich}
        on_dong={() => dat_mo_cong_tt(false)}
        on_xac_nhan={thuc_hien_dat_lich}
      />

      {/* Đánh giá từ bệnh nhân đã hoàn tất khám */}
      <div className="bg-white rounded-[20px] border border-sky-200 p-6 shadow-[0_10px_25px_rgba(2,132,199,0.08)] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sky-100 pb-4">
          <h2 className="text-lg font-extrabold text-sky-950 flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-amber-500" />
            Đánh giá từ bệnh nhân đã khám ({so_danh_gia})
          </h2>
          {so_danh_gia > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-2xl font-extrabold text-amber-500">
                {Number(diem_tb).toFixed(1)}
              </span>
              <div className="flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((sao) => (
                  <Star
                    key={sao}
                    className={`w-4 h-4 ${
                      sao <= Math.round(diem_tb)
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-300'
                    }`}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {so_danh_gia === 0 ? (
          <p className="text-sm text-slate-500 text-center py-6">
            Chưa có đánh giá nào. Bệnh nhân sau khi hoàn tất lượt khám có thể gửi đánh giá tại mục Lịch hẹn của tôi.
          </p>
        ) : (
          <div className="grid md:grid-cols-3 gap-6">
            <div className="space-y-2">
              {[5, 4, 3, 2, 1].map((sao) => {
                const dem = tom_tat_danh_gia?.starCounts?.[sao] || 0;
                const ty_le = so_danh_gia > 0 ? Math.round((dem / so_danh_gia) * 100) : 0;
                return (
                  <div key={sao} className="flex items-center gap-2 text-xs">
                    <span className="w-9 font-semibold text-slate-700 flex items-center gap-0.5">
                      {sao}
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    </span>
                    <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-400 rounded-full"
                        style={{ width: `${ty_le}%` }}
                      />
                    </div>
                    <span className="w-7 text-right text-slate-500">{dem}</span>
                  </div>
                );
              })}
            </div>

            <div className="md:col-span-2 space-y-3 max-h-80 overflow-y-auto pr-1">
              {(tom_tat_danh_gia?.reviews || []).map((dg) => (
                <div key={dg.reviewId} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900">{dg.patientName}</span>
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((sao) => (
                        <Star
                          key={sao}
                          className={`w-3.5 h-3.5 ${
                            sao <= dg.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  {dg.comment && <p className="text-sm text-slate-700">{dg.comment}</p>}
                  <p className="text-[11px] text-slate-400">
                    Đã xác thực lượt khám · {new Date(dg.createdAt).toLocaleDateString('vi-VN')}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
