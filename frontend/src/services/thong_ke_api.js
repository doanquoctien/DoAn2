import axios_client from './axios_client';

export const thong_ke_api = {
  lay_thong_ke: (tham_so) => axios_client.get('/dashboard/stats', { params: tham_so }),
  lay_bieu_do_lich_hen: (tham_so) => axios_client.get('/dashboard/appointment-chart', { params: tham_so }),
  xuat_bao_cao_blob: (tham_so) =>
    axios_client.get('/dashboard/export-report', { params: tham_so, responseType: 'blob' }),
  xuat_bao_cao_csv_blob: (tham_so) =>
    axios_client.get('/dashboard/export-report', { params: tham_so, responseType: 'blob' }),
  chay_bo_dinh_thoi: () => axios_client.post('/dashboard/run-scheduler'),
};
