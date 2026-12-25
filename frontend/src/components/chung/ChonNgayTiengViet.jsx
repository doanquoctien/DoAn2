import { useEffect, useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { dinh_dang_ngay } from '../../utils/dinh_dang_ngay';

const TEN_CAC_THU = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const TEN_CAC_THANG = [
  'Tháng 1',
  'Tháng 2',
  'Tháng 3',
  'Tháng 4',
  'Tháng 5',
  'Tháng 6',
  'Tháng 7',
  'Tháng 8',
  'Tháng 9',
  'Tháng 10',
  'Tháng 11',
  'Tháng 12',
];

function tao_chuoi_iso(nam, thang_0, ngay) {
  return `${nam}-${String(thang_0 + 1).padStart(2, '0')}-${String(ngay).padStart(2, '0')}`;
}

export default function ChonNgayTiengViet({ gia_tri, khi_thay_doi, ngay_toi_da }) {
  const ngay_hien_tai = new Date();
  const [mo_lich, dat_mo_lich] = useState(false);
  const [nam_xem, dat_nam_xem] = useState(() =>
    gia_tri ? Number(gia_tri.split('-')[0]) : ngay_hien_tai.getFullYear()
  );
  const [thang_xem, dat_thang_xem] = useState(() =>
    gia_tri ? Number(gia_tri.split('-')[1]) - 1 : ngay_hien_tai.getMonth()
  );
  const hop_ref = useRef(null);

  useEffect(() => {
    function xu_ly_nhan_ngoai(su_kien) {
      if (hop_ref.current && !hop_ref.current.contains(su_kien.target)) {
        dat_mo_lich(false);
      }
    }
    document.addEventListener('mousedown', xu_ly_nhan_ngoai);
    return () => document.removeEventListener('mousedown', xu_ly_nhan_ngoai);
  }, []);

  useEffect(() => {
    if (gia_tri) {
      const phan = gia_tri.split('-');
      if (phan.length === 3) {
        dat_nam_xem(Number(phan[0]));
        dat_thang_xem(Number(phan[1]) - 1);
      }
    }
  }, [gia_tri]);

  const nam_hien_tai = ngay_hien_tai.getFullYear();
  const danh_sach_nam = [];
  for (let n = nam_hien_tai; n >= 1920; n--) {
    danh_sach_nam.push(n);
  }

  const ngay_dau_thang = new Date(nam_xem, thang_xem, 1);
  const thu_dau_tuan = (ngay_dau_thang.getDay() + 6) % 7;
  const so_ngay_trong_thang = new Date(nam_xem, thang_xem + 1, 0).getDate();

  const cac_o_ngay = [];
  for (let i = 0; i < thu_dau_tuan; i++) cac_o_ngay.push(null);
  for (let d = 1; d <= so_ngay_trong_thang; d++) cac_o_ngay.push(d);

  function xu_ly_thang_truoc() {
    if (thang_xem === 0) {
      dat_thang_xem(11);
      dat_nam_xem(nam_xem - 1);
    } else {
      dat_thang_xem(thang_xem - 1);
    }
  }

  function xu_ly_thang_sau() {
    if (thang_xem === 11) {
      dat_thang_xem(0);
      dat_nam_xem(nam_xem + 1);
    } else {
      dat_thang_xem(thang_xem + 1);
    }
  }

  function xu_ly_chon_ngay(ngay) {
    const chuoi_iso = tao_chuoi_iso(nam_xem, thang_xem, ngay);
    if (ngay_toi_da && chuoi_iso > ngay_toi_da) return;
    khi_thay_doi(chuoi_iso);
    dat_mo_lich(false);
  }

  const chuoi_hom_nay = tao_chuoi_iso(
    ngay_hien_tai.getFullYear(),
    ngay_hien_tai.getMonth(),
    ngay_hien_tai.getDate()
  );

  return (
    <div ref={hop_ref} className="relative">
      <button
        type="button"
        onClick={() => dat_mo_lich(!mo_lich)}
        className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-sky-200 bg-white text-sm text-left hover:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
      >
        <span className={gia_tri ? 'text-sky-950 font-medium' : 'text-slate-400'}>
          {gia_tri ? dinh_dang_ngay(gia_tri) : 'Chọn ngày sinh (dd/mm/yyyy)'}
        </span>
        <Calendar className="w-4 h-4 text-sky-500" />
      </button>

      {mo_lich && (
        <div className="absolute z-50 mt-2 w-72 bg-white rounded-[20px] border border-sky-200 shadow-[0_14px_32px_rgba(2,132,199,0.16)] p-4">
          <div className="flex items-center justify-between gap-1 mb-3">
            <button
              type="button"
              onClick={xu_ly_thang_truoc}
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-1.5">
              <select
                value={thang_xem}
                onChange={(e) => dat_thang_xem(Number(e.target.value))}
                className="text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1"
              >
                {TEN_CAC_THANG.map((ten, chi_so) => (
                  <option key={ten} value={chi_so}>
                    {ten}
                  </option>
                ))}
              </select>

              <select
                value={nam_xem}
                onChange={(e) => dat_nam_xem(Number(e.target.value))}
                className="text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1"
              >
                {danh_sach_nam.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={xu_ly_thang_sau}
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-slate-500 mb-1.5">
            {TEN_CAC_THU.map((thu) => (
              <div key={thu} className="py-1">
                {thu}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs">
            {cac_o_ngay.map((ngay, vi_tri) => {
              if (!ngay) return <div key={`trong-${vi_tri}`} />;
              const chuoi_iso = tao_chuoi_iso(nam_xem, thang_xem, ngay);
              const bi_khoa = Boolean(ngay_toi_da && chuoi_iso > ngay_toi_da);
              const dang_chon = gia_tri === chuoi_iso;
              const la_hom_nay = chuoi_hom_nay === chuoi_iso;

              return (
                <button
                  key={ngay}
                  type="button"
                  disabled={bi_khoa}
                  onClick={() => xu_ly_chon_ngay(ngay)}
                  className={`py-1.5 rounded-lg font-medium transition-colors ${
                    bi_khoa
                      ? 'text-slate-300 cursor-not-allowed'
                      : dang_chon
                        ? 'bg-sky-600 text-white'
                        : la_hom_nay
                          ? 'bg-sky-50 text-sky-700 font-bold hover:bg-sky-100'
                          : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {ngay}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-slate-100 text-xs">
            <button
              type="button"
              onClick={() => {
                khi_thay_doi('');
                dat_mo_lich(false);
              }}
              className="text-slate-500 hover:text-rose-600 font-medium"
            >
              Xóa
            </button>
            <button
              type="button"
              onClick={() => {
                if (!ngay_toi_da || chuoi_hom_nay <= ngay_toi_da) {
                  khi_thay_doi(chuoi_hom_nay);
                  dat_mo_lich(false);
                }
              }}
              className="text-sky-600 hover:text-sky-800 font-semibold"
            >
              Hôm nay
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
