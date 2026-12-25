import axios_client from './axios_client';

export const mau_lich_api = {
  dang_ky_mau: (du_lieu) => axios_client.post('/schedule-templates', du_lieu),
  lay_cua_bac_si: () => axios_client.get('/schedule-templates/doctor'),
  lay_tat_ca: (chi_cho_duyet = false) =>
    axios_client.get('/schedule-templates', { params: { onlyPending: chi_cho_duyet } }),
  duyet_va_sinh_ca: (ma_mau, du_lieu) =>
    axios_client.post(`/schedule-templates/${ma_mau}/approve`, du_lieu),
  quan_tri_tao_truc_tiep: (du_lieu) => axios_client.post('/schedule-templates/admin-create', du_lieu),
};
