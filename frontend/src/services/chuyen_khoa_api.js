import axios_client from './axios_client';

export const chuyen_khoa_api = {
  lay_danh_sach: (gom_ngung_hoat_dong = false) =>
    axios_client.get('/specialties', { params: { includeInactive: gom_ngung_hoat_dong } }),
  lay_chi_tiet: (ma_chuyen_khoa) => axios_client.get(`/specialties/${ma_chuyen_khoa}`),
  tao_moi: (du_lieu) => axios_client.post('/specialties', du_lieu),
  cap_nhat: (ma_chuyen_khoa, du_lieu) => axios_client.put(`/specialties/${ma_chuyen_khoa}`, du_lieu),
  xoa: (ma_chuyen_khoa) => axios_client.delete(`/specialties/${ma_chuyen_khoa}`),
};
