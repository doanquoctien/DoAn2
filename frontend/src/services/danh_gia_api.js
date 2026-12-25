import axios_client from './axios_client';

export const danh_gia_api = {
  lay_theo_bac_si: (ma_bac_si) => axios_client.get(`/reviews/doctor/${ma_bac_si}`),
  tao_moi: (du_lieu) => axios_client.post('/reviews', du_lieu),
};
