import axios_client from './axios_client';

export const cau_hinh_api = {
  lay_tat_ca: () => axios_client.get('/system-configs'),
  lay_theo_khoa: (khoa) => axios_client.get(`/system-configs/${khoa}`),
  cap_nhat: (khoa, du_lieu) => axios_client.put(`/system-configs/${khoa}`, du_lieu),
};
