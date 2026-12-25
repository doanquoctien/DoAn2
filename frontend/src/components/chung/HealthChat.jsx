import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Filter,
  MapPin,
  Phone,
  Search,
  UserCheck,
} from 'lucide-react';
import { use_xac_thuc } from '../../hooks/use_xac_thuc';
import { use_thong_bao } from '../../hooks/use_thong_bao';
import { lich_hen_api } from '../../services/lich_hen_api';
import { lay_url_api_goc } from '../../services/axios_client';
import { KHOA_LUU_TOKEN, VAI_TRO } from '../../constants/hang_so';
import { dinh_dang_ten_hoc_vi_bac_si, lay_anh_bac_si } from '../../utils/anh_bac_si';
import styles from './HealthChat.module.css';

const GOI_Y_CAU_HOI = [
  'Tôi bị đau họng và nghẹt mũi, nên khám khoa nào?',
  'Tôi hay mất ngủ, đau đầu kéo dài nên làm gì?',
  'Nổi mẩn ngứa, dị ứng da khám bác sĩ nào?',
  'Đau tức ngực, huyết áp cao cần lưu ý gì?',
];

const SO_HOTLINE_TU_VAN = '0783255954';
const SO_HOTLINE_HIEN_THI = '0783 255 954';
const LINK_ZALO_TU_VAN = `https://zalo.me/${SO_HOTLINE_TU_VAN}`;
const API_CHAT_URL = `${lay_url_api_goc()}/chat`;

/**
 * Thông tin định danh bắt buộc đính kèm trước khi gửi tin nhắn của người dùng:
 * - Bạn là ai
 * - Bạn phụ trách việc gì
 * - Bạn hỗ trợ gì
 * - Không đưa ra các thông tin ngoài lề & không lặp thông tin dư thừa
 */
const THONG_TIN_DINH_DANH_TRO_LY = [
  '[THÔNG TIN ĐỊNH DANH & NHIỆM VỤ BẮT BUỘC CỦA TRỢ LÝ]:',
  '1. Bạn là ai: Trợ lý Y tế & Tư vấn Sức khỏe trực tuyến của Phòng khám Đa khoa ClinicBooking.',
  '2. Bạn phụ trách việc gì: Tiếp nhận triệu chứng bệnh nhân, giải đáp thông tin y khoa tham khảo, định hướng chuyên khoa khám phù hợp (Nội tổng quát, Tim mạch, Nhi khoa, Da liễu, Tai Mũi Họng) và hỗ trợ đặt lịch khám.',
  '3. Bạn hỗ trợ gì: Tư vấn dấu hiệu bệnh lý, hướng dẫn chăm sóc sức khỏe ban đầu, cảnh báo cấp cứu (115) và kết nối đặt lịch khám trực tuyến.',
  '4. Quy tắc bắt buộc: KHÔNG trả lời các thông tin ngoài lề (lập trình, toán học, giải trí, chính trị, thời tiết...). KHÔNG lặp lại câu tự giới thiệu bản thân ở đầu câu trả lời. KHÔNG liệt kê chi tiết thông tin bác sĩ (phòng khám, kinh nghiệm) và KHÔNG tiết lộ hoặc nhắc đến mức phí khám (phí khám chỉ hiển thị khi thanh toán). KHÔNG hỏi lại họ tên/SĐT người dùng đã đăng nhập.',
].join('\n');

function dinh_kem_ngu_canh_truoc_tin_nhan(noi_dung_nguoi_dung) {
  return `${THONG_TIN_DINH_DANH_TRO_LY}\n\n[TIN NHẮN CỦA NGƯỜI DÙNG]: ${noi_dung_nguoi_dung}`;
}

function hien_thi_van_ban_dinh_dang(van_ban) {
  if (!van_ban) return null;
  const cac_phan = String(van_ban).split(/(\*\*[^*]+\*\*)/g);
  return cac_phan.map((phan, chi_so) => {
    if (phan.startsWith('**') && phan.endsWith('**') && phan.length > 4) {
      return <strong key={chi_so}>{phan.slice(2, -2)}</strong>;
    }
    return <span key={chi_so}>{phan}</span>;
  });
}

export default function HealthChat() {
  const { da_dang_nhap, nguoi_dung } = use_xac_thuc();
  const { hien_thong_bao } = use_thong_bao();
  const vi_tri = useLocation();
  const dieu_huong = useNavigate();
  const [mo_hop_chat, dat_mo_hop_chat] = useState(false);
  const [mo_hop_dien_thoai, dat_mo_hop_dien_thoai] = useState(false);
  const [ds_tin_nhan, dat_ds_tin_nhan] = useState([
    {
      role: 'assistant',
      content:
        'Xin chào! Mình là **Trợ lý Y tế ClinicBooking**, hỗ trợ tư vấn triệu chứng sức khỏe, định hướng chuyên khoa và đặt lịch khám nhanh. Bạn đang gặp vấn đề sức khỏe nào?',
      suggested_doctors: [],
    },
  ]);
  const [noi_dung_nhap, dat_noi_dung_nhap] = useState('');
  const [dang_gui, dat_dang_gui] = useState(false);
  const [dang_dat_lich_id, dat_dang_dat_lich_id] = useState(null);
  const cuoi_chat_ref = useRef(null);

  const la_trang_benh_nhan =
    vi_tri.pathname === '/' ||
    vi_tri.pathname === '/bac-si-kham' ||
    vi_tri.pathname === '/dat-lich' ||
    /^\/bac-si\/\d+/.test(vi_tri.pathname);

  const duoc_hien_thi =
    la_trang_benh_nhan &&
    (!da_dang_nhap || nguoi_dung?.role === VAI_TRO.BENH_NHAN);

  useEffect(() => {
    if (duoc_hien_thi && mo_hop_chat) {
      cuoi_chat_ref.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [ds_tin_nhan, dang_gui, duoc_hien_thi, mo_hop_chat]);

  if (!duoc_hien_thi) return null;

  function chuyen_den_tim_kiem_bac_si({ ma_chuyen_khoa, ten_bac_si, tu_khoa_benh }) {
    const tham_so = new URLSearchParams();
    if (ma_chuyen_khoa) tham_so.set('specialtyId', String(ma_chuyen_khoa));
    if (ten_bac_si) tham_so.set('keyword', ten_bac_si);
    if (tu_khoa_benh) tham_so.set('disease', tu_khoa_benh);
    dieu_huong(`/bac-si-kham?${tham_so.toString()}`);
  }

  function chuyen_den_dat_lich_bac_si(ma_bac_si) {
    dieu_huong(`/bac-si/${ma_bac_si}`);
  }

  async function xu_ly_xac_nhan_dat_lich_nhanh(chi_so_tin, de_xuat) {
    if (!de_xuat || dang_dat_lich_id) return;
    dat_dang_dat_lich_id(de_xuat.scheduleId);
    try {
      const phan_hoi = await lich_hen_api.dat_lich({
        scheduleId: de_xuat.scheduleId,
        symptom: de_xuat.symptom || `Khám chuyên khoa ${de_xuat.specialtyName}`,
      });
      const lh = phan_hoi.data;
      const ket_qua_dat = {
        appointmentId: lh.appointmentId,
        appointmentCode: lh.appointmentCode,
        doctorName: lh.doctorName,
        doctorTitle: lh.doctorTitle,
        specialtyName: lh.specialtyName,
        clinicRoom: lh.clinicRoom,
        workDateDisplay: de_xuat.workDateDisplay,
        timeRange: `${de_xuat.startTime} - ${de_xuat.endTime}`,
        patientName: lh.patientName,
        patientPhone: lh.patientPhone,
        fee: lh.fee,
        preparationTips: de_xuat.preparationTips || [],
      };

      dat_ds_tin_nhan((cu) =>
        cu.map((tin, idx) =>
          idx === chi_so_tin
            ? {
                ...tin,
                booking_proposal: null,
                booked_appointment: ket_qua_dat,
                content: `Đặt lịch khám thành công cho **${lh.patientName}**! Mã lịch hẹn: **${lh.appointmentCode}**.`,
              }
            : tin
        )
      );
      hien_thong_bao(`Đặt lịch khám thành công! Mã lịch hẹn: ${lh.appointmentCode}`);
    } catch (loi) {
      hien_thong_bao(loi.message || 'Không thể đặt khung giờ này.', 'error');
    } finally {
      dat_dang_dat_lich_id(null);
    }
  }

  async function gui_tin_nhan(van_ban) {
    const content = van_ban.trim();
    if (!content || dang_gui) return;

    // Kiểm tra xem tin nhắn ngay trước đó của bot có đang chờ xác nhận đặt lịch hoặc hỏi triệu chứng để đặt lịch không
    const tin_bot_cuoi = [...ds_tin_nhan].reverse().find((m) => m.role === 'assistant');
    const de_xuat_dang_cho = tin_bot_cuoi?.booking_proposal || null;
    const dang_cho_thong_tin_dat_lich = Boolean(tin_bot_cuoi?.awaiting_booking_info);

    const danh_sach_moi = [...ds_tin_nhan, { role: 'user', content }];
    dat_ds_tin_nhan(danh_sach_moi);
    dat_noi_dung_nhap('');
    dat_dang_gui(true);

    try {
      const danh_sach_gui_api = danh_sach_moi.slice(1).map((m, chi_so, mang) => {
        const la_tin_cuoi_cua_user = m.role === 'user' && chi_so === mang.length - 1;
        return {
          role: m.role,
          content: la_tin_cuoi_cua_user
            ? dinh_kem_ngu_canh_truoc_tin_nhan(m.content)
            : m.content,
          rawContent: m.content,
        };
      });

      const token = sessionStorage.getItem(KHOA_LUU_TOKEN);
      const headers = { 'Content-Type': 'application/json' };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const res = await fetch(API_CHAT_URL, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          assistantContext: THONG_TIN_DINH_DANH_TRO_LY,
          pendingScheduleId: de_xuat_dang_cho?.scheduleId || null,
          pendingSymptom: de_xuat_dang_cho?.symptom || null,
          awaitingBookingInfo: dang_cho_thong_tin_dat_lich,
          messages: danh_sach_gui_api,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Lỗi kết nối');

      if (data.bookedAppointment) {
        hien_thong_bao(`Đặt lịch khám thành công! Mã: ${data.bookedAppointment.appointmentCode}`);
      }

      dat_ds_tin_nhan([
        ...danh_sach_moi.map((m) =>
          data.bookedAppointment && m.booking_proposal
            ? { ...m, booking_proposal: null }
            : m
        ),
        {
          role: 'assistant',
          content: data.reply,
          suggested_doctors: Array.isArray(data.suggestedDoctors) ? data.suggestedDoctors : [],
          matched_specialty_id: data.matchedSpecialtyId || null,
          matched_specialty_name: data.matchedSpecialtyName || '',
          matched_disease: data.matchedDisease || '',
          booking_proposal: data.bookingProposal || null,
          booked_appointment: data.bookedAppointment || null,
          awaiting_booking_info: Boolean(data.awaitingBookingInfo),
        },
      ]);
    } catch {
      dat_ds_tin_nhan([
        ...danh_sach_moi,
        {
          role: 'assistant',
          content: 'Có lỗi kết nối. Bạn thử gửi lại nhé.',
          suggested_doctors: [],
        },
      ]);
    } finally {
      dat_dang_gui(false);
    }
  }

  return (
    <>
      <div className={styles.floating_group} aria-label="Kênh liên hệ tư vấn">
        {/* 1. NÚT TRÒN ĐIỆN THOẠI LIÊN HỆ TƯ VẤN TRỰC TIẾP */}
        <div className={styles.btn_wrapper}>
          <span className={styles.tooltip}>Gọi tư vấn trực tiếp: {SO_HOTLINE_HIEN_THI}</span>
          <button
            type="button"
            className={`${styles.circle_btn} ${styles.phone_btn} avatar-tron`}
            onClick={() => {
              dat_mo_hop_dien_thoai(!mo_hop_dien_thoai);
              if (!mo_hop_dien_thoai) dat_mo_hop_chat(false);
            }}
            aria-label="Liên hệ điện thoại tư vấn trực tiếp"
          >
            <Phone className="w-6 h-6" />
          </button>
        </div>

        {/* 2. NÚT TRÒN ZALO TƯ VẤN TRỰC TIẾP */}
        <div className={styles.btn_wrapper}>
          <span className={styles.tooltip}>Chat Zalo tư vấn trực tiếp</span>
          <a
            href={LINK_ZALO_TU_VAN}
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles.circle_btn} ${styles.zalo_btn} avatar-tron`}
            aria-label="Liên hệ Zalo tư vấn trực tiếp"
          >
            <svg
              viewBox="0 0 48 48"
              className="w-8 h-8"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path
                d="M24 6C13.5 6 5 13.4 5 22.5C5 27.6 7.7 32.1 12 35.2L10.3 41.2C10.1 41.9 10.8 42.5 11.4 42.1L18.2 38.3C20.1 38.8 22 39 24 39C34.5 39 43 31.6 43 22.5C43 13.4 34.5 6 24 6Z"
                fill="#FFFFFF"
              />
              <text
                x="24"
                y="26"
                textAnchor="middle"
                fill="#0068FF"
                fontSize="12"
                fontWeight="800"
                fontFamily="system-ui, -apple-system, sans-serif"
              >
                Zalo
              </text>
            </svg>
          </a>
        </div>

        {/* 3. NÚT TRÒN CHATBOX TRỢ LÝ SỨC KHỎE */}
        <div className={styles.btn_wrapper}>
          <span className={styles.tooltip}>Trợ lý sức khỏe trực tuyến</span>
          <button
            type="button"
            className={`${styles.circle_btn} ${styles.toggle} avatar-tron`}
            onClick={() => {
              dat_mo_hop_chat(!mo_hop_chat);
              if (!mo_hop_chat) dat_mo_hop_dien_thoai(false);
            }}
            aria-label={mo_hop_chat ? 'Đóng trò chuyện' : 'Mở trò chuyện sức khỏe'}
          >
            {mo_hop_chat ? '✕' : '💬'}
          </button>
        </div>
      </div>

      {/* HỘP THÔNG TIN GỌI ĐIỆN TƯ VẤN TRỰC TIẾP */}
      {mo_hop_dien_thoai && (
        <div className={styles.phone_card} role="dialog" aria-label="Hotline tư vấn trực tiếp">
          <div className={styles.phone_card_header}>
            <strong>Hotline tư vấn trực tiếp</strong>
            <button
              type="button"
              className={styles.phone_close}
              onClick={() => dat_mo_hop_dien_thoai(false)}
              aria-label="Đóng"
            >
              ✕
            </button>
          </div>
          <div className={styles.phone_number}>{SO_HOTLINE_HIEN_THI}</div>
          <p className={styles.phone_desc}>
            Hỗ trợ bệnh nhân đặt lịch khám & tư vấn sức khỏe trực tiếp (07:30 – 20:00).
          </p>
          <div className={styles.phone_actions}>
            <a href={`tel:${SO_HOTLINE_TU_VAN}`} className={styles.call_now_link}>
              📞 Gọi tư vấn ngay
            </a>
          </div>
        </div>
      )}

      {/* KHUNG CHATBOX TRỢ LÝ SỨC KHỎE */}
      {mo_hop_chat && (
        <section className={styles.panel} aria-label="Trợ lý sức khỏe">
          <header className={styles.header}>
            <div className={styles.header_top}>
              <strong>Trợ lý Y tế ClinicBooking</strong>
              <span className={styles.role_badge}>Tư vấn & Đặt khám</span>
            </div>
            <span>Chỉ tư vấn y tế & đặt lịch • Không trả lời ngoài lề</span>
          </header>

          <div className={styles.messages}>
            {ds_tin_nhan.map((m, i) => (
              <div key={i} className={m.role === 'user' ? styles.user_wrap : styles.bot_wrap}>
                <div className={m.role === 'user' ? styles.user : styles.bot}>
                  {hien_thi_van_ban_dinh_dang(m.content)}
                </div>

                {/* 1. PHIẾU ĐỀ XUẤT ĐẶT LỊCH GẦN NHẤT (TỰ ĐỘNG LẤY THÔNG TIN NGƯỜI DÙNG ĐÃ ĐĂNG NHẬP) */}
                {m.role === 'assistant' && m.booking_proposal && (
                  <div className={styles.booking_card}>
                    <div className={styles.booking_card_head}>
                      <Calendar className="w-3.5 h-3.5 text-teal-700" />
                      <span>Phiếu đặt lịch gần nhất còn trống</span>
                    </div>
                    <div className={styles.booking_rows}>
                      <div className={styles.booking_row}>
                        <UserCheck className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span>
                          <strong>{m.booking_proposal.patientName}</strong>
                          {m.booking_proposal.patientPhone
                            ? ` • ${m.booking_proposal.patientPhone}`
                            : ''}
                        </span>
                      </div>
                      <div className={styles.booking_row}>
                        <CheckCircle2 className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                        <span>
                          <strong>
                            {dinh_dang_ten_hoc_vi_bac_si({
                              title: m.booking_proposal.doctorTitle,
                              fullName: m.booking_proposal.doctorName,
                            })}
                          </strong>{' '}
                          ({m.booking_proposal.specialtyName} · {m.booking_proposal.clinicRoom})
                        </span>
                      </div>
                      <div className={styles.booking_row}>
                        <Clock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>
                          <strong>
                            {m.booking_proposal.startTime} – {m.booking_proposal.endTime}
                          </strong>
                          , ngày <strong>{m.booking_proposal.workDateDisplay}</strong>
                        </span>
                      </div>
                      <div className={styles.booking_row_muted}>
                        <span>Lý do khám: {m.booking_proposal.symptom}</span>
                      </div>
                    </div>
                    <div className={styles.booking_actions}>
                      <button
                        type="button"
                        disabled={dang_dat_lich_id === m.booking_proposal.scheduleId}
                        onClick={() => xu_ly_xac_nhan_dat_lich_nhanh(i, m.booking_proposal)}
                        className={styles.btn_confirm_booking}
                      >
                        <CalendarCheck className="w-3.5 h-3.5" />
                        <span>
                          {dang_dat_lich_id === m.booking_proposal.scheduleId
                            ? 'Đang đặt...'
                            : 'Xác nhận đặt lịch'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => chuyen_den_dat_lich_bac_si(m.booking_proposal.doctorId)}
                        className={styles.btn_change_slot}
                      >
                        Chọn giờ khác
                      </button>
                    </div>
                  </div>
                )}

                {/* 2. THẺ XÁC NHẬN ĐÃ ĐẶT LỊCH THÀNH CÔNG */}
                {m.role === 'assistant' && m.booked_appointment && (
                  <div className={styles.booked_card}>
                    <div className={styles.booked_head}>
                      <CalendarCheck className="w-4 h-4 text-emerald-700" />
                      <span>Đã đặt lịch: {m.booked_appointment.appointmentCode}</span>
                    </div>
                    <div className={styles.booked_body}>
                      <div>
                        <strong>{m.booked_appointment.doctorName}</strong> (
                        {m.booked_appointment.specialtyName} · {m.booked_appointment.clinicRoom})
                      </div>
                      <div>
                        Thời gian: <strong>{m.booked_appointment.timeRange}</strong> |{' '}
                        <strong>{m.booked_appointment.workDateDisplay}</strong>
                      </div>
                      <div>
                        Bệnh nhân: {m.booked_appointment.patientName}
                        {m.booked_appointment.patientPhone
                          ? ` (${m.booked_appointment.patientPhone})`
                          : ''}
                      </div>
                      {Array.isArray(m.booked_appointment.preparationTips) &&
                        m.booked_appointment.preparationTips.length > 0 && (
                          <div className="mt-2 pt-2 border-t border-emerald-200/80 text-[11px] text-slate-700 space-y-1">
                            <p className="font-bold text-emerald-800">Lưu ý chuẩn bị trước khi khám:</p>
                            <ul className="list-disc pl-4 space-y-0.5">
                              {m.booked_appointment.preparationTips.map((tip, idx_tip) => (
                                <li key={idx_tip}>{tip}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                    </div>
                    <button
                      type="button"
                      onClick={() => dieu_huong('/benh-nhan/lich-su')}
                      className={styles.btn_view_history}
                    >
                      Xem lịch hẹn & mã QR
                    </button>
                  </div>
                )}

                {/* 3. CARD BÁC SĨ GỌN NHẸ (CHỈ HIỆN KHI NHẮC TỚI BỆNH LIÊN QUAN KHOA MỚI) */}
                {m.role === 'assistant' &&
                  !m.booking_proposal &&
                  !m.booked_appointment &&
                  Array.isArray(m.suggested_doctors) &&
                  m.suggested_doctors.length > 0 && (
                    <div className={styles.compact_doctor_group}>
                      <div className={styles.compact_group_bar}>
                        <span className={styles.compact_group_label}>
                          Khoa {m.matched_specialty_name || m.suggested_doctors[0].specialtyName}
                        </span>
                        {m.matched_specialty_id && (
                          <button
                            type="button"
                            onClick={() =>
                              chuyen_den_tim_kiem_bac_si({
                                ma_chuyen_khoa: m.matched_specialty_id,
                                tu_khoa_benh: m.matched_disease || m.matched_specialty_name,
                              })
                            }
                            className={styles.compact_filter_chip}
                            title="Mở trang tìm kiếm đính kèm bộ lọc theo bệnh & chuyên khoa"
                          >
                            <Filter className="w-3 h-3" />
                            <span>Lọc bệnh: {m.matched_disease || m.matched_specialty_name}</span>
                          </button>
                        )}
                      </div>

                      {m.suggested_doctors.map((bs) => {
                        const anh_bs = lay_anh_bac_si(bs);
                        const ten_day_du = dinh_dang_ten_hoc_vi_bac_si(bs);
                        const nhan_benh_bs =
                          bs.matchedDisease || m.matched_disease || bs.specialtyName;

                        return (
                          <div key={bs.doctorId} className={styles.compact_doctor_card}>
                            <div
                              className={styles.compact_doc_main}
                              onClick={() =>
                                chuyen_den_tim_kiem_bac_si({
                                  ma_chuyen_khoa: bs.specialtyId,
                                  ten_bac_si: bs.fullName,
                                  tu_khoa_benh: nhan_benh_bs,
                                })
                              }
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  chuyen_den_tim_kiem_bac_si({
                                    ma_chuyen_khoa: bs.specialtyId,
                                    ten_bac_si: bs.fullName,
                                    tu_khoa_benh: nhan_benh_bs,
                                  });
                                }
                              }}
                              title={`Ấn để tìm & lọc ${ten_day_du}`}
                            >
                              <img
                                src={anh_bs}
                                alt=""
                                aria-hidden="true"
                                className={styles.compact_avatar}
                              />
                              <div className={styles.compact_info}>
                                <strong className={styles.compact_name}>{ten_day_du}</strong>
                                <div className={styles.compact_meta}>
                                  <span>{bs.specialtyName}</span>
                                  <span>·</span>
                                  <span className={styles.inline_icon}>
                                    <MapPin className="w-2.5 h-2.5" />
                                    {bs.clinicRoom || 'P.Khám'}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className={styles.compact_actions}>
                              <button
                                type="button"
                                onClick={() =>
                                  chuyen_den_tim_kiem_bac_si({
                                    ma_chuyen_khoa: bs.specialtyId,
                                    ten_bac_si: bs.fullName,
                                    tu_khoa_benh: nhan_benh_bs,
                                  })
                                }
                                className={styles.compact_btn_search}
                              >
                                <Search className="w-3 h-3" />
                                <span>Tìm & Lọc BS</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => chuyen_den_dat_lich_bac_si(bs.doctorId)}
                                className={styles.compact_btn_book}
                              >
                                <Calendar className="w-3 h-3" />
                                <span>Đặt lịch</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
              </div>
            ))}
            {dang_gui && (
              <div className={styles.bot}>Đang xử lý yêu cầu của bạn…</div>
            )}
            {ds_tin_nhan.length === 1 && (
              <div className={styles.chips}>
                {GOI_Y_CAU_HOI.map((s) => (
                  <button type="button" key={s} onClick={() => gui_tin_nhan(s)}>
                    {s}
                  </button>
                ))}
                {da_dang_nhap && nguoi_dung?.role === VAI_TRO.BENH_NHAN && (
                  <button
                    type="button"
                    onClick={() => gui_tin_nhan('Xem lịch hẹn sắp tới của tôi')}
                  >
                    Lịch hẹn sắp tới của tôi
                  </button>
                )}
              </div>
            )}
            {(() => {
              const tin_cuoi = ds_tin_nhan[ds_tin_nhan.length - 1];
              const da_hoi_ve_benh = ds_tin_nhan.some(
                (tin) =>
                  tin.role === 'assistant' &&
                  ((Array.isArray(tin.suggested_doctors) && tin.suggested_doctors.length > 0) ||
                    Boolean(tin.matched_specialty_id) ||
                    Boolean(tin.matched_disease))
              );
              const hien_goi_y_dat_lich =
                !dang_gui &&
                ds_tin_nhan.length > 1 &&
                da_hoi_ve_benh &&
                tin_cuoi?.role === 'assistant' &&
                !tin_cuoi.booking_proposal &&
                !tin_cuoi.booked_appointment &&
                !tin_cuoi.awaiting_booking_info;

              if (!hien_goi_y_dat_lich) return null;

              return (
                <div className={styles.quick_booking_chip_wrap}>
                  <button
                    type="button"
                    onClick={() => gui_tin_nhan('Đặt giúp tôi lịch khám gần nhất')}
                    className={styles.quick_booking_chip}
                  >
                    <Calendar className="w-3.5 h-3.5 shrink-0" />
                    <span>Đặt giúp tôi lịch khám gần nhất</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => gui_tin_nhan('Đi khám cần chuẩn bị gì?')}
                    className={styles.quick_booking_chip}
                  >
                    <span>Lưu ý trước khi khám</span>
                  </button>
                </div>
              );
            })()}
            <div ref={cuoi_chat_ref} />
          </div>

          <div className={styles.input_row}>
            <input
              value={noi_dung_nhap}
              onChange={(e) => dat_noi_dung_nhap(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && gui_tin_nhan(noi_dung_nhap)}
              placeholder="Mô tả triệu chứng hoặc yêu cầu đặt lịch..."
              maxLength={500}
            />
            <button
              type="button"
              onClick={() => gui_tin_nhan(noi_dung_nhap)}
              disabled={dang_gui || !noi_dung_nhap.trim()}
            >
              Gửi
            </button>
          </div>
        </section>
      )}
    </>
  );
}
