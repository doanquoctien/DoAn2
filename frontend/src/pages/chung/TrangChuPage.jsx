import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarCheck, QrCode, ShieldCheck, Stethoscope } from 'lucide-react';
import { chuyen_khoa_api } from '../../services/chuyen_khoa_api';
import { bac_si_api } from '../../services/bac_si_api';
import { use_xac_thuc } from '../../hooks/use_xac_thuc';
import { VAI_TRO } from '../../constants/hang_so';
import DoctorCard from '../../components/chung/DoctorCard';

const MO_TA_CHUYEN_KHOA_MAC_DINH = {
  'Da liễu': 'Khám và điều trị chuyên sâu các bệnh lý về da, dị ứng, tóc và móng.',
  'Nhi khoa': 'Tư vấn dinh dưỡng, tầm soát và chăm sóc sức khỏe toàn diện cho trẻ em.',
  'Nội tổng quát': 'Khám sức khỏe định kỳ, tầm soát và điều trị các bệnh lý nội khoa.',
  'Tai Mũi Họng': 'Khám nội soi chẩn đoán và điều trị các bệnh lý tai, mũi, xoang, họng.',
  'Tim mạch': 'Chẩn đoán, theo dõi chuyên sâu các bệnh lý tim mạch và huyết áp.',
};

export default function TrangChuPage() {
  const [danh_sach_chuyen_khoa, dat_danh_sach_chuyen_khoa] = useState([]);
  const [danh_sach_bac_si, dat_danh_sach_bac_si] = useState([]);
  const { da_dang_nhap, nguoi_dung } = use_xac_thuc();

  useEffect(() => {
    async function tai_du_lieu_trang_chu() {
      try {
        const [kq_chuyen_khoa, kq_bac_si] = await Promise.all([
          chuyen_khoa_api.lay_danh_sach(),
          bac_si_api.lay_danh_sach({ page: 1, pageSize: 4 }),
        ]);
        dat_danh_sach_chuyen_khoa(kq_chuyen_khoa.data || []);
        dat_danh_sach_bac_si(kq_bac_si.data?.items || []);
      } catch {
        // Bỏ qua lỗi tải trang chủ ban đầu nếu API chưa sẵn sàng
      }
    }
    tai_du_lieu_trang_chu();
  }, []);

  return (
    <div>
      <section
        className="text-white py-16 sm:py-24"
        style={{ background: 'linear-gradient(135deg, #0284C7 0%, #0EA5E9 55%, #10B981 100%)' }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-10 items-center">
          <div>
            <span className="inline-block px-3.5 py-1.5 rounded-full bg-white/20 text-xs font-semibold tracking-wide uppercase mb-4">
              Đặt lịch nhanh chóng – Chăm sóc cả gia đình
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold leading-tight">
              Chăm sóc sức khỏe chủ động cùng bác sĩ chuyên khoa
            </h1>
            <p className="mt-4 text-[#E0F2FE] text-base sm:text-lg max-w-xl">
              Tìm kiếm bác sĩ theo chuyên khoa, chọn khung giờ trống theo thời gian thực và nhận mã QR check-in ngay qua email.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              {nguoi_dung?.role === VAI_TRO.QUAN_TRI ? (
                <Link
                  to="/quan-tri"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-[#0284C7] font-bold hover:bg-sky-50 shadow-lg transition-colors"
                >
                  Vào bảng điều khiển Quản trị
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : nguoi_dung?.role === VAI_TRO.LE_TAN ? (
                <Link
                  to="/le-tan"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-[#0284C7] font-bold hover:bg-sky-50 shadow-lg transition-colors"
                >
                  Vào quầy Tiếp đón Lễ tân
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : nguoi_dung?.role === VAI_TRO.BAC_SI ? (
                <Link
                  to="/bac-si"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-[#0284C7] font-bold hover:bg-sky-50 shadow-lg transition-colors"
                >
                  Vào bảng điều khiển Bác sĩ
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <Link
                  to="/dat-lich"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-[#0284C7] font-bold hover:bg-sky-50 shadow-lg transition-colors"
                >
                  Đặt lịch khám ngay
                  <ArrowRight className="w-4 h-4" />
                </Link>
              )}
              {!da_dang_nhap && (
                <Link
                  to="/dang-ky"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-white/50 bg-white/10 text-white font-semibold hover:bg-white/20 transition-colors"
                >
                  Tạo tài khoản bệnh nhân
                </Link>
              )}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="bg-white/15 backdrop-blur-md border border-white/25 rounded-[20px] p-5">
              <CalendarCheck className="w-8 h-8 text-[#E0F2FE] mb-3" />
              <h3 className="font-bold text-lg">Chống đặt trùng giờ</h3>
              <p className="text-sm text-[#E0F2FE] mt-1">
                Khung giờ 30 phút được khóa tức thì khi có người đặt thành công.
              </p>
            </div>
            <div className="bg-white/15 backdrop-blur-md border border-white/25 rounded-[20px] p-5">
              <QrCode className="w-8 h-8 text-[#E0F2FE] mb-3" />
              <h3 className="font-bold text-lg">Check-in mã QR</h3>
              <p className="text-sm text-[#E0F2FE] mt-1">
                Quét mã QR tại quầy lễ tân để xác nhận có mặt chỉ trong vài giây.
              </p>
            </div>
            <div className="bg-white/15 backdrop-blur-md border border-white/25 rounded-[20px] p-5">
              <Stethoscope className="w-8 h-8 text-[#E0F2FE] mb-3" />
              <h3 className="font-bold text-lg">Hồ sơ bệnh án điện tử</h3>
              <p className="text-sm text-[#E0F2FE] mt-1">
                Xem lại chẩn đoán, đơn thuốc, tải PDF bệnh án và lịch tái khám mọi lúc.
              </p>
            </div>
            <div className="bg-white/15 backdrop-blur-md border border-white/25 rounded-[20px] p-5">
              <ShieldCheck className="w-8 h-8 text-[#E0F2FE] mb-3" />
              <h3 className="font-bold text-lg">Đặt khám cho người thân</h3>
              <p className="text-sm text-[#E0F2FE] mt-1">
                Lưu sẵn hồ sơ ông bà, cha mẹ, con nhỏ để đặt khám hộ nhanh chóng.
              </p>
            </div>
          </div>
        </div>
      </section>

      {danh_sach_chuyen_khoa.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-14">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-extrabold text-sky-950">Chuyên khoa nổi bật</h2>
            <Link to="/bac-si-kham" className="text-sm font-semibold text-sky-600 hover:underline">
              Xem tất cả →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {danh_sach_chuyen_khoa.map((ck) => {
              const mo_ta =
                ck.description?.trim() ||
                MO_TA_CHUYEN_KHOA_MAC_DINH[ck.specialtyName] ||
                'Khám, chẩn đoán và tư vấn điều trị chuyên khoa cùng đội ngũ bác sĩ giàu kinh nghiệm.';
              return (
                <Link
                  key={ck.specialtyId}
                  to={`/bac-si-kham?specialtyId=${ck.specialtyId}`}
                  className="bg-white border border-sky-200/90 bo-goc-the p-5 shadow-[0_10px_25px_rgba(2,132,199,0.08)] hover:border-sky-400 hover:shadow-[0_14px_30px_rgba(2,132,199,0.16)] transition-all flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-extrabold text-sky-950 group-hover:text-sky-600 transition-colors">
                        {ck.specialtyName}
                      </p>
                      <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full shrink-0">
                        {ck.doctorCount} bác sĩ
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed line-clamp-2">
                      {mo_ta}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {danh_sach_bac_si.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-14">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-extrabold text-sky-950">Đội ngũ bác sĩ</h2>
            <Link to="/bac-si-kham" className="text-sm font-semibold text-sky-600 hover:underline">
              Tìm bác sĩ khác →
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {danh_sach_bac_si.map((bs) => (
              <DoctorCard key={bs.doctorId} bac_si={bs} />
            ))}
          </div>
        </section>
      )}

      {/* Phần 3 bước đặt lịch khám đơn giản */}
      <section id="quy-trinh-3-buoc" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-sky-950 tracking-tight">
            Đặt lịch khám cùng ClinicBooking thật đơn giản
          </h2>
          <p className="text-slate-600 text-sm sm:text-base mt-2">
            Chỉ 3 bước để bắt đầu buổi khám chuyên khoa chủ động thời gian cùng đội ngũ bác sĩ tận tâm
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mt-8">
          <div className="bg-white border border-sky-200/80 p-7 bo-goc-the shadow-[0_10px_25px_rgba(2,132,199,0.08)] hover:shadow-[0_14px_32px_rgba(2,132,199,0.14)] transition-shadow">
            <div className="w-11 h-11 bg-sky-100 border border-sky-200 text-sky-700 font-extrabold text-lg flex items-center justify-center rounded-2xl">
              1
            </div>
            <h3 className="text-lg font-extrabold text-sky-950 mt-5 mb-2.5">
              Khám phá & Chọn bác sĩ
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Tìm kiếm theo chuyên khoa, tên bác sĩ hoặc triệu chứng sức khỏe. Đối chiếu học vị, phòng khám, số năm kinh nghiệm và đánh giá thực tế từ bệnh nhân đã khám.
            </p>
          </div>

          <div className="bg-white border border-sky-200/80 p-7 bo-goc-the shadow-[0_10px_25px_rgba(2,132,199,0.08)] hover:shadow-[0_14px_32px_rgba(2,132,199,0.14)] transition-shadow">
            <div className="w-11 h-11 bg-emerald-100 border border-emerald-200 text-emerald-700 font-extrabold text-lg flex items-center justify-center rounded-2xl">
              2
            </div>
            <h3 className="text-lg font-extrabold text-sky-950 mt-5 mb-2.5">
              Đặt lịch theo khung giờ trống
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Chủ động chọn ngày khám và khung giờ 30 phút phù hợp cho bản thân hoặc người thân, hệ thống khóa slot tức thì chống trùng lịch tự động.
            </p>
          </div>

          <div className="bg-white border border-sky-200/80 p-7 bo-goc-the shadow-[0_10px_25px_rgba(2,132,199,0.08)] hover:shadow-[0_14px_32px_rgba(2,132,199,0.14)] transition-shadow">
            <div className="w-11 h-11 bg-sky-100 border border-sky-200 text-sky-800 font-extrabold text-lg flex items-center justify-center rounded-2xl">
              3
            </div>
            <h3 className="text-lg font-extrabold text-sky-950 mt-5 mb-2.5">
              Check-in QR & Theo dõi bệnh án
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Nhận ngay mã QR xác nhận trên hệ thống và qua email. Đến phòng khám quét mã tiếp đón nhanh, xem chẩn đoán, đơn thuốc và tải PDF bệnh án trực tuyến.
            </p>
          </div>
        </div>
      </section>

      {/* Phần Hỗ trợ & Câu hỏi thường gặp (2 cột Bệnh nhân & Phòng khám/Bác sĩ) */}
      <section id="ho-tro-faq" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16 mb-8">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-sky-950 tracking-tight">
            Hỗ trợ & Câu hỏi thường gặp
          </h2>
          <p className="text-slate-600 text-sm sm:text-base mt-2">
            Giải đáp nhanh các thắc mắc phổ biến được phân chia rõ cho Bệnh nhân và Phòng khám / Bác sĩ
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-7 mt-8">
          {/* Khung bên trái: Dành cho Bệnh nhân & Người nhà */}
          <div className="bg-emerald-50/75 border border-emerald-200 p-6 sm:p-7 rounded-[24px] shadow-[0_10px_25px_rgba(16,185,129,0.07)]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
              <span className="inline-block bg-emerald-100 text-emerald-800 border border-emerald-200 px-4 py-1.5 text-xs font-bold rounded-full">
                Dành cho Bệnh nhân & Gia đình
              </span>
              <span className="text-xs sm:text-sm font-semibold text-emerald-900/75">
                Tìm bác sĩ, đặt lịch & xem bệnh án
              </span>
            </div>

            <div className="space-y-4">
              <div className="bg-white border border-emerald-200/80 p-5 sm:p-6 rounded-[20px] shadow-[0_4px_14px_rgba(16,185,129,0.05)]">
                <h3 className="text-base font-extrabold text-sky-950">
                  Làm thế nào để đặt lịch khám và nhận mã QR check-in?
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed mt-2">
                  Khi chọn bác sĩ và khung giờ 30 phút còn trống, bạn được cấp ngay{' '}
                  <strong className="font-bold text-sky-950">mã lịch hẹn (APT-...) kèm mã QR check-in</strong>{' '}
                  trên hệ thống và nhận email xác nhận tự động. Khi đến phòng khám, lễ tân sẽ quét mã QR để tiếp đón ngay.
                </p>
              </div>

              <div className="bg-white border border-emerald-200/80 p-5 sm:p-6 rounded-[20px] shadow-[0_4px_14px_rgba(16,185,129,0.05)]">
                <h3 className="text-base font-extrabold text-sky-950">
                  Tôi có thể đặt lịch cho người thân hoặc đổi/hủy lịch trực tuyến không?
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed mt-2">
                  Hoàn toàn được! Bạn có thể lưu sẵn danh sách{' '}
                  <strong className="font-bold text-sky-950">Hồ sơ người thân</strong>{' '}
                  để đặt khám hộ chỉ trong 1 chạm, hỏi đáp triệu chứng với Trợ lý sức khỏe và chủ động đổi hoặc hủy lịch trực tuyến trước giờ khám ít nhất 2 giờ.
                </p>
              </div>
            </div>
          </div>

          {/* Khung bên phải: Dành cho Phòng khám & Bác sĩ */}
          <div className="bg-sky-100/55 border border-sky-200 p-6 sm:p-7 rounded-[24px] shadow-[0_10px_25px_rgba(2,132,199,0.08)]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
              <span className="inline-block bg-white text-sky-700 border border-sky-200 px-4 py-1.5 text-xs font-bold rounded-full">
                Dành cho Phòng khám & Bác sĩ
              </span>
              <span className="text-xs sm:text-sm font-semibold text-sky-900/75">
                Tiếp đón QR, điều phối ca & bệnh án
              </span>
            </div>

            <div className="space-y-4">
              <div className="bg-white border border-sky-200/80 p-5 sm:p-6 rounded-[20px] shadow-[0_4px_14px_rgba(2,132,199,0.05)]">
                <h3 className="text-base font-extrabold text-sky-950">
                  Quy trình tiếp đón bệnh nhân và lập hồ sơ bệnh án diễn ra thế nào?
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed mt-2">
                  Tại quầy tiếp đón, lễ tân quét mã QR hoặc tạo lượt khám vãng lai, thu phí hóa đơn và chuyển ca hẹn sang{' '}
                  <strong className="font-bold text-sky-950">Đã check-in</strong>. Bác sĩ tiếp nhận khám theo số thứ tự, lưu chẩn đoán, đơn thuốc và xuất{' '}
                  <strong className="font-bold text-sky-950">PDF hồ sơ bệnh án</strong>.
                </p>
              </div>

              <div className="bg-white border border-sky-200/80 p-5 sm:p-6 rounded-[20px] shadow-[0_4px_14px_rgba(2,132,199,0.05)]">
                <h3 className="text-base font-extrabold text-sky-950">
                  Lịch làm việc 30 phút và yêu cầu nghỉ phép được phân bổ ra sao?
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed mt-2">
                  Quản trị viên xếp ca làm việc theo khung 30 phút và điều phối chuyển bác sĩ khi có thay đổi. Bác sĩ theo dõi ca trực trực quan trên lịch tuần, gửi đơn xin nghỉ hoặc đề xuất đổi/hủy ca cần hỗ trợ trực tiếp cho Quản trị viên.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
