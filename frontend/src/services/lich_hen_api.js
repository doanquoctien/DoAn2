import axios_client from './axios_client';

export const lich_hen_api = {
  dat_lich: (du_lieu) => axios_client.post('/appointments', du_lieu),
  lay_lich_su_cua_toi: () => axios_client.get('/appointments/my-history'),
  lay_nhac_lich_cua_toi: () => axios_client.get('/appointments/my-reminders'),
  lay_lich_bac_si: (ngay_kham) =>
    axios_client.get('/appointments/doctor', { params: { date: ngay_kham || undefined } }),
  lay_tat_ca: (tham_so) => axios_client.get('/appointments', { params: tham_so }),
  lay_anh_qr_blob: (ma_lich_hen) =>
    axios_client.get(`/appointments/${ma_lich_hen}/qr-image`, { responseType: 'blob' }),
  huy_lich: (ma_lich_hen, ly_do_huy) =>
    axios_client.put(`/appointments/${ma_lich_hen}/cancel`, { cancelReason: ly_do_huy }),
  xac_nhan_tai_kham: (ma_lich_hen) => axios_client.put(`/appointments/${ma_lich_hen}/confirm`),
  doi_lich: (ma_lich_hen, ma_khung_gio_moi, ly_do) =>
    axios_client.put(`/appointments/${ma_lich_hen}/reschedule`, {
      newScheduleId: ma_khung_gio_moi,
      reason: ly_do,
    }),
  check_in_qr: (ma_qr) => axios_client.post('/appointments/checkin-qr', { code: ma_qr }),
  hoan_tac_check_in: (ma_lich_hen) => axios_client.put(`/appointments/${ma_lich_hen}/undo-checkin`),
  tiep_don_walk_in: (du_lieu) => axios_client.post('/appointments/walk-in', du_lieu),
  de_xuat_doi_huy: (ma_lich_hen, ly_do) =>
    axios_client.post(`/appointments/${ma_lich_hen}/propose-change`, { reason: ly_do }),
  chuyen_ca: (ma_lich_hen, ma_khung_gio_moi) =>
    axios_client.put(`/appointments/${ma_lich_hen}/reassign`, { newScheduleId: ma_khung_gio_moi }),
  lay_nhat_ky: (ma_lich_hen) => axios_client.get(`/appointments/${ma_lich_hen}/history`),
  lay_hang_doi: (tham_so) => axios_client.get('/appointments/queue', { params: tham_so }),
};
