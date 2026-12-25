export function dinh_dang_tien_vnd(so_tien) {
  if (so_tien === null || so_tien === undefined) return '0 ₫';
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(Number(so_tien));
}
