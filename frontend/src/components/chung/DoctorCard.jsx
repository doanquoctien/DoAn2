import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CheckCircle2, Heart, MapPin, Star, Stethoscope } from 'lucide-react';
import { dinh_dang_ten_hoc_vi_bac_si, lay_anh_bac_si } from '../../utils/anh_bac_si';

export default function DoctorCard({ bac_si }) {
  const [yeu_thich, dat_yeu_thich] = useState(false);
  const anh_bac_si = lay_anh_bac_si(bac_si);
  const ten_hien_thi = dinh_dang_ten_hoc_vi_bac_si(bac_si);

  return (
    <div className="bg-white bo-goc-the border border-sky-200/90 p-3.5 shadow-[0_10px_25px_rgba(2,132,199,0.10)] hover:border-sky-400 hover:shadow-[0_14px_32px_rgba(2,132,199,0.16)] transition-all flex flex-col justify-between group">
      <div>
        {/* Khung ảnh chân dung bác sĩ */}
        <div className="relative w-full h-60 overflow-hidden rounded-[16px] bg-sky-50">
          <img
            src={anh_bac_si}
            alt={ten_hien_thi}
            className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
          />

          {/* Huy hiệu Đã xác minh góc trên bên trái */}
          <div className="absolute top-3 left-3 z-10 bg-white/95 backdrop-blur-xs px-3 py-1.5 rounded-full shadow-xs inline-flex items-center gap-1.5 border border-emerald-200/70">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="text-xs font-extrabold text-emerald-800">Đã xác minh</span>
          </div>

          {/* Nút tim yêu thích góc trên bên phải */}
          <button
            type="button"
            onClick={() => dat_yeu_thich(!yeu_thich)}
            aria-label="Yêu thích bác sĩ"
            className="absolute top-3 right-3 z-10 w-9 h-9 avatar-tron bg-white/95 backdrop-blur-xs shadow-xs flex items-center justify-center text-slate-700 hover:text-rose-500 transition-colors cursor-pointer"
          >
            <Heart
              className={`w-4 h-4 transition-colors ${
                yeu_thich ? 'fill-rose-500 text-rose-500' : 'text-slate-700'
              }`}
            />
          </button>

          {/* Lớp phủ gradient chân ảnh hiển thị Học vị + Họ tên & Khu vực */}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-sky-950/90 via-sky-950/45 to-transparent pt-12 pb-3.5 px-4">
            <h3 className="text-white font-extrabold text-lg leading-snug truncate drop-shadow-xs">
              {ten_hien_thi}
            </h3>
            <p className="text-sky-100 text-xs font-medium mt-0.5 truncate drop-shadow-xs">
              Ninh Kiều, Cần Thơ (trực tiếp & tư vấn)
            </p>
          </div>
        </div>

        {/* Thông tin chuyên khoa & mô tả bên dưới ảnh */}
        <div className="px-1.5 pt-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 text-sm font-bold text-sky-700">
              <Stethoscope className="w-4 h-4 text-sky-600 shrink-0" />
              <span className="truncate">{bac_si.specialtyName}</span>
            </div>
            {bac_si.experienceYears > 0 && (
              <span className="text-xs font-semibold text-slate-500 shrink-0">
                {bac_si.experienceYears} năm KN
              </span>
            )}
          </div>

          <p className="text-sm text-slate-600 mt-2 line-clamp-2 leading-relaxed">
            {bac_si.bio || 'Bác sĩ giàu kinh nghiệm, tận tâm trong công tác khám và điều trị.'}
          </p>

          <div className="mt-3 pt-2.5 border-t border-sky-100 flex items-center justify-between text-xs sm:text-sm">
            <span className="flex items-center gap-1 text-slate-500 font-medium">
              <MapPin className="w-4 h-4 text-sky-500" />
              {bac_si.clinicRoom || 'Phòng khám'}
            </span>
            {bac_si.reviewCount > 0 ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                {Number(bac_si.averageRating).toFixed(1)} ({bac_si.reviewCount})
              </span>
            ) : (
              <span className="text-[11px] text-slate-400">Chưa có đánh giá</span>
            )}
          </div>
        </div>
      </div>

      <Link
        to={`/bac-si/${bac_si.doctorId}`}
        className="mt-3.5 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-sky-600 text-white text-sm font-bold hover:bg-sky-700 shadow-xs transition-colors"
      >
        <Calendar className="w-4 h-4" />
        Xem lịch & Đặt khám
      </Link>
    </div>
  );
}
