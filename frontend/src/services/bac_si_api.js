import axios_client from './axios_client';

export const bac_si_api = {
  lay_danh_sach: (tham_so) => axios_client.get('/doctors', { params: tham_so }),
  lay_chi_tiet: (ma_bac_si) => axios_client.get(`/doctors/${ma_bac_si}`),
  tao_moi: (du_lieu) => axios_client.post('/doctors', du_lieu),
  cap_nhat: (ma_bac_si, du_lieu) => axios_client.put(`/doctors/${ma_bac_si}`, du_lieu),
  xoa: (ma_bac_si) => axios_client.delete(`/doctors/${ma_bac_si}`),
};
