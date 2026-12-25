export function dinh_dang_ngay(chuoi_ngay) {
  if (!chuoi_ngay) return '';
  const phan = String(chuoi_ngay).split('T')[0].split('-');
  if (phan.length !== 3) return chuoi_ngay;
  return `${phan[2]}/${phan[1]}/${phan[0]}`;
}

export function dinh_dang_gio(chuoi_gio) {
  if (!chuoi_gio) return '';
  return String(chuoi_gio).slice(0, 5);
}

export function dinh_dang_ngay_gio(chuoi_iso) {
  if (!chuoi_iso) return '';
  const d = new Date(chuoi_iso);
  if (Number.isNaN(d.getTime())) return String(chuoi_iso);
  const ngay = String(d.getDate()).padStart(2, '0');
  const thang = String(d.getMonth() + 1).padStart(2, '0');
  const nam = d.getFullYear();
  const gio = String(d.getHours()).padStart(2, '0');
  const phut = String(d.getMinutes()).padStart(2, '0');
  const giay = String(d.getSeconds()).padStart(2, '0');
  return `${gio}:${phut}:${giay} - ${ngay}/${thang}/${nam}`;
}

export function lay_ngay_hom_nay_iso() {
  const hien_tai = new Date();
  const nam = hien_tai.getFullYear();
  const thang = String(hien_tai.getMonth() + 1).padStart(2, '0');
  const ngay = String(hien_tai.getDate()).padStart(2, '0');
  return `${nam}-${thang}-${ngay}`;
}

export function lay_ngay_dat_lich_mac_dinh_iso() {
  const hien_tai = new Date();
  const phut_hien_tai = hien_tai.getHours() * 60 + hien_tai.getMinutes();
  // Nếu đã qua 16:30 chiều thì mặc định gợi ý đặt lịch cho ngày mai
  if (phut_hien_tai >= 16 * 60 + 30) {
    hien_tai.setDate(hien_tai.getDate() + 1);
  }
  const nam = hien_tai.getFullYear();
  const thang = String(hien_tai.getMonth() + 1).padStart(2, '0');
  const ngay = String(hien_tai.getDate()).padStart(2, '0');
  return `${nam}-${thang}-${ngay}`;
}

export function kiem_tra_khung_gio_da_qua(ngay_lam, gio_bat_dau) {
  if (!ngay_lam || !gio_bat_dau) return false;
  const ngay_str = String(ngay_lam).slice(0, 10);
  const hom_nay = lay_ngay_hom_nay_iso();
  if (ngay_str < hom_nay) return true;
  if (ngay_str > hom_nay) return false;

  const hien_tai = new Date();
  const phut_hien_tai = hien_tai.getHours() * 60 + hien_tai.getMinutes();
  const [g, p] = String(gio_bat_dau).split(':').map(Number);
  const phut_khung = (g || 0) * 60 + (p || 0);
  return phut_khung <= phut_hien_tai;
}
