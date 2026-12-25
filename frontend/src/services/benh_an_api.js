import axios_client from './axios_client';

export const benh_an_api = {
  tao_benh_an: (du_lieu) => axios_client.post('/medical-records', du_lieu),
  lay_theo_lich_hen: (ma_lich_hen) => axios_client.get(`/medical-records/appointment/${ma_lich_hen}`),
  lay_cua_toi: () => axios_client.get('/medical-records/my-records'),
  lay_cua_bac_si: () => axios_client.get('/medical-records/doctor-records'),
  tai_pdf_blob: (ma_lich_hen) =>
    axios_client.get(`/medical-records/appointment/${ma_lich_hen}/pdf`, { responseType: 'blob' }),
};
