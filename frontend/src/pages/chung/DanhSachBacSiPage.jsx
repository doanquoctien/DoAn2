import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, RotateCcw, Search, Stethoscope, UserCheck } from 'lucide-react';
import { bac_si_api } from '../../services/bac_si_api';
import { chuyen_khoa_api } from '../../services/chuyen_khoa_api';
import { use_thong_bao } from '../../hooks/use_thong_bao';
import DoctorCard from '../../components/chung/DoctorCard';
import PhanTrang from '../../components/chung/PhanTrang';
import KhungTaiTrang from '../../components/chung/KhungTaiTrang';

const GOI_Y_LOC_BENH_NHANH = [
  { nhan: 'Đau đầu / Mất ngủ', tu_khoa_benh: 'Đau đầu, mất ngủ', ten_khoa: 'Nội tổng quát' },
  { nhan: 'Tăng huyết áp / Đau ngực', tu_khoa_benh: 'Tăng huyết áp, đau ngực', ten_khoa: 'Tim mạch' },
  { nhan: 'Viêm họng / Viêm xoang', tu_khoa_benh: 'Viêm họng, viêm xoang', ten_khoa: 'Tai Mũi Họng' },
  { nhan: 'Nổi mẩn ngứa / Viêm da', tu_khoa_benh: 'Nổi mẩn ngứa, viêm da', ten_khoa: 'Da liễu' },
  { nhan: 'Trẻ sốt / Ho / Biếng ăn', tu_khoa_benh: 'Trẻ sốt, ho, biếng ăn', ten_khoa: 'Nhi khoa' },
];

export default function DanhSachBacSiPage() {
  const [tham_so_url, dat_tham_so_url] = useSearchParams();
  const [tu_khoa, dat_tu_khoa] = useState(tham_so_url.get('keyword') || '');
  const [ma_chuyen_khoa, dat_ma_chuyen_khoa] = useState(tham_so_url.get('specialtyId') || '');
  const [benh_loc, dat_benh_loc] = useState(tham_so_url.get('disease') || '');
  const [sap_xep, dat_sap_xep] = useState(tham_so_url.get('sortBy') || 'name');
  const [trang, dat_trang] = useState(1);

  const [danh_sach_chuyen_khoa, dat_danh_sach_chuyen_khoa] = useState([]);
  const [ket_qua, dat_ket_qua] = useState({ items: [], totalPages: 1, totalItems: 0 });
  const [dang_tai, dat_dang_tai] = useState(true);
  const { hien_thong_bao } = use_thong_bao();

  // Đồng bộ bộ lọc khi người dùng ấn từ phiên chat sang trang tìm kiếm
  useEffect(() => {
    const kw_url = tham_so_url.get('keyword') || '';
    const sp_url = tham_so_url.get('specialtyId') || '';
    const ds_url = tham_so_url.get('disease') || '';
    const sx_url = tham_so_url.get('sortBy') || 'name';
    dat_tu_khoa(kw_url);
    dat_ma_chuyen_khoa(sp_url);
    dat_benh_loc(ds_url);
    dat_sap_xep(sx_url);
    dat_trang(1);
  }, [tham_so_url]);

  useEffect(() => {
    chuyen_khoa_api
      .lay_danh_sach()
      .then((res) => dat_danh_sach_chuyen_khoa(res.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    async function tai_danh_sach_bac_si() {
      dat_dang_tai(true);
      try {
        // Nếu người dùng lọc theo bệnh nhưng chưa chọn mã chuyên khoa hoặc chưa nhập từ khóa bác sĩ,
        // gửi từ khóa bệnh lên backend để hệ thống tự khớp chuyên khoa tương ứng
        const tu_khoa_gui =
          tu_khoa.trim() || (!ma_chuyen_khoa && benh_loc.trim() ? benh_loc.trim() : undefined);

        const phan_hoi = await bac_si_api.lay_danh_sach({
          keyword: tu_khoa_gui,
          specialtyId: ma_chuyen_khoa || undefined,
          sortBy: sap_xep || undefined,
          page: trang,
          pageSize: 8,
        });
        dat_ket_qua(phan_hoi.data || { items: [], totalPages: 1, totalItems: 0 });
      } catch (loi) {
        hien_thong_bao(loi.message, 'error');
      } finally {
        dat_dang_tai(false);
      }
    }
    tai_danh_sach_bac_si();
  }, [tu_khoa, ma_chuyen_khoa, benh_loc, sap_xep, trang, hien_thong_bao]);

  function cap_nhat_bo_loc_url(kw, sp, ds, sx = sap_xep) {
    const tham_so_moi = {};
    if (kw && kw.trim()) tham_so_moi.keyword = kw.trim();
    if (sp) tham_so_moi.specialtyId = String(sp);
    if (ds && ds.trim()) tham_so_moi.disease = ds.trim();
    if (sx && sx !== 'name') tham_so_moi.sortBy = sx;
    dat_tham_so_url(tham_so_moi);
  }

  function xu_ly_tim_kiem(su_kien) {
    su_kien.preventDefault();
    dat_trang(1);
    cap_nhat_bo_loc_url(tu_khoa, ma_chuyen_khoa, benh_loc);
  }

  function xu_ly_chon_goi_y_benh(goi_y) {
    const ck_khop = danh_sach_chuyen_khoa.find(
      (ck) => ck.specialtyName.toLowerCase() === goi_y.ten_khoa.toLowerCase()
    );
    const ma_ck = ck_khop ? String(ck_khop.specialtyId) : '';
    dat_tu_khoa('');
    dat_ma_chuyen_khoa(ma_ck);
    dat_benh_loc(goi_y.tu_khoa_benh);
    dat_trang(1);
    cap_nhat_bo_loc_url('', ma_ck, goi_y.tu_khoa_benh);
  }

  function xu_ly_xoa_tat_ca_bo_loc() {
    dat_tu_khoa('');
    dat_ma_chuyen_khoa('');
    dat_benh_loc('');
    dat_sap_xep('name');
    dat_trang(1);
    dat_tham_so_url({});
  }

  const chuyen_khoa_dang_chon = danh_sach_chuyen_khoa.find(
    (ck) => String(ck.specialtyId) === String(ma_chuyen_khoa)
  );
  const co_bo_loc_hoat_dong = Boolean(tu_khoa.trim() || ma_chuyen_khoa || benh_loc.trim());

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-sky-950">Tìm kiếm bác sĩ</h1>
        <p className="text-sm text-slate-600 mt-1">
          Tìm kiếm theo tên bác sĩ, chuyên khoa hoặc lọc theo triệu chứng bệnh lý từ Trợ lý sức khỏe
        </p>
      </div>

      <form
        onSubmit={xu_ly_tim_kiem}
        className="bg-white p-5 rounded-[20px] border border-sky-200 shadow-[0_10px_25px_rgba(2,132,199,0.08)] mb-4 space-y-3"
      >
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-sky-500 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={tu_khoa}
              onChange={(e) => {
                dat_tu_khoa(e.target.value);
                dat_trang(1);
              }}
              placeholder="Tên bác sĩ, học vị hoặc triệu chứng bệnh..."
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-sky-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <select
            value={ma_chuyen_khoa}
            onChange={(e) => {
              const gia_tri = e.target.value;
              dat_ma_chuyen_khoa(gia_tri);
              dat_trang(1);
              cap_nhat_bo_loc_url(tu_khoa, gia_tri, benh_loc, sap_xep);
            }}
            className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 bg-white"
          >
            <option value="">Tất cả chuyên khoa</option>
            {danh_sach_chuyen_khoa.map((ck) => (
              <option key={ck.specialtyId} value={ck.specialtyId}>
                {ck.specialtyName}
              </option>
            ))}
          </select>

          <select
            value={sap_xep}
            onChange={(e) => {
              const gia_tri = e.target.value;
              dat_sap_xep(gia_tri);
              dat_trang(1);
              cap_nhat_bo_loc_url(tu_khoa, ma_chuyen_khoa, benh_loc, gia_tri);
            }}
            aria-label="Sắp xếp bác sĩ"
            className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 bg-white"
          >
            <option value="name">Sắp xếp: Tên (A–Z)</option>
            <option value="rating_desc">Đánh giá cao nhất</option>
            <option value="experience_desc">Kinh nghiệm nhiều nhất</option>
          </select>

          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 px-5 py-2.5 rounded-full bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 shadow-xs transition-colors cursor-pointer"
            >
              Tìm kiếm
            </button>
            {co_bo_loc_hoat_dong && (
              <button
                type="button"
                onClick={xu_ly_xoa_tat_ca_bo_loc}
                title="Xóa tất cả bộ lọc"
                className="px-3.5 py-2.5 rounded-full border border-sky-200 text-sky-700 hover:bg-sky-50 text-sm font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Đặt lại</span>
              </button>
            )}
          </div>
        </div>

        {/* Các thẻ lọc nhanh theo nhóm bệnh / triệu chứng */}
        <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-sky-100">
          <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5 text-sky-600" />
            Lọc nhanh theo bệnh:
          </span>
          {GOI_Y_LOC_BENH_NHANH.map((item) => {
            const dang_chon =
              benh_loc.toLowerCase() === item.tu_khoa_benh.toLowerCase() && !tu_khoa;
            return (
              <button
                key={item.nhan}
                type="button"
                onClick={() => xu_ly_chon_goi_y_benh(item)}
                className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                  dang_chon
                    ? 'bg-emerald-500 text-white border-emerald-500'
                    : 'bg-sky-50/70 text-sky-900 border-sky-200 hover:border-sky-400 hover:bg-sky-100/70'
                }`}
              >
                {item.nhan}
              </button>
            );
          })}
        </div>
      </form>

      {/* Thanh hiển thị trạng thái bộ lọc đính kèm từ phiên chat hoặc thanh tìm kiếm */}
      {co_bo_loc_hoat_dong && (
        <div className="mb-6 bg-sky-50/90 border border-sky-200 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
            <span className="font-bold text-sky-900 flex items-center gap-1.5">
              <Stethoscope className="w-4 h-4 text-sky-600" />
              Đang lọc theo:
            </span>

            {benh_loc && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 font-semibold border border-amber-300 text-xs">
                <span>Bệnh / Triệu chứng: {benh_loc}</span>
                <button
                  type="button"
                  onClick={() => {
                    dat_benh_loc('');
                    cap_nhat_bo_loc_url(tu_khoa, ma_chuyen_khoa, '');
                  }}
                  className="hover:text-rose-600 font-bold ml-1"
                  aria-label="Bỏ lọc bệnh"
                >
                  ✕
                </button>
              </span>
            )}

            {chuyen_khoa_dang_chon && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-100 text-teal-900 font-semibold border border-teal-300 text-xs">
                <span>Khoa: {chuyen_khoa_dang_chon.specialtyName}</span>
                <button
                  type="button"
                  onClick={() => {
                    dat_ma_chuyen_khoa('');
                    cap_nhat_bo_loc_url(tu_khoa, '', benh_loc);
                  }}
                  className="hover:text-rose-600 font-bold ml-1"
                  aria-label="Bỏ lọc chuyên khoa"
                >
                  ✕
                </button>
              </span>
            )}

            {tu_khoa && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-100 text-sky-900 font-semibold border border-sky-300 text-xs">
                <UserCheck className="w-3.5 h-3.5 text-sky-700" />
                <span>Từ khóa / BS: {tu_khoa}</span>
                <button
                  type="button"
                  onClick={() => {
                    dat_tu_khoa('');
                    cap_nhat_bo_loc_url('', ma_chuyen_khoa, benh_loc);
                  }}
                  className="hover:text-rose-600 font-bold ml-1"
                  aria-label="Bỏ lọc từ khóa bác sĩ"
                >
                  ✕
                </button>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {tu_khoa && ma_chuyen_khoa && (
              <button
                type="button"
                onClick={() => {
                  dat_tu_khoa('');
                  cap_nhat_bo_loc_url('', ma_chuyen_khoa, benh_loc);
                }}
                className="text-xs font-bold text-sky-700 hover:text-sky-900 underline"
              >
                Xem tất cả BS khoa {chuyen_khoa_dang_chon?.specialtyName}
              </button>
            )}
            <button
              type="button"
              onClick={xu_ly_xoa_tat_ca_bo_loc}
              className="text-xs font-bold text-rose-600 hover:text-rose-800"
            >
              Xóa tất cả lọc
            </button>
          </div>
        </div>
      )}

      {dang_tai ? (
        <KhungTaiTrang />
      ) : ket_qua.items.length === 0 ? (
        <div className="bg-white rounded-[20px] border border-sky-200 p-10 text-center text-slate-500 shadow-[0_10px_25px_rgba(2,132,199,0.08)]">
          Không tìm thấy bác sĩ phù hợp với tiêu chí tìm kiếm.
        </div>
      ) : (
        <>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {ket_qua.items.map((bs) => (
              <DoctorCard key={bs.doctorId} bac_si={bs} />
            ))}
          </div>
          <PhanTrang
            trang_hien_tai={trang}
            tong_trang={ket_qua.totalPages}
            khi_doi_trang={dat_trang}
          />
        </>
      )}
    </div>
  );
}
