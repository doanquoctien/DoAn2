import axios_client from './axios_client';

export const ca_lam_viec_api = {
  lay_theo_bac_si: (ma_bac_si, ngay_lam, chi_lay_lich_trong = false) =>
    axios_client.get(`/schedules/doctor/${ma_bac_si}`, {
      params: {
        date: ngay_lam || undefined,
        onlyAvailable: chi_lay_lich_trong ? true : undefined,
      },
    }),
  tao_moi: (du_lieu, ma_bac_si) =>
    axios_client.post('/schedules', du_lieu, { params: ma_bac_si ? { doctorId: ma_bac_si } : {} }),
  tao_hang_loat: (du_lieu, ma_bac_si) =>
    axios_client.post('/schedules/bulk', du_lieu, { params: ma_bac_si ? { doctorId: ma_bac_si } : {} }),
  tao_lich_dinh_ky: (du_lieu, ma_bac_si) =>
    axios_client.post('/schedules/recurring', du_lieu, { params: ma_bac_si ? { doctorId: ma_bac_si } : {} }),
  cap_nhat: (ma_khung_gio, du_lieu) => axios_client.put(`/schedules/${ma_khung_gio}`, du_lieu),
  xoa: (ma_khung_gio) => axios_client.delete(`/schedules/${ma_khung_gio}`),
};
